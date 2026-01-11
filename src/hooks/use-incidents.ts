import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { createIncidentSchema } from "@/lib/validation";
import { logSecurityEvent } from "@/lib/security";
import { useAuth } from "@/hooks/use-auth";

export interface Incident {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "investigating" | "resolved" | "closed";
  assigned_to: string | null;
  related_anomaly_ids: string[];
  tags: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export function useIncidents() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIncidents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("incidents")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch incidents:", error);
      toast({
        title: "Failed to load incidents",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setIncidents((data || []) as Incident[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchIncidents();

    if (!user) return;

    const channel = supabase
      .channel(`incidents:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "incidents",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          // keep list fresh when incidents are created/updated elsewhere
          fetchIncidents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const createIncident = async (incident: {
    title: string;
    description?: string;
    severity: "critical" | "high" | "medium" | "low";
    status?: "open" | "investigating" | "resolved" | "closed";
    related_anomaly_ids?: string[];
    tags?: string[];
    notes?: string;
  }) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to create incidents",
        variant: "destructive",
      });
      return null;
    }

    // Validate input
    const validation = createIncidentSchema.safeParse(incident);
    if (!validation.success) {
      toast({
        title: "Validation Error",
        description: validation.error.errors[0].message,
        variant: "destructive",
      });
      return null;
    }

    const validatedData = validation.data;
    const insertData = {
      user_id: user.id,
      title: validatedData.title,
      description: validatedData.description || null,
      severity: validatedData.severity,
      status: validatedData.status || "open",
      related_anomaly_ids: validatedData.related_anomaly_ids || [],
      tags: validatedData.tags || [],
      notes: validatedData.notes || null,
    };

    const { data, error } = await supabase
      .from("incidents")
      .insert(insertData as any)
      .select("*")
      .maybeSingle();

    if (error) {
      toast({
        title: "Failed to create incident",
        description: error.message,
        variant: "destructive",
      });
      logSecurityEvent("incident_create_failed", { error: error.message });
      return null;
    }

    // Note: with RLS, returning rows from INSERT may be blocked; treat success as created.
    logSecurityEvent("incident_created", { id: data?.id });
    await fetchIncidents();
    return (data || null) as Incident | null;
  };

  const updateIncident = async (id: string, updates: Partial<Incident>) => {
    const { error } = await supabase
      .from("incidents")
      .update(updates as any)
      .eq("id", id);

    if (error) {
      toast({
        title: "Failed to update incident",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }

    toast({
      title: "Incident updated",
      description: "Changes have been saved",
    });

    await fetchIncidents();
    return true;
  };

  const deleteIncident = async (id: string) => {
    const { error } = await supabase.from("incidents").delete().eq("id", id);

    if (error) {
      toast({
        title: "Failed to delete incident",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }

    toast({
      title: "Incident deleted",
      description: "The incident has been removed",
    });

    await fetchIncidents();
    return true;
  };

  const resolveIncident = async (id: string) => {
    return updateIncident(id, {
      status: "resolved",
      resolved_at: new Date().toISOString(),
    });
  };

  return {
    incidents,
    loading,
    fetchIncidents,
    createIncident,
    updateIncident,
    deleteIncident,
    resolveIncident,
  };
}
