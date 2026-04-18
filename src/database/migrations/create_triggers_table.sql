-- Create legacy_triggers table
CREATE TABLE IF NOT EXISTS legacy_triggers (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  user_id VARCHAR(255) NOT NULL,
  trigger_date DATETIME NOT NULL,
  recipient_ids TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP NULL,
  error_message TEXT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_trigger_date ON legacy_triggers(trigger_date, status);
CREATE INDEX IF NOT EXISTS idx_user_id ON legacy_triggers(user_id);
CREATE INDEX IF NOT EXISTS idx_recording_id ON legacy_triggers(recording_id);

