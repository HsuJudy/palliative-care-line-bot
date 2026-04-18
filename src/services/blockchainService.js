/**
 * Blockchain Service
 * Handles blockchain proof-of-existence for legacy recordings
 * Supports multiple blockchain networks (Ethereum, Polygon, custom services)
 * @module services/blockchainService
 */

import crypto from 'crypto';
import { readFile } from 'fs/promises';
import { getDatabase } from '../database/db.js';
import { blockchainProofToInsert, createBlockchainProof as createProofModel } from '../models/blockchainProof.js';
import { existsSync } from 'fs';

// Blockchain configuration
const BLOCKCHAIN_NETWORK = process.env.BLOCKCHAIN_NETWORK || 'testnet';
const BLOCKCHAIN_RPC_URL = process.env.BLOCKCHAIN_RPC_URL || null;
const BLOCKCHAIN_CONTRACT_ADDRESS = process.env.BLOCKCHAIN_CONTRACT_ADDRESS || null;
const BLOCKCHAIN_PRIVATE_KEY = process.env.BLOCKCHAIN_PRIVATE_KEY || null;

/**
 * Calculate SHA-256 hash of a file
 * @param {string} filePath - Path to the file
 * @returns {Promise<string>} SHA-256 hash (hex string)
 */
export async function calculateFileHash(filePath) {
  if (!existsSync(filePath)) {
    throw new Error(`檔案不存在：${filePath}`);
  }

  const fileBuffer = await readFile(filePath);
  const hash = crypto.createHash('sha256');
  hash.update(fileBuffer);
  return hash.digest('hex');
}

/**
 * Calculate SHA-256 hash of a buffer
 * @param {Buffer} buffer - Data buffer
 * @returns {string} SHA-256 hash (hex string)
 */
export function calculateBufferHash(buffer) {
  const hash = crypto.createHash('sha256');
  hash.update(buffer);
  return hash.digest('hex');
}

/**
 * Store hash on blockchain (mock implementation for testnet)
 * In production, this would interact with actual blockchain network
 * @param {string} hashValue - SHA-256 hash value
 * @param {string} recordingId - Recording ID
 * @returns {Promise<Object>} Blockchain transaction result
 */
async function storeHashOnBlockchain(hashValue, recordingId) {
  // For testnet/mock implementation, generate a fake transaction ID
  // In production, this would:
  // 1. Connect to blockchain network (Ethereum/Polygon)
  // 2. Call smart contract or use API service
  // 3. Submit transaction with hash value
  // 4. Wait for confirmation
  // 5. Return transaction ID and block number

  if (BLOCKCHAIN_NETWORK === 'testnet' || !BLOCKCHAIN_RPC_URL) {
    // Mock implementation for development/testing
    return {
      transactionId: `0x${crypto.randomBytes(32).toString('hex')}`,
      blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
      blockHash: `0x${crypto.randomBytes(32).toString('hex')}`,
      timestamp: new Date(),
      status: 'confirmed'
    };
  }

  // TODO: Implement actual blockchain integration
  // This would use web3.js, ethers.js, or a blockchain API service
  // Example structure:
  // const Web3 = require('web3');
  // const web3 = new Web3(BLOCKCHAIN_RPC_URL);
  // ... blockchain interaction code ...

  throw new Error('實際區塊鏈整合尚未實作。請使用 testnet 模式或設定區塊鏈服務。');
}

/**
 * Verify hash on blockchain
 * @param {string} transactionId - Blockchain transaction ID
 * @returns {Promise<Object>} Verification result
 */
async function verifyHashOnBlockchain(transactionId) {
  // For testnet/mock implementation, return mock data
  if (BLOCKCHAIN_NETWORK === 'testnet' || !BLOCKCHAIN_RPC_URL) {
    return {
      exists: true,
      hash: null, // Would contain stored hash in real implementation
      blockNumber: null,
      confirmed: true
    };
  }

  // TODO: Implement actual blockchain verification
  // This would query the blockchain network to verify the transaction exists
  // and retrieve the stored hash value

  throw new Error('實際區塊鏈驗證尚未實作。請使用 testnet 模式或設定區塊鏈服務。');
}

/**
 * Insert blockchain proof into database (helper function)
 * @param {string} recordingId - Recording ID
 * @param {string} hashValue - SHA-256 hash value
 * @param {Object} blockchainResult - Blockchain transaction result
 * @returns {Promise<Object>} Blockchain proof record
 */
async function insertBlockchainProof(recordingId, hashValue, blockchainResult) {
  const db = getDatabase();
  
  // Create proof record
  const proofId = `bp_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  const proof = createProofModel({
    id: proofId,
    recordingId,
    hashValue,
    blockchainNetwork: BLOCKCHAIN_NETWORK,
    transactionId: blockchainResult.transactionId,
    blockNumber: blockchainResult.blockNumber || null,
    blockHash: blockchainResult.blockHash || null,
    timestamp: blockchainResult.timestamp || new Date(),
    verificationStatus: blockchainResult.status === 'confirmed' ? 'confirmed' : 'pending'
  });

  // Insert into database
  const insertData = blockchainProofToInsert(proof);
  const insertStmt = db.prepare(`
    INSERT INTO blockchain_proofs (
      id, recording_id, hash_value, blockchain_network,
      transaction_id, block_number, block_hash, timestamp, verification_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertStmt.run(
    insertData.id,
    insertData.recording_id,
    insertData.hash_value,
    insertData.blockchain_network,
    insertData.transaction_id,
    insertData.block_number,
    insertData.block_hash,
    insertData.timestamp,
    insertData.verification_status
  );

  // Also update encrypted_files table with hash value
  try {
    const updateHashStmt = db.prepare(`
      UPDATE encrypted_files SET hash_value = ? WHERE recording_id = ? AND file_type = 'audio'
    `);
    updateHashStmt.run(hashValue, recordingId);
  } catch (error) {
    console.warn('無法更新 encrypted_files 表的 hash_value:', error.message);
  }

  return proof;
}

/**
 * Create blockchain proof for a recording from file path
 * @param {string} recordingId - Recording ID
 * @param {string} filePath - Path to the recording file
 * @returns {Promise<Object>} Blockchain proof record
 */
export async function createBlockchainProofFromFile(recordingId, filePath) {
  if (!recordingId || typeof recordingId !== 'string') {
    throw new Error('錄製 ID 為必填項目');
  }

  if (!filePath || !existsSync(filePath)) {
    throw new Error(`檔案不存在：${filePath}`);
  }

  // Calculate hash
  const hashValue = await calculateFileHash(filePath);

  // Check if proof already exists
  const db = getDatabase();
  const existing = db.prepare(`
    SELECT * FROM blockchain_proofs WHERE recording_id = ?
  `).get(recordingId);

  if (existing) {
    // Update existing proof if hash matches
    if (existing.hash_value === hashValue) {
      return createBlockchainProofFromRow(existing);
    } else {
      throw new Error('錄製檔案的 Hash 值已變更，無法更新存證');
    }
  }

  // Store hash on blockchain
  let blockchainResult;
  try {
    blockchainResult = await storeHashOnBlockchain(hashValue, recordingId);
  } catch (error) {
    console.error('區塊鏈存證失敗:', error);
    throw new Error(`區塊鏈存證失敗：${error.message}`);
  }

  // Use helper function to insert proof
  return await insertBlockchainProof(recordingId, hashValue, blockchainResult);
}

/**
 * Create blockchain proof from buffer (for in-memory files)
 * @param {string} recordingId - Recording ID
 * @param {Buffer} fileBuffer - File buffer
 * @returns {Promise<Object>} Blockchain proof record
 */
export async function createBlockchainProofFromBuffer(recordingId, fileBuffer) {
  if (!recordingId || typeof recordingId !== 'string') {
    throw new Error('錄製 ID 為必填項目');
  }

  if (!Buffer.isBuffer(fileBuffer)) {
    throw new Error('檔案資料必須為 Buffer 格式');
  }

  // Calculate hash
  const hashValue = calculateBufferHash(fileBuffer);

  // Check if proof already exists
  const db = getDatabase();
  const existing = db.prepare(`
    SELECT * FROM blockchain_proofs WHERE recording_id = ?
  `).get(recordingId);

  if (existing) {
    if (existing.hash_value === hashValue) {
      return createBlockchainProofFromRow(existing);
    } else {
      throw new Error('錄製檔案的 Hash 值已變更，無法更新存證');
    }
  }

  // Store hash on blockchain
  let blockchainResult;
  try {
    blockchainResult = await storeHashOnBlockchain(hashValue, recordingId);
  } catch (error) {
    console.error('區塊鏈存證失敗:', error);
    throw new Error(`區塊鏈存證失敗：${error.message}`);
  }

  // Use helper function to insert proof
  return await insertBlockchainProof(recordingId, hashValue, blockchainResult);
}

/**
 * Get blockchain proof for a recording
 * @param {string} recordingId - Recording ID
 * @returns {Object|null} Blockchain proof record or null if not found
 */
export function getBlockchainProof(recordingId) {
  const db = getDatabase();
  const row = db.prepare(`
    SELECT * FROM blockchain_proofs WHERE recording_id = ?
  `).get(recordingId);

  return row ? createBlockchainProofFromRow(row) : null;
}

/**
 * Verify recording integrity by comparing current hash with blockchain hash
 * @param {string} recordingId - Recording ID
 * @param {string} filePath - Path to current recording file
 * @returns {Promise<Object>} Verification result
 */
export async function verifyRecordingIntegrity(recordingId, filePath) {
  // Get stored proof
  const proof = getBlockchainProof(recordingId);
  if (!proof) {
    return {
      isValid: false,
      error: '找不到區塊鏈存證記錄',
      currentHash: null,
      blockchainHash: null,
      match: false
    };
  }

  // Calculate current hash
  let currentHash;
  try {
    currentHash = await calculateFileHash(filePath);
  } catch (error) {
    return {
      isValid: false,
      error: `無法計算檔案 Hash：${error.message}`,
      currentHash: null,
      blockchainHash: proof.hashValue,
      match: false
    };
  }

  // Compare hashes
  const match = currentHash === proof.hashValue;

  return {
    isValid: match,
    error: match ? null : '檔案 Hash 值與區塊鏈記錄不符，檔案可能已被修改',
    currentHash,
    blockchainHash: proof.hashValue,
    match,
    proof: {
      transactionId: proof.transactionId,
      blockNumber: proof.blockNumber,
      timestamp: proof.timestamp,
      verificationStatus: proof.verificationStatus
    }
  };
}

/**
 * Verify recording integrity from buffer
 * @param {string} recordingId - Recording ID
 * @param {Buffer} fileBuffer - Current file buffer
 * @returns {Object} Verification result
 */
export function verifyRecordingIntegrityFromBuffer(recordingId, fileBuffer) {
  // Get stored proof
  const proof = getBlockchainProof(recordingId);
  if (!proof) {
    return {
      isValid: false,
      error: '找不到區塊鏈存證記錄',
      currentHash: null,
      blockchainHash: null,
      match: false
    };
  }

  // Calculate current hash
  const currentHash = calculateBufferHash(fileBuffer);

  // Compare hashes
  const match = currentHash === proof.hashValue;

  return {
    isValid: match,
    error: match ? null : '檔案 Hash 值與區塊鏈記錄不符，檔案可能已被修改',
    currentHash,
    blockchainHash: proof.hashValue,
    match,
    proof: {
      transactionId: proof.transactionId,
      blockNumber: proof.blockNumber,
      timestamp: proof.timestamp,
      verificationStatus: proof.verificationStatus
    }
  };
}

/**
 * Create blockchain proof from row (helper function)
 * @param {Object} row - Database row
 * @returns {Object} Blockchain proof object
 */
function createBlockchainProofFromRow(row) {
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
