import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface LogEntry {
  lineNumber: number;
  content: string;
  timestamp?: string;
  level?: string;
  source?: string;
}

interface AnalysisRequest {
  logFileId: string;
  logEntries: LogEntry[];
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from token
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { logFileId, logEntries } = await req.json() as AnalysisRequest;

    if (!logFileId || !logEntries || logEntries.length === 0) {
      return new Response(JSON.stringify({ error: "Missing logFileId or logEntries" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Analyzing ${logEntries.length} log entries for file ${logFileId}`);
    const startTime = Date.now();

    // Update log file status to processing
    await supabase
      .from("log_files")
      .update({ status: "processing" })
      .eq("id", logFileId)
      .eq("user_id", user.id);

    // Prepare log sample for AI analysis (limit to avoid token limits)
    const sampleSize = Math.min(logEntries.length, 100);
    const sampleEntries = logEntries.slice(0, sampleSize);
    const logSample = sampleEntries
      .map((e) => `[${e.lineNumber}] ${e.content}`)
      .join("\n");

    // Call Lovable AI for anomaly detection
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are a cybersecurity expert analyzing system logs for security incidents and anomalies. 
Analyze the provided log entries and identify:
1. Suspicious patterns (brute force attempts, unusual access patterns)
2. Error patterns indicating potential issues
3. Security threats (SQL injection attempts, XSS, unauthorized access)
4. Network anomalies (unusual IPs, port scans)
5. Authentication failures

For each anomaly found, provide structured output.`;

    const userPrompt = `Analyze these log entries for security anomalies and threats:

${logSample}

Total entries in file: ${logEntries.length}
Sample analyzed: ${sampleSize} entries

Provide your analysis.`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "report_analysis",
              description: "Report the security analysis results",
              parameters: {
                type: "object",
                properties: {
                  threatScore: {
                    type: "number",
                    description: "Overall threat score from 0-100",
                  },
                  summary: {
                    type: "string",
                    description: "Brief summary of the analysis findings",
                  },
                  anomalies: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        severity: {
                          type: "string",
                          enum: ["critical", "high", "medium", "low", "info"],
                        },
                        category: { type: "string" },
                        title: { type: "string" },
                        description: { type: "string" },
                        sourceIp: { type: "string" },
                        targetIp: { type: "string" },
                        lineNumber: { type: "number" },
                        logContent: { type: "string" },
                        confidenceScore: { type: "number" },
                      },
                      required: ["severity", "category", "title", "description"],
                    },
                  },
                },
                required: ["threatScore", "summary", "anomalies"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "report_analysis" } },
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await aiResponse.text();
      console.error("AI Gateway error:", aiResponse.status, errorText);
      throw new Error(`AI Gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    console.log("AI response received");

    // Parse tool call response
    let analysisResult = {
      threatScore: 0,
      summary: "No anomalies detected",
      anomalies: [] as any[],
    };

    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      try {
        analysisResult = JSON.parse(toolCall.function.arguments);
      } catch (e) {
        console.error("Failed to parse AI response:", e);
      }
    }

    const processingTime = Date.now() - startTime;

    // Store analysis results
    const { data: analysisRecord, error: analysisError } = await supabase
      .from("analysis_results")
      .insert({
        log_file_id: logFileId,
        user_id: user.id,
        threat_score: Math.min(100, Math.max(0, analysisResult.threatScore)),
        total_entries: logEntries.length,
        suspicious_entries: analysisResult.anomalies.length,
        analysis_summary: analysisResult.summary,
        ml_model_version: "gemini-2.5-flash",
        processing_time_ms: processingTime,
      })
      .select()
      .single();

    if (analysisError) {
      console.error("Failed to store analysis:", analysisError);
      throw analysisError;
    }

    // Store anomalies
    if (analysisResult.anomalies.length > 0) {
      const anomaliesToInsert = analysisResult.anomalies.map((a: any) => ({
        analysis_id: analysisRecord.id,
        user_id: user.id,
        severity: a.severity || "low",
        category: a.category || "Unknown",
        title: a.title || "Anomaly detected",
        description: a.description,
        source_ip: a.sourceIp,
        target_ip: a.targetIp,
        log_line_number: a.lineNumber,
        log_content: a.logContent?.substring(0, 1000),
        confidence_score: a.confidenceScore || 50,
      }));

      const { error: anomalyError } = await supabase
        .from("anomalies")
        .insert(anomaliesToInsert);

      if (anomalyError) {
        console.error("Failed to store anomalies:", anomalyError);
      }
    }

    // Update log file status
    await supabase
      .from("log_files")
      .update({ status: "analyzed" })
      .eq("id", logFileId)
      .eq("user_id", user.id);

    console.log(`Analysis complete: ${analysisResult.anomalies.length} anomalies found`);

    return new Response(
      JSON.stringify({
        analysisId: analysisRecord.id,
        threatScore: analysisResult.threatScore,
        summary: analysisResult.summary,
        anomalyCount: analysisResult.anomalies.length,
        processingTimeMs: processingTime,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Analysis error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Analysis failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
