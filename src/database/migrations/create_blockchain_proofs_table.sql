-- Create blockchain_proofs table for storing blockchain proof-of-existence records
-- This table tracks SHA-256 hashes of legacy recordings stored on blockchain
CREATE TABLE IF NOT EXISTS blockchain_proofs (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL UNIQUE,
  hash_value VARCHAR(64) NOT NULL, -- SHA-256 hex string
  blockchain_network VARCHAR(50) NOT NULL, -- 'ethereum', 'polygon', 'custom', 'testnet'
  transaction_id VARCHAR(255) NOT NULL,
  block_number BIGINT,
  block_hash VARCHAR(66),
  timestamp TIMESTAMP NOT NULL,
  verification_status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'confirmed', 'failed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_blockchain_proofs_recording_id ON blockchain_proofs(recording_id);
CREATE INDEX IF NOT EXISTS idx_blockchain_proofs_hash_value ON blockchain_proofs(hash_value);
CREATE INDEX IF NOT EXISTS idx_blockchain_proofs_tx_id ON blockchain_proofs(transaction_id);
CREATE INDEX IF NOT EXISTS idx_blockchain_proofs_verification_status ON blockchain_proofs(verification_status);

