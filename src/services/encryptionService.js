/**
 * Encryption Service
 * Handles AES-256-GCM encryption and decryption for legacy recordings
 * Complies with Taiwan PDPA requirements
 * @module services/encryptionService
 */

import crypto from 'crypto';
import { createHash } from 'crypto';
import { pipeline } from 'stream/promises';
import { createReadStream, createWriteStream, unlinkSync, existsSync } from 'fs';
import { join } from 'path';
import { mkdir } from 'fs/promises';

// Algorithm: AES-256-GCM (Galois/Counter Mode)
const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 256 bits = 32 bytes
const IV_LENGTH = 12; // 96 bits for GCM (recommended)
const TAG_LENGTH = 16; // 128 bits authentication tag

/**
 * Encrypt data buffer using AES-256-GCM
 * @param {Buffer} data - Data to encrypt
 * @param {Buffer} key - Encryption key (32 bytes)
 * @param {Buffer} [iv] - Initialization Vector (optional, will be generated if not provided)
 * @returns {Promise<Object>} Encryption result with encrypted data, IV, and tag
 */
export async function encryptData(data, key, iv = null) {
  if (!Buffer.isBuffer(data)) {
    throw new Error('Data must be a Buffer');
  }
  
  if (!Buffer.isBuffer(key) || key.length !== KEY_LENGTH) {
    throw new Error(`Key must be a Buffer of ${KEY_LENGTH} bytes`);
  }

  // Generate IV if not provided
  const initializationVector = iv || crypto.randomBytes(IV_LENGTH);
  
  // Create cipher
  const cipher = crypto.createCipheriv(ALGORITHM, key, initializationVector);
  
  // Encrypt data
  const encrypted = Buffer.concat([
    cipher.update(data),
    cipher.final()
  ]);
  
  // Get authentication tag
  const tag = cipher.getAuthTag();
  
  // Calculate checksum (SHA-256)
  const checksum = createHash('sha256').update(data).digest('hex');
  
  return {
    encryptedData: encrypted,
    iv: initializationVector,
    tag: tag,
    checksum: checksum
  };
}

/**
 * Decrypt data buffer using AES-256-GCM
 * @param {Buffer} encryptedData - Encrypted data
 * @param {Buffer} key - Decryption key (32 bytes)
 * @param {Buffer} iv - Initialization Vector
 * @param {Buffer} tag - Authentication tag
 * @param {string} expectedChecksum - Expected SHA-256 checksum for verification
 * @returns {Promise<Buffer>} Decrypted data
 */
export async function decryptData(encryptedData, key, iv, tag, expectedChecksum = null) {
  if (!Buffer.isBuffer(encryptedData)) {
    throw new Error('Encrypted data must be a Buffer');
  }
  
  if (!Buffer.isBuffer(key) || key.length !== KEY_LENGTH) {
    throw new Error(`Key must be a Buffer of ${KEY_LENGTH} bytes`);
  }
  
  if (!Buffer.isBuffer(iv) || iv.length !== IV_LENGTH) {
    throw new Error(`IV must be a Buffer of ${IV_LENGTH} bytes`);
  }
  
  if (!Buffer.isBuffer(tag) || tag.length !== TAG_LENGTH) {
    throw new Error(`Tag must be a Buffer of ${TAG_LENGTH} bytes`);
  }

  // Create decipher
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  
  // Decrypt data
  let decrypted;
  try {
    decrypted = Buffer.concat([
      decipher.update(encryptedData),
      decipher.final()
    ]);
  } catch (error) {
    throw new Error(`解密失敗：${error.message}`);
  }
  
  // Verify checksum if provided
  if (expectedChecksum) {
    const actualChecksum = createHash('sha256').update(decrypted).digest('hex');
    if (actualChecksum !== expectedChecksum) {
      throw new Error('資料完整性驗證失敗：checksum 不匹配');
    }
  }
  
  return decrypted;
}

/**
 * Encrypt file using AES-256-GCM (stream-based for large files)
 * @param {string} inputFilePath - Path to input file
 * @param {string} outputFilePath - Path to output encrypted file
 * @param {Buffer} key - Encryption key (32 bytes)
 * @param {Buffer} [iv] - Initialization Vector (optional)
 * @returns {Promise<Object>} Encryption result with IV, tag, and checksum
 */
export async function encryptFile(inputFilePath, outputFilePath, key, iv = null) {
  if (!existsSync(inputFilePath)) {
    throw new Error(`輸入檔案不存在：${inputFilePath}`);
  }
  
  if (!Buffer.isBuffer(key) || key.length !== KEY_LENGTH) {
    throw new Error(`Key must be a Buffer of ${KEY_LENGTH} bytes`);
  }

  // Generate IV if not provided
  const initializationVector = iv || crypto.randomBytes(IV_LENGTH);
  
  // Create cipher
  const cipher = crypto.createCipheriv(ALGORITHM, key, initializationVector);
  
  // Create hash for checksum calculation
  const hash = createHash('sha256');
  
  // Ensure output directory exists
  const outputDir = outputFilePath.substring(0, outputFilePath.lastIndexOf('/') || outputFilePath.lastIndexOf('\\'));
  if (outputDir && !existsSync(outputDir)) {
    await mkdir(outputDir, { recursive: true });
  }
  
  // For small files (< 10MB), use buffer-based approach for reliability
  // For larger files, use streams
  const fs = await import('fs');
  const fileStats = fs.statSync(inputFilePath);
  const fileSize = fileStats.size;
  const SMALL_FILE_THRESHOLD = 10 * 1024 * 1024; // 10MB
  
  if (fileSize < SMALL_FILE_THRESHOLD) {
    // Buffer-based approach for small files - more reliable
    const fileData = fs.readFileSync(inputFilePath);
    const encryptResult = await encryptData(fileData, key, initializationVector);
    
    // Write to file: IV + encrypted data + tag
    const outputBuffer = Buffer.concat([
      initializationVector,
      encryptResult.encryptedData,
      encryptResult.tag
    ]);
    fs.writeFileSync(outputFilePath, outputBuffer);
    
    return {
      iv: initializationVector,
      tag: encryptResult.tag,
      checksum: encryptResult.checksum,
      fileSize: outputBuffer.length
    };
  }
  
  // Stream-based approach for large files
  const inputStream = createReadStream(inputFilePath);
  const outputStream = createWriteStream(outputFilePath);
  
  // Write IV first (so we can read it later during decryption)
  await new Promise((resolve, reject) => {
    if (outputStream.write(initializationVector)) {
      resolve();
    } else {
      outputStream.once('drain', resolve);
      outputStream.once('error', reject);
    }
  });
  
  // Use Transform stream for checksum calculation
  const { Transform, Writable } = await import('stream');
  const checksumTransform = new Transform({
    transform(chunk, encoding, callback) {
      hash.update(chunk);
      this.push(chunk);
      callback();
    }
  });
  
  // Custom Writable that doesn't auto-close output stream
  // This allows us to write the tag after encryption completes
  let tag;
  const encryptedDataWriter = new Writable({
    write(chunk, encoding, callback) {
      if (!outputStream.write(chunk)) {
        outputStream.once('drain', callback);
      } else {
        callback();
      }
    },
    final(callback) {
      // After cipher stream finishes, get the authentication tag
      // This is called after cipher.final() is invoked by pipeline
      try {
        tag = cipher.getAuthTag();
        callback();
      } catch (error) {
        callback(error);
      }
    }
  });
  
  // Set up error handling
  const cleanup = (error) => {
    inputStream.destroy();
    outputStream.destroy();
    checksumTransform.destroy();
    cipher.destroy();
    encryptedDataWriter.destroy();
    if (error) throw error;
  };
  
  inputStream.on('error', cleanup);
  checksumTransform.on('error', cleanup);
  cipher.on('error', cleanup);
  encryptedDataWriter.on('error', cleanup);
  outputStream.on('error', cleanup);
  
  try {
    // Use pipeline() for proper stream completion handling
    // pipeline() ensures cipher.final() is called before final() callback
    await pipeline(
      inputStream,
      checksumTransform,
      cipher,
      encryptedDataWriter
    );
    
    // Tag is now available (set in encryptedDataWriter.final())
    if (!tag) {
      throw new Error('Authentication tag not available after encryption');
    }
    
    // Write tag at the end
    if (!outputStream.write(tag)) {
      await new Promise((resolve) => outputStream.once('drain', resolve));
    }
  } catch (error) {
    cleanup(error);
    throw error;
  }
  
  // Close the stream and wait for it to finish
  outputStream.end();
  await new Promise((resolve, reject) => {
    if (outputStream.writableEnded) {
      resolve();
    } else {
      const timeout = setTimeout(() => {
        reject(new Error('Stream close timeout after 30s'));
      }, 30000);
      
      outputStream.once('finish', () => {
        clearTimeout(timeout);
        resolve();
      });
      outputStream.once('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    }
  });
  
  const checksum = hash.digest('hex');
  
  return {
    iv: initializationVector,
    tag: tag,
    checksum: checksum,
    fileSize: (await import('fs')).statSync(outputFilePath).size
  };
}

/**
 * Decrypt file using AES-256-GCM (stream-based for large files)
 * @param {string} inputFilePath - Path to input encrypted file
 * @param {string} outputFilePath - Path to output decrypted file
 * @param {Buffer} key - Decryption key (32 bytes)
 * @param {string} expectedChecksum - Expected SHA-256 checksum for verification
 * @returns {Promise<Object>} Decryption result with checksum
 */
export async function decryptFile(inputFilePath, outputFilePath, key, expectedChecksum = null) {
  if (!existsSync(inputFilePath)) {
    throw new Error(`加密檔案不存在：${inputFilePath}`);
  }
  
  if (!Buffer.isBuffer(key) || key.length !== KEY_LENGTH) {
    throw new Error(`Key must be a Buffer of ${KEY_LENGTH} bytes`);
  }

  const fs = await import('fs');
  const fileStats = fs.statSync(inputFilePath);
  const fileSize = fileStats.size;
  
  // Check minimum file size (IV + at least 1 byte data + tag)
  const minSize = IV_LENGTH + 1 + TAG_LENGTH;
  if (fileSize < minSize) {
    throw new Error(`檔案大小異常（太小）：${fileSize} bytes`);
  }
  
  // Read IV (first 12 bytes)
  const fileHandle = await fs.promises.open(inputFilePath, 'r');
  const ivBuffer = Buffer.alloc(IV_LENGTH);
  await fileHandle.read(ivBuffer, 0, IV_LENGTH, 0);
  
  // Read tag (last 16 bytes)
  const tagBuffer = Buffer.alloc(TAG_LENGTH);
  await fileHandle.read(tagBuffer, 0, TAG_LENGTH, fileSize - TAG_LENGTH);
  
  // Create decipher
  const decipher = crypto.createDecipheriv(ALGORITHM, key, ivBuffer);
  decipher.setAuthTag(tagBuffer);
  
  // Create hash for checksum verification
  const hash = createHash('sha256');
  
  // Ensure output directory exists
  const outputDir = outputFilePath.substring(0, outputFilePath.lastIndexOf('/') || outputFilePath.lastIndexOf('\\'));
  if (outputDir && !existsSync(outputDir)) {
    await mkdir(outputDir, { recursive: true });
  }
  
  // Create streams
  const inputStream = createReadStream(inputFilePath, {
    start: IV_LENGTH, // Skip IV
    end: fileSize - TAG_LENGTH - 1 // Exclude tag
  });
  const outputStream = createWriteStream(outputFilePath);
  
  // Decrypt and verify
  try {
    await pipeline(
      inputStream,
      decipher,
      // Calculate checksum while writing
      async function* (source) {
        for await (const chunk of source) {
          hash.update(chunk);
          yield chunk;
        }
      },
      outputStream
    );
    
    // Pipeline should close the stream, but ensure it's fully flushed
    if (!outputStream.writableEnded) {
      await new Promise((resolve, reject) => {
        if (outputStream.writableEnded) {
          resolve();
        } else {
          outputStream.once('finish', resolve);
          outputStream.once('error', reject);
          // Add timeout to prevent hanging
          setTimeout(() => {
            if (!outputStream.writableEnded) {
              reject(new Error('Stream close timeout'));
            }
          }, 30000); // 30 second timeout
        }
      });
    }
  } catch (error) {
    // Clean up streams and output file if decryption failed
    inputStream.destroy();
    outputStream.destroy();
    if (existsSync(outputFilePath)) {
      unlinkSync(outputFilePath);
    }
    await fileHandle.close();
    throw new Error(`解密失敗：${error.message}`);
  }
  
  await fileHandle.close();
  
  const checksum = hash.digest('hex');
  
  // Verify checksum if provided
  if (expectedChecksum && checksum !== expectedChecksum) {
    // Clean up output file if checksum doesn't match
    if (existsSync(outputFilePath)) {
      unlinkSync(outputFilePath);
    }
    throw new Error('資料完整性驗證失敗：checksum 不匹配');
  }
  
  return {
    checksum: checksum
  };
}

/**
 * Encrypt text/JSON data
 * @param {string|Object} data - Text or JSON object to encrypt
 * @param {Buffer} key - Encryption key (32 bytes)
 * @returns {Promise<Object>} Encryption result with base64-encoded data, IV, tag, and checksum
 */
export async function encryptText(data, key) {
  let dataBuffer;
  
  if (typeof data === 'string') {
    dataBuffer = Buffer.from(data, 'utf8');
  } else if (typeof data === 'object') {
    dataBuffer = Buffer.from(JSON.stringify(data), 'utf8');
  } else {
    throw new Error('Data must be a string or object');
  }
  
  const result = await encryptData(dataBuffer, key);
  
  return {
    encryptedData: result.encryptedData.toString('base64'),
    iv: result.iv.toString('base64'),
    tag: result.tag.toString('base64'),
    checksum: result.checksum
  };
}

/**
 * Decrypt text/JSON data
 * @param {string} encryptedDataBase64 - Base64-encoded encrypted data
 * @param {Buffer} key - Decryption key (32 bytes)
 * @param {string} ivBase64 - Base64-encoded IV
 * @param {string} tagBase64 - Base64-encoded tag
 * @param {string} expectedChecksum - Expected SHA-256 checksum
 * @param {boolean} parseJson - Whether to parse as JSON
 * @returns {Promise<string|Object>} Decrypted text or JSON object
 */
export async function decryptText(encryptedDataBase64, key, ivBase64, tagBase64, expectedChecksum = null, parseJson = false) {
  const encryptedData = Buffer.from(encryptedDataBase64, 'base64');
  const iv = Buffer.from(ivBase64, 'base64');
  const tag = Buffer.from(tagBase64, 'base64');
  
  const decrypted = await decryptData(encryptedData, key, iv, tag, expectedChecksum);
  const text = decrypted.toString('utf8');
  
  return parseJson ? JSON.parse(text) : text;
}

/**
 * Generate a random encryption key (32 bytes)
 * @returns {Buffer} Random encryption key
 */
export function generateKey() {
  return crypto.randomBytes(KEY_LENGTH);
}

/**
 * Derive key from password using PBKDF2 (for master key derivation)
 * @param {string} password - Password string
 * @param {Buffer} salt - Salt (optional, will be generated if not provided)
 * @param {number} iterations - PBKDF2 iterations (default: 100000)
 * @returns {Promise<Object>} Derived key and salt
 */
export async function deriveKeyFromPassword(password, salt = null, iterations = 100000) {
  const saltBuffer = salt || crypto.randomBytes(32);
  const key = crypto.pbkdf2Sync(password, saltBuffer, iterations, KEY_LENGTH, 'sha256');
  
  return {
    key: key,
    salt: saltBuffer
  };
}

