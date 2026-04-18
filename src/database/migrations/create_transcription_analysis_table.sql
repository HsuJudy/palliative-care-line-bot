-- Create transcription_analysis table
CREATE TABLE IF NOT EXISTS transcription_analysis (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL UNIQUE,
  transcription_text TEXT NOT NULL,
  transcription_formatted TEXT,
  language VARCHAR(10) DEFAULT 'zh-TW',
  confidence_score DECIMAL(5,2),
  processing_time_seconds INT,
  emotion_analysis JSON,
  emotion_summary TEXT,
  key_moments JSON,
  status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create emotion_labels table
CREATE TABLE IF NOT EXISTS emotion_labels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label_name VARCHAR(50) NOT NULL,
  label_zh_tw VARCHAR(50) NOT NULL,
  category VARCHAR(20) NOT NULL CHECK(category IN ('positive', 'neutral', 'caring')),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default emotion labels
INSERT OR IGNORE INTO emotion_labels (label_name, label_zh_tw, category, description) VALUES
('calm', '平靜', 'neutral', '平靜、安詳的情緒'),
('grateful', '感激', 'positive', '感謝、感恩的情緒'),
('love', '愛', 'caring', '愛、關懷的情緒'),
('hope', '希望', 'positive', '希望、期待的情緒'),
('nostalgia', '不捨', 'caring', '不捨、懷念的情緒'),
('peaceful', '安詳', 'neutral', '安詳、寧靜的情緒');

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_recording_id ON transcription_analysis(recording_id);
CREATE INDEX IF NOT EXISTS idx_status ON transcription_analysis(status);
CREATE INDEX IF NOT EXISTS idx_label_name ON emotion_labels(label_name);

