import jwt from 'jsonwebtoken';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import crypto from 'crypto';

// Reload environment variables to ensure latest values
dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Token storage (in-memory, can be replaced with database)
let tokenStore = {
  accessToken: null,
  keyId: null,
  expiresAt: null,
};

/**
 * Convert JWK (JSON Web Key) format to PEM format for use with jsonwebtoken
 * According to LINE documentation, keys are RSA 2048-bit with RS256
 * Node.js crypto.createPrivateKey() supports JWK format natively
 * @param {Object} jwk - JWK object with RSA private key parameters
 * @returns {string} PEM formatted private key
 */
function convertJWKToPEM(jwk) {
  try {
    // Node.js crypto.createPrivateKey() can accept JWK format directly
    const keyObject = crypto.createPrivateKey({
      key: jwk,
      format: 'jwk',
    });

    // Export as PEM format (PKCS#1 format for RSA)
    // jsonwebtoken library expects PEM format
    return keyObject.export({
      type: 'pkcs1',
      format: 'pem',
    });
  } catch (error) {
    throw new Error(`Failed to convert JWK to PEM: ${error.message}. Ensure JWK contains all required RSA parameters (kty, n, e, d, and optionally p, q, dp, dq, qi).`);
  }
}

/**
 * Generate JWT assertion for LINE channel access token v2.1
 * According to LINE documentation: https://developers.line.biz/en/docs/messaging-api/generate-json-web-token/
 * @returns {string} JWT assertion token
 */
export function generateJWTAssertion() {
  const channelId = process.env.LINE_CHANNEL_ID;
  const privateKeyPath = process.env.LINE_PRIVATE_KEY_PATH;
  const keyId = process.env.LINE_KEY_ID;

  if (!channelId) {
    throw new Error('LINE_CHANNEL_ID must be set in .env');
  }

  if (!privateKeyPath) {
    throw new Error('LINE_PRIVATE_KEY_PATH must be set in .env (path to private key file)');
  }

  // LINE_KEY_ID (kid) is required for JWT assertion
  // It's the key ID returned by LINE after registering the public key
  if (!keyId) {
    throw new Error(
      'LINE_KEY_ID must be set in .env. ' +
      'Get it from LINE Developers Console after registering your public key. ' +
      'See: https://developers.line.biz/en/docs/messaging-api/generate-json-web-token/#register-public-key-and-get-kid'
    );
  }

  // Read private key file (supports both relative and absolute paths)
  let privateKey;
  let isJWK = false;
  try {
    // If path is absolute, use it directly; otherwise, join with process.cwd()
    const keyPath = privateKeyPath.startsWith('/') 
      ? privateKeyPath 
      : join(process.cwd(), privateKeyPath);
    const keyContent = readFileSync(keyPath, 'utf8');
    
    // Check if key is in JWK format (JSON) or PEM format
    const trimmedContent = keyContent.trim();
    if (trimmedContent.startsWith('{')) {
      // JWK format (JSON Web Key) - as shown in LINE documentation examples
      isJWK = true;
      try {
        const jwk = JSON.parse(keyContent);
        
        // Validate JWK structure according to LINE documentation
        if (jwk.kty !== 'RSA') {
          throw new Error('JWK kty must be "RSA"');
        }
        if (jwk.alg && jwk.alg !== 'RS256') {
          throw new Error('JWK alg must be "RS256"');
        }
        if (!jwk.d || !jwk.n || !jwk.e) {
          throw new Error('JWK missing required RSA parameters (d, n, e)');
        }
        
        // Convert JWK to PEM format for use with jsonwebtoken library
        // According to LINE docs, keys should be RSA 2048-bit with RS256
        privateKey = convertJWKToPEM(jwk);
      } catch (parseError) {
        if (parseError.message.includes('kty') || parseError.message.includes('RSA') || parseError.message.includes('d')) {
          throw parseError;
        }
        throw new Error(`Invalid JWK format: ${parseError.message}`);
      }
    } else if (trimmedContent.includes('BEGIN') && trimmedContent.includes('PRIVATE')) {
      // PEM format - use directly
      privateKey = keyContent;
    } else {
      throw new Error('Private key format appears invalid. Expected PEM format (-----BEGIN PRIVATE KEY-----) or JWK format (JSON). See LINE documentation for JWK format examples.');
    }
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`Private key file not found: ${privateKeyPath}. Please check LINE_PRIVATE_KEY_PATH in .env`);
    }
    throw error;
  }

  // JWT payload for LINE channel access token v2.1
  // According to LINE docs: iss and sub must be the same (channel ID)
  const payload = {
    iss: channelId,
    sub: channelId, // Must be same as iss
    aud: 'https://api.line.me/',
    exp: Math.floor(Date.now() / 1000) + 60 * 30, // 30 minutes (max JWT lifetime)
    token_exp: 60 * 60 * 24 * 30, // Token expiration: 30 days (max channel access token lifetime)
  };

  // JWT header according to LINE documentation
  // Must include: alg (RS256), typ (JWT), kid (key ID from LINE)
  // The jsonwebtoken library automatically adds typ: 'JWT' and alg: 'RS256'
  // We just need to specify the kid (key ID) in the options
  const assertion = jwt.sign(payload, privateKey, {
    algorithm: 'RS256',
    keyid: keyId, // Required: Key ID from LINE Developers Console (kid in header)
  });

  return assertion;
}

/**
 * Check if JWT token service is properly configured
 * According to LINE documentation, JWT requires:
 * - LINE_CHANNEL_ID
 * - LINE_PRIVATE_KEY_PATH (path to private key file)
 * - LINE_KEY_ID (kid returned by LINE after registering public key)
 * @returns {{configured: boolean, missing: string[]}} Configuration status
 */
export function isJWTConfigured() {
  const missing = [];
  
  if (!process.env.LINE_CHANNEL_ID) {
    missing.push('LINE_CHANNEL_ID');
  }
  
  if (!process.env.LINE_PRIVATE_KEY_PATH) {
    missing.push('LINE_PRIVATE_KEY_PATH');
  }
  
  if (!process.env.LINE_KEY_ID) {
    missing.push('LINE_KEY_ID');
  }
  
  return {
    configured: missing.length === 0,
    missing: missing,
  };
}

/**
 * Issue channel access token v2.1 using JWT assertion
 * According to LINE documentation: https://developers.line.biz/en/reference/messaging-api/#issue-channel-access-token-v2-1
 * @returns {Promise<{access_token: string, key_id: string, expires_in: number}>}
 */
export async function issueChannelAccessToken() {
  // Check if JWT is properly configured before attempting
  const configStatus = isJWTConfigured();
  if (!configStatus.configured) {
    throw new Error(
      `JWT token service not configured. Missing: ${configStatus.missing.join(', ')}. ` +
      'See: https://developers.line.biz/en/docs/messaging-api/generate-json-web-token/'
    );
  }

  const assertion = generateJWTAssertion();

  const response = await fetch('https://api.line.me/oauth2/v2.1/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
      client_assertion: assertion,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `Failed to issue channel access token: ${response.status} ${errorText}`;
    
    // Provide more specific error message for channel key issues
    if (response.status === 404 && errorText.includes('Cannot find channel key')) {
      errorMessage = `JWT token service: Channel key not found (404).

This error means LINE cannot find a matching key. Common causes:
1. LINE_KEY_ID doesn't match the key ID in LINE Developers Console
   → Get the correct key ID from: LINE Developers Console → Channel Settings → Basic settings → Assertion signing key
2. The private key doesn't match the public key uploaded to LINE
   → Ensure you're using the private key from the same key pair as the registered public key
3. The public key wasn't registered in LINE Developers Console
   → Register your public key at: LINE Developers Console → Channel Settings → Basic settings → Register a public key

Setup guide: https://developers.line.biz/en/docs/messaging-api/generate-json-web-token/

System will fallback to LINE_CHANNEL_ACCESS_TOKEN.
Original error: ${errorText}`;
    } else if (response.status === 400) {
      errorMessage = `JWT token service: Invalid request (400). This usually means:
- JWT format is incorrect
- JWT payload is invalid (check iss, sub, aud, exp, token_exp)
- Private key format is incorrect

Original error: ${errorText}`;
    }
    
    throw new Error(errorMessage);
  }

  const data = await response.json();

  // Store token and key_id pair
  const expiresIn = data.expires_in || 2592000; // Default: 30 days in seconds
  tokenStore = {
    accessToken: data.access_token,
    keyId: data.key_id,
    expiresAt: Date.now() + expiresIn * 1000,
  };

  console.log(`✅ Channel access token v2.1 issued successfully. Key ID: ${data.key_id}`);

  return {
    access_token: data.access_token,
    key_id: data.key_id,
    expires_in: expiresIn,
  };
}

/**
 * Get current channel access token (issue new one if expired or missing)
 * @returns {Promise<string>} Channel access token
 */
export async function getChannelAccessToken() {
  // Check if token exists and is not expired (with 5 minute buffer)
  const bufferTime = 5 * 60 * 1000; // 5 minutes
  if (
    tokenStore.accessToken &&
    tokenStore.expiresAt &&
    Date.now() < tokenStore.expiresAt - bufferTime
  ) {
    return tokenStore.accessToken;
  }

  // Issue new token
  const result = await issueChannelAccessToken();
  return result.access_token;
}

/**
 * Get stored token information
 * @returns {{accessToken: string|null, keyId: string|null, expiresAt: number|null}}
 */
export function getTokenInfo() {
  return {
    accessToken: tokenStore.accessToken ? '***' : null, // Mask token for security
    keyId: tokenStore.keyId,
    expiresAt: tokenStore.expiresAt,
    isExpired: tokenStore.expiresAt ? Date.now() >= tokenStore.expiresAt : true,
  };
}

/**
 * Revoke channel access token
 * @param {string} accessToken - The access token to revoke
 * @param {string} keyId - The key ID associated with the token
 * @returns {Promise<void>}
 */
export async function revokeChannelAccessToken(accessToken, keyId) {
  const response = await fetch('https://api.line.me/oauth2/v2.1/revoke', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      access_token: accessToken,
      client_id: process.env.LINE_CHANNEL_ID,
      client_secret: process.env.LINE_CHANNEL_SECRET,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to revoke channel access token: ${response.status} ${errorText}`);
  }

  // Clear stored token
  tokenStore = {
    accessToken: null,
    keyId: null,
    expiresAt: null,
  };

  console.log(`✅ Channel access token revoked successfully. Key ID: ${keyId}`);
}

