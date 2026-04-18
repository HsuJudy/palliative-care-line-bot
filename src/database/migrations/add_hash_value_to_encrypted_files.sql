-- Add hash_value column to encrypted_files table for storing SHA-256 hash of recordings
-- This allows quick integrity verification without querying blockchain
ALTER TABLE encrypted_files ADD COLUMN IF NOT EXISTS hash_value VARCHAR(64);

-- Create index for hash_value lookups
CREATE INDEX IF NOT EXISTS idx_encrypted_files_hash_value ON encrypted_files(hash_value);

