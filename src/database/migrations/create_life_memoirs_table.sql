-- Create life_memoirs table for storing user life memoirs
CREATE TABLE IF NOT EXISTS life_memoirs (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  title VARCHAR(255),
  content TEXT, -- Markdown format
  status VARCHAR(50) DEFAULT 'draft' CHECK(status IN ('draft', 'completed', 'archived')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create memoir_questions table for storing Q&A pairs
CREATE TABLE IF NOT EXISTS memoir_questions (
  id VARCHAR(255) PRIMARY KEY,
  memoir_id VARCHAR(255) NOT NULL,
  question_text TEXT NOT NULL,
  answer_text TEXT,
  answer_audio_url VARCHAR(500),
  question_order INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (memoir_id) REFERENCES life_memoirs(id) ON DELETE CASCADE
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_life_memoirs_user_id ON life_memoirs(user_id);
CREATE INDEX IF NOT EXISTS idx_life_memoirs_status ON life_memoirs(status);
CREATE INDEX IF NOT EXISTS idx_memoir_questions_memoir_id ON memoir_questions(memoir_id);
CREATE INDEX IF NOT EXISTS idx_memoir_questions_order ON memoir_questions(memoir_id, question_order);

