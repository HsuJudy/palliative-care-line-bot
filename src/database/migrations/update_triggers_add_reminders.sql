-- Update legacy_triggers table to add reminder fields
ALTER TABLE legacy_triggers ADD COLUMN IF NOT EXISTS recipient_ids_json TEXT;
ALTER TABLE legacy_triggers ADD COLUMN IF NOT EXISTS gatekeeper_id VARCHAR(255);
ALTER TABLE legacy_triggers ADD COLUMN IF NOT EXISTS reminder_sent_7d BOOLEAN DEFAULT FALSE;
ALTER TABLE legacy_triggers ADD COLUMN IF NOT EXISTS reminder_sent_3d BOOLEAN DEFAULT FALSE;
ALTER TABLE legacy_triggers ADD COLUMN IF NOT EXISTS reminder_sent_1d BOOLEAN DEFAULT FALSE;
ALTER TABLE legacy_triggers ADD COLUMN IF NOT EXISTS cancelled_at DATETIME NULL;
ALTER TABLE legacy_triggers ADD COLUMN IF NOT EXISTS cancelled_by VARCHAR(255) NULL;

-- Migrate existing recipient_ids to recipient_ids_json (if needed)
-- Note: SQLite doesn't support IF NOT EXISTS for ALTER TABLE ADD COLUMN in older versions
-- We'll handle this in the application code

-- Create reminder_logs table
CREATE TABLE IF NOT EXISTS reminder_logs (
  id VARCHAR(255) PRIMARY KEY,
  trigger_id VARCHAR(255) NOT NULL,
  reminder_type VARCHAR(10) NOT NULL CHECK(reminder_type IN ('7d', '3d', '1d', 'trigger')),
  recipient_id VARCHAR(255) NOT NULL,
  recipient_role VARCHAR(20) NOT NULL CHECK(recipient_role IN ('gatekeeper', 'family', 'recorder')),
  message_sent BOOLEAN DEFAULT FALSE,
  sent_at DATETIME NULL,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trigger_id) REFERENCES legacy_triggers(id) ON DELETE CASCADE
);

-- Create trigger_history table
CREATE TABLE IF NOT EXISTS trigger_history (
  id VARCHAR(255) PRIMARY KEY,
  trigger_id VARCHAR(255) NOT NULL,
  action VARCHAR(20) NOT NULL CHECK(action IN ('created', 'reminder_sent', 'triggered', 'cancelled', 'failed')),
  recipient_id VARCHAR(255),
  message_content TEXT,
  status VARCHAR(10) DEFAULT 'success' CHECK(status IN ('success', 'failed')),
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trigger_id) REFERENCES legacy_triggers(id) ON DELETE CASCADE
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_reminder_logs_trigger_id ON reminder_logs(trigger_id);
CREATE INDEX IF NOT EXISTS idx_reminder_logs_recipient_id ON reminder_logs(recipient_id);
CREATE INDEX IF NOT EXISTS idx_reminder_logs_sent_at ON reminder_logs(sent_at);
CREATE INDEX IF NOT EXISTS idx_trigger_history_trigger_id ON trigger_history(trigger_id);
CREATE INDEX IF NOT EXISTS idx_trigger_history_created_at ON trigger_history(created_at);

