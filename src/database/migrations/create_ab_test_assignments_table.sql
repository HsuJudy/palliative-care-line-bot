-- Migration: Create ab_test_assignments table for A/B testing
-- Phase 4.3: A/B Testing Framework

CREATE TABLE IF NOT EXISTS ab_test_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  test_name TEXT NOT NULL, -- 'welcome_message_length', 'ethnic_prompt_timing', 'fhir_auth_guide', etc.
  variant TEXT NOT NULL, -- 'A', 'B', 'C', etc.
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, test_name),
  FOREIGN KEY (user_id) REFERENCES user_states(user_id)
);

CREATE INDEX IF NOT EXISTS idx_ab_test_assignments_user_id ON ab_test_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_ab_test_assignments_test_name ON ab_test_assignments(test_name);

