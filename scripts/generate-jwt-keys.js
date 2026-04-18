#!/usr/bin/env node

/**
 * Generate RSA key pair for LINE JWT Channel Access Token v2.1
 * 
 * This script generates a 2048-bit RSA key pair in JWK format
 * according to LINE documentation requirements:
 * - kty: RSA
 * - alg: RS256
 * - use: sig
 * - size: 2048 bits
 * 
 * Usage: node scripts/generate-jwt-keys.js [output-dir]
 * Default output directory: ./keys
 */

import crypto from 'crypto';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Get output directory from command line or use default
const outputDir = process.argv[2] || join(process.cwd(), 'keys');

// Ensure output directory exists
try {
  mkdirSync(outputDir, { recursive: true });
  console.log(`✅ Output directory: ${outputDir}`);
} catch (error) {
  if (error.code !== 'EEXIST') {
    console.error(`❌ Failed to create output directory: ${error.message}`);
    process.exit(1);
  }
}

console.log('\n🔐 Generating RSA 2048-bit key pair for LINE JWT...\n');

try {
  // Generate RSA key pair
  // According to LINE docs: RSA 2048-bit, RS256 algorithm
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem',
    },
    privateKeyEncoding: {
      type: 'pkcs1',
      format: 'pem',
    },
  });

  // Convert to JWK format (as shown in LINE documentation)
  const privateKeyJWK = crypto.createPrivateKey(privateKey).export({
    format: 'jwk',
  });

  const publicKeyJWK = crypto.createPublicKey(publicKey).export({
    format: 'jwk',
  });

  // Add required properties per LINE documentation
  // LINE requires: kty, alg, use (or key_ops), e, n
  const privateKeyJWKFormatted = {
    kty: 'RSA',
    alg: 'RS256',
    use: 'sig',
    ...privateKeyJWK,
  };

  const publicKeyJWKFormatted = {
    kty: 'RSA',
    alg: 'RS256',
    use: 'sig',
    ...publicKeyJWK,
  };

  // Remove 'kid' from public key (LINE docs say public key should NOT have kid)
  // The kid is assigned by LINE when you register the public key
  delete publicKeyJWKFormatted.kid;

  // File paths
  const privateKeyPath = join(outputDir, 'private-key.json');
  const publicKeyPath = join(outputDir, 'public-key.json');
  const privateKeyPEMPath = join(outputDir, 'private-key.pem');

  // Save private key in JWK format (recommended by LINE)
  writeFileSync(
    privateKeyPath,
    JSON.stringify(privateKeyJWKFormatted, null, 2),
    'utf8'
  );
  console.log(`✅ Private key (JWK) saved to: ${privateKeyPath}`);

  // Save public key in JWK format (for registration in LINE Console)
  writeFileSync(
    publicKeyPath,
    JSON.stringify(publicKeyJWKFormatted, null, 2),
    'utf8'
  );
  console.log(`✅ Public key (JWK) saved to: ${publicKeyPath}`);

  // Also save private key in PEM format (for backward compatibility)
  writeFileSync(privateKeyPEMPath, privateKey, 'utf8');
  console.log(`✅ Private key (PEM) saved to: ${privateKeyPEMPath}`);

  console.log('\n📋 Next Steps:');
  console.log('1. Register the public key in LINE Developers Console:');
  console.log(`   - Open: ${publicKeyPath}`);
  console.log('   - Copy the entire JSON content');
  console.log('   - Go to: https://developers.line.biz/console/');
  console.log('   - Channel Settings → Basic settings → Assertion signing key');
  console.log('   - Click "Register a public key" and paste the JSON');
  console.log('   - Copy the Key ID (kid) that LINE returns');
  console.log('\n2. Add to your .env file:');
  console.log(`   LINE_PRIVATE_KEY_PATH=${privateKeyPath.replace(process.cwd() + '/', '')}`);
  console.log('   LINE_KEY_ID=<paste_the_kid_from_line_here>');
  console.log('\n✨ Key generation complete!');

} catch (error) {
  console.error(`\n❌ Error generating keys: ${error.message}`);
  console.error(error.stack);
  process.exit(1);
}

