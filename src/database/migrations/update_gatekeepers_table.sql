-- Update gatekeepers table to match Sprint 6 specification
-- Note: This migration handles the transition from INTEGER to VARCHAR(255) primary key
-- and adds patient_id and phone_number fields

-- Since SQLite doesn't support changing primary key types easily,
-- we'll create a new structure and migrate data if needed
-- For existing installations, the application code will handle the migration

-- Add new columns if they don't exist
ALTER TABLE gatekeepers ADD COLUMN IF NOT EXISTS patient_id VARCHAR(255);
ALTER TABLE gatekeepers ADD COLUMN IF NOT EXISTS phone_number_encrypted TEXT;
ALTER TABLE gatekeepers ADD COLUMN IF NOT EXISTS line_user_id VARCHAR(255);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_gatekeepers_patient_id ON gatekeepers(patient_id);
CREATE INDEX IF NOT EXISTS idx_gatekeepers_line_user_id ON gatekeepers(line_user_id);

-- Note: For existing data, user_id should be migrated to line_user_id
-- This will be handled in application code during initialization

