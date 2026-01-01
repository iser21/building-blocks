-- Create log_files table
CREATE TABLE public.log_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  filename TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  file_type TEXT NOT NULL DEFAULT 'text/plain',
  entry_count INTEGER NOT NULL DEFAULT 0,
  date_range_start TIMESTAMP WITH TIME ZONE,
  date_range_end TIMESTAMP WITH TIME ZONE,
  storage_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'analyzed', 'error')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create analysis_results table
CREATE TABLE public.analysis_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  log_file_id UUID REFERENCES public.log_files(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  threat_score INTEGER NOT NULL DEFAULT 0 CHECK (threat_score >= 0 AND threat_score <= 100),
  total_entries INTEGER NOT NULL DEFAULT 0,
  suspicious_entries INTEGER NOT NULL DEFAULT 0,
  analysis_summary TEXT,
  ml_model_version TEXT DEFAULT '1.0',
  processing_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create anomalies table
CREATE TABLE public.anomalies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID REFERENCES public.analysis_results(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  severity TEXT NOT NULL DEFAULT 'low' CHECK (severity IN ('critical', 'high', 'medium', 'low', 'info')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  source_ip TEXT,
  target_ip TEXT,
  log_line_number INTEGER,
  log_content TEXT,
  confidence_score NUMERIC(5,2) DEFAULT 0,
  is_false_positive BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create incidents table
CREATE TABLE public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'closed')),
  assigned_to UUID REFERENCES auth.users(id),
  related_anomaly_ids UUID[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS on all tables
ALTER TABLE public.log_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anomalies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;

-- Log files policies
CREATE POLICY "Users can view their own log files"
ON public.log_files FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own log files"
ON public.log_files FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own log files"
ON public.log_files FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own log files"
ON public.log_files FOR DELETE USING (auth.uid() = user_id);

-- Analysis results policies
CREATE POLICY "Users can view their own analysis results"
ON public.analysis_results FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own analysis results"
ON public.analysis_results FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Anomalies policies
CREATE POLICY "Users can view their own anomalies"
ON public.anomalies FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own anomalies"
ON public.anomalies FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own anomalies"
ON public.anomalies FOR UPDATE USING (auth.uid() = user_id);

-- Incidents policies
CREATE POLICY "Users can view their own incidents"
ON public.incidents FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own incidents"
ON public.incidents FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own incidents"
ON public.incidents FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own incidents"
ON public.incidents FOR DELETE USING (auth.uid() = user_id);

-- Create storage bucket for log files
INSERT INTO storage.buckets (id, name, public) VALUES ('log-files', 'log-files', false);

-- Storage policies for log files bucket
CREATE POLICY "Users can upload their own log files"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'log-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own log files"
ON storage.objects FOR SELECT
USING (bucket_id = 'log-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own log files"
ON storage.objects FOR DELETE
USING (bucket_id = 'log-files' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Triggers for updated_at
CREATE TRIGGER update_log_files_updated_at
  BEFORE UPDATE ON public.log_files
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_incidents_updated_at
  BEFORE UPDATE ON public.incidents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();