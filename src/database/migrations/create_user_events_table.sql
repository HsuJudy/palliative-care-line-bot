-- Migration: Create user_events table for analytics tracking
-- Phase 4.1: User Behavior Tracking

CREATE TABLE IF NOT EXISTS user_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL, -- LINE User ID（儲存原始 ID，在應用層進行 hash 處理以匿名化）
  event_name TEXT NOT NULL, -- 'user_followed', 'role_selected', 'fhir_auth_started', etc.
  event_properties TEXT, -- JSON 格式，儲存事件屬性
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_states(user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_events_user_id ON user_events(user_id);
CREATE INDEX IF NOT EXISTS idx_user_events_event_name ON user_events(event_name);
CREATE INDEX IF NOT EXISTS idx_user_events_created_at ON user_events(created_at);

