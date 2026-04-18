/**
 * Audio File Encryption Utilities
 * Encrypt audio files for PDPA-compliant storage
 * @module utils/audioEncryption
 */

import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

/**
 * Encryption algorithm
 */
const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 16; // 128 bits
const SALT_LENGTH = 16;
const TAG_LENGTH = 16;

/**
 * Derive encryption key from password
 * @param {string} password - Encryption password (from env)
 * @param {Buffer} salt - Salt buffer
 * @returns {Promise<Buffer>} Derived key
 */
async function deriveKey(password, salt) {
  const key = await scryptAsync(password, salt, KEY_LENGTH);
  return Buffer.from(key);
}

/**
 * Encrypt audio buffer
 * @param {Buffer} audioBuffer - Audio file buffer to encrypt
 * @param {string} password - Encryption password (defaults to env var)
 * @returns {Promise<Object>} Encrypted data with salt, iv, tag, and encrypted buffer
 */
export async function encryptAudioBuffer(audioBuffer, password = null) {
  const encryptionPassword = password || process.env.AUDIO_ENCRYPTION_KEY || 'default-key-change-in-production';

  if (!Buffer.isBuffer(audioBuffer)) {
    throw new Error('音訊資料必須為 Buffer 格式');
  }

  try {
    // Generate salt and IV
    const salt = randomBytes(SALT_LENGTH);
    const iv = randomBytes(IV_LENGTH);

    // Derive key from password
    const key = await deriveKey(encryptionPassword, salt);

    // Create cipher
    const cipher = createCipheriv(ALGORITHM, key, iv);

    // Encrypt audio buffer
    const encrypted = Buffer.concat([
      cipher.update(audioBuffer),
      cipher.final(),
    ]);

    // Get authentication tag
    const tag = cipher.getAuthTag();

    return {
      encrypted: encrypted,
      salt: salt,
      iv: iv,
      tag: tag,
      algorithm: ALGORITHM,
    };
  } catch (error) {
    throw new Error(`音訊加密失敗: ${error.message}`);
  }
}

/**
 * Decrypt audio buffer
 * @param {Object} encryptedData - Encrypted data object
 * @param {Buffer} encryptedData.encrypted - Encrypted buffer
 * @param {Buffer} encryptedData.salt - Salt buffer
 * @param {Buffer} encryptedData.iv - IV buffer
 * @param {Buffer} encryptedData.tag - Authentication tag
 * @param {string} password - Decryption password (defaults to env var)
 * @returns {Promise<Buffer>} Decrypted audio buffer
 */
export async function decryptAudioBuffer(encryptedData, password = null) {
  const encryptionPassword = password || process.env.AUDIO_ENCRYPTION_KEY || 'default-key-change-in-production';

  const { encrypted, salt, iv, tag } = encryptedData;

  if (!Buffer.isBuffer(encrypted) || !Buffer.isBuffer(salt) || !Buffer.isBuffer(iv) || !Buffer.isBuffer(tag)) {
    throw new Error('加密資料格式無效');
  }

  try {
    // Derive key from password
    const key = await deriveKey(encryptionPassword, salt);

    // Create decipher
    const decipher = createDecipheriv(encryptedData.algorithm || ALGORITHM, key, iv);
    decipher.setAuthTag(tag);

    // Decrypt audio buffer
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);

    return decrypted;
  } catch (error) {
    throw new Error(`音訊解密失敗: ${error.message}`);
  }
}

/**
 * Encrypt audio file and save to disk
 * @param {Buffer} audioBuffer - Audio buffer to encrypt
 * @param {string} outputPath - Output file path
 * @param {string} password - Encryption password (optional)
 * @returns {Promise<string>} Path to encrypted file
 */
export async function encryptAndSaveAudio(audioBuffer, outputPath, password = null) {
  const { writeFileSync, existsSync, mkdirSync } = await import('fs');
  const { dirname } = await import('path');

  // Ensure output directory exists
  const outputDir = dirname(outputPath);
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  // Encrypt audio buffer
  const encryptedData = await encryptAudioBuffer(audioBuffer, password);

  // Combine salt, iv, tag, and encrypted data
  const combined = Buffer.concat([
    encryptedData.salt,
    encryptedData.iv,
    encryptedData.tag,
    encryptedData.encrypted,
  ]);

  // Save to file
  writeFileSync(outputPath, combined);

  return outputPath;
}

/**
 * Load and decrypt audio file from disk
 * @param {string} filePath - Encrypted file path
 * @param {string} password - Decryption password (optional)
 * @returns {Promise<Buffer>} Decrypted audio buffer
 */
export async function loadAndDecryptAudio(filePath, password = null) {
  const { readFileSync, existsSync } = await import('fs');

  if (!existsSync(filePath)) {
    throw new Error(`加密檔案不存在: ${filePath}`);
  }

  // Read encrypted file
  const combined = readFileSync(filePath);

  // Extract components
  let offset = 0;
  const salt = combined.slice(offset, offset + SALT_LENGTH);
  offset += SALT_LENGTH;
  const iv = combined.slice(offset, offset + IV_LENGTH);
  offset += IV_LENGTH;
  const tag = combined.slice(offset, offset + TAG_LENGTH);
  offset += TAG_LENGTH;
  const encrypted = combined.slice(offset);

  // Decrypt
  const decrypted = await decryptAudioBuffer(
    {
      encrypted,
      salt,
      iv,
      tag,
      algorithm: ALGORITHM,
    },
    password
  );

  return decrypted;
}



