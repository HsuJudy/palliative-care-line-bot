-- Add integration fields to mediation_logs table
-- These fields track if mediation was triggered by weekly report and reference the weekly report

ALTER TABLE mediation_logs 
ADD COLUMN triggered_by VARCHAR(50) DEFAULT NULL; 
-- Values: 'weekly_report', 'user_request', 'keyword_detection', null

ALTER TABLE mediation_logs
ADD COLUMN weekly_report_reference VARCHAR(255) DEFAULT NULL; 
-- References the weekly report ID or date range (format: patientId-weekStartDate)

CREATE INDEX IF NOT EXISTS idx_mediation_triggered_by ON mediation_logs(triggered_by);
CREATE INDEX IF NOT EXISTS idx_mediation_weekly_report_ref ON mediation_logs(weekly_report_reference);

