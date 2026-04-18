-- Create funeral_preferences table for storing funeral preferences
CREATE TABLE IF NOT EXISTS funeral_preferences (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  style VARCHAR(50) CHECK(style IN ('simple', 'traditional', 'eco-friendly', 'custom')),
  preferred_date DATE,
  location VARCHAR(255),
  participant_count INTEGER,
  special_requests TEXT,
  notes TEXT,
  status VARCHAR(50) DEFAULT 'draft' CHECK(status IN ('draft', 'completed', 'archived')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_funeral_preferences_user_id ON funeral_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_funeral_preferences_status ON funeral_preferences(status);

