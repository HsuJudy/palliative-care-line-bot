-- Create cultural_profiles table for storing user cultural profiles
CREATE TABLE IF NOT EXISTS cultural_profiles (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  cultural_background VARCHAR(50) NOT NULL CHECK(cultural_background IN ('indigenous', 'new-immigrant', 'han-chinese')),
  ethnicity VARCHAR(100),
  languages TEXT NOT NULL DEFAULT '[]', -- JSON array stored as TEXT
  religious_belief VARCHAR(100),
  cultural_preferences TEXT NOT NULL DEFAULT '{}', -- JSON object stored as TEXT
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_cultural_profiles_user_id ON cultural_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_cultural_profiles_background ON cultural_profiles(cultural_background);

-- Create cultural_resources table for storing cultural consultation resources
CREATE TABLE IF NOT EXISTS cultural_resources (
  id VARCHAR(255) PRIMARY KEY,
  resource_type VARCHAR(50) NOT NULL CHECK(resource_type IN ('consultant', 'organization', 'document', 'link')),
  target_culture VARCHAR(100),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  contact_info TEXT DEFAULT '{}', -- JSON object stored as TEXT
  resource_url VARCHAR(500),
  language VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_cultural_resources_target_culture ON cultural_resources(target_culture);
CREATE INDEX IF NOT EXISTS idx_cultural_resources_resource_type ON cultural_resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_cultural_resources_language ON cultural_resources(language);

-- Create cultural_consultation_logs table for tracking consultation referrals
CREATE TABLE IF NOT EXISTS cultural_consultation_logs (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  resource_id VARCHAR(255),
  consultation_type VARCHAR(50) NOT NULL CHECK(consultation_type IN ('info', 'referral', 'custom')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (resource_id) REFERENCES cultural_resources(id) ON DELETE SET NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_cultural_consultation_logs_user_id ON cultural_consultation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_cultural_consultation_logs_resource_id ON cultural_consultation_logs(resource_id);
CREATE INDEX IF NOT EXISTS idx_cultural_consultation_logs_created_at ON cultural_consultation_logs(created_at);

