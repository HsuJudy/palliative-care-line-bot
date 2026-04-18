/**
 * Blockchain Proof Model
 * Defines the data structure for blockchain proof-of-existence records
 * @module models/blockchainProof
 */

/**
 * @typedef {Object} BlockchainProof
 * @property {string} id - Proof ID (VARCHAR primary key)
 * @property {string} recordingId - Recording ID (legacy recording, unique)
 * @property {string} hashValue - SHA-256 hash value (hex string, 64 characters)
 * @property {string} blockchainNetwork - Blockchain network ('ethereum', 'polygon', 'custom', 'testnet')
 * @property {string} transactionId - Blockchain transaction ID
 * @property {number} [blockNumber] - Block number where transaction was included
 * @property {string} [blockHash] - Block hash
 * @property {Date} timestamp - Timestamp when proof was created on blockchain
 * @property {string} verificationStatus - Verification status ('pending', 'confirmed', 'failed')
 * @property {Date} createdAt - Creation timestamp
 */

/**
 * Create blockchain proof object from database row
 * @param {Object} row - Database row
 * @returns {BlockchainProof} Blockchain proof object
 */
export function createBlockchainProofFromRow(row) {
  return {
    id: row.id,
    recordingId: row.recording_id || row.recordingId,
    hashValue: row.hash_value || row.hashValue,
    blockchainNetwork: row.blockchain_network || row.blockchainNetwork,
    transactionId: row.transaction_id || row.transactionId,
    blockNumber: row.block_number !== undefined && row.block_number !== null 
      ? (typeof row.block_number === 'number' ? row.block_number : parseInt(row.block_number, 10))
      : null,
    blockHash: row.block_hash || row.blockHash || null,
    timestamp: row.timestamp ? new Date(row.timestamp) : new Date(),
    verificationStatus: row.verification_status || row.verificationStatus || 'pending',
    createdAt: row.created_at ? new Date(row.created_at) : new Date()
  };
}

/**
 * Convert blockchain proof object to database insert format
 * @param {Partial<BlockchainProof>} proof - Blockchain proof object
 * @returns {Object} Database insert object
 */
export function blockchainProofToInsert(proof) {
  return {
    id: proof.id,
    recording_id: proof.recordingId,
    hash_value: proof.hashValue,
    blockchain_network: proof.blockchainNetwork,
    transaction_id: proof.transactionId,
    block_number: proof.blockNumber !== undefined && proof.blockNumber !== null ? proof.blockNumber : null,
    block_hash: proof.blockHash || null,
    timestamp: proof.timestamp instanceof Date ? proof.timestamp.toISOString() : proof.timestamp,
    verification_status: proof.verificationStatus || 'pending'
  };
}

/**
 * Create blockchain proof with default values
 * @param {Partial<BlockchainProof>} proof - Partial proof object
 * @returns {BlockchainProof} Complete proof object
 */
export function createBlockchainProof(proof) {
  return {
    id: proof.id || `bp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    recordingId: proof.recordingId,
    hashValue: proof.hashValue,
    blockchainNetwork: proof.blockchainNetwork || 'testnet',
    transactionId: proof.transactionId,
    blockNumber: proof.blockNumber || null,
    blockHash: proof.blockHash || null,
    timestamp: proof.timestamp || new Date(),
    verificationStatus: proof.verificationStatus || 'pending',
    createdAt: proof.createdAt || new Date()
  };
}

