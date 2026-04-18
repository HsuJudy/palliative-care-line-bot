-- Add patient_id column to transcription_analysis table
-- This allows direct querying of emotion data by patient ID

-- SQLite doesn't support IF NOT EXISTS for ALTER TABLE, so we check first
-- This migration should be run with error handling in the application

ALTER TABLE transcription_analysis 
ADD COLUMN patient_id VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_transcription_patient_id ON transcription_analysis(patient_id);
CREATE INDEX IF NOT EXISTS idx_transcription_patient_date ON transcription_analysis(patient_id, created_at);

