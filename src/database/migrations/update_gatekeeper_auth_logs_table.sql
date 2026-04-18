-- Update gatekeeper_auth_logs table to match Sprint 6 specification
-- Add auth_method and auth_status columns for better tracking

ALTER TABLE gatekeeper_auth_logs ADD COLUMN IF NOT EXISTS auth_method VARCHAR(50) DEFAULT 'totp';
ALTER TABLE gatekeeper_auth_logs ADD COLUMN IF NOT EXISTS auth_status VARCHAR(20) DEFAULT 'success';
ALTER TABLE gatekeeper_auth_logs ADD COLUMN IF NOT EXISTS user_agent TEXT;

-- Create index for auth_method queries
CREATE INDEX IF NOT EXISTS idx_gatekeeper_auth_logs_auth_method ON gatekeeper_auth_logs(auth_method);
CREATE INDEX IF NOT EXISTS idx_gatekeeper_auth_logs_auth_status ON gatekeeper_auth_logs(auth_status);

