-- Create digital_legacy_accounts table for storing digital legacy account information
CREATE TABLE IF NOT EXISTS digital_legacy_accounts (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  platform VARCHAR(50) NOT NULL CHECK(platform IN ('facebook', 'line', 'instagram', 'twitter', 'other')),
  account_identifier VARCHAR(255), -- encrypted
  preferred_action VARCHAR(50) CHECK(preferred_action IN ('memorialize', 'delete', 'transfer')),
  delegate_user_id VARCHAR(255),
  delegate_name VARCHAR(255),
  delegate_contact TEXT, -- encrypted
  notes TEXT,
  status VARCHAR(50) DEFAULT 'pending' CHECK(status IN ('pending', 'completed', 'cancelled')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_digital_legacy_accounts_user_id ON digital_legacy_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_digital_legacy_accounts_platform ON digital_legacy_accounts(platform);
CREATE INDEX IF NOT EXISTS idx_digital_legacy_accounts_status ON digital_legacy_accounts(status);

