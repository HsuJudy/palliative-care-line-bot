# JWT Channel Access Token v2.1 Setup Guide

This guide explains how to properly configure JWT-based channel access tokens for LINE Messaging API, based on the [official LINE documentation](https://developers.line.biz/en/docs/messaging-api/generate-json-web-token/).

## Overview

The JWT token service has been updated to match LINE's official requirements. The system will:
1. Try to use JWT token service (if properly configured)
2. Automatically fallback to `LINE_CHANNEL_ACCESS_TOKEN` if JWT fails or is not configured

## Required Configuration

To use JWT token service, you need **three** environment variables:

1. **`LINE_CHANNEL_ID`** - Your channel ID from LINE Developers Console
2. **`LINE_PRIVATE_KEY_PATH`** - Path to your private key file (PEM or JWK format)
3. **`LINE_KEY_ID`** - The key ID (`kid`) returned by LINE after registering your public key

## Setup Steps

### Step 1: Generate RSA Key Pair

You need to generate a 2048-bit RSA key pair with RS256 algorithm. **According to LINE documentation, keys should be in JWK (JSON Web Key) format**, though PEM format is also supported.

#### Option A: Using the Provided Scripts (Easiest) ⭐ Recommended

**Node.js Script:**
```bash
npm run generate-jwt-keys
# Or specify custom output directory:
node scripts/generate-jwt-keys.js ./my-keys
```

**Python Script:**
```bash
# First install jwcrypto if needed:
pip install jwcrypto

# Then run:
python3 scripts/generate-jwt-keys.py
# Or specify custom output directory:
python3 scripts/generate-jwt-keys.py ./my-keys
```

These scripts will:
- Generate RSA 2048-bit key pair in JWK format
- Save `private-key.json` and `public-key.json` to the `keys/` directory
- Also save `private-key.pem` for backward compatibility
- Provide next steps instructions

#### Option B: Using Python (JWK format) - Manual

```python
from jwcrypto import jwk
import json

# Generate key pair
key = jwk.JWK.generate(kty='RSA', alg='RS256', use='sig', size=2048)

# Export keys
private_key = key.export_private()
public_key = key.export_public()

# Save private key
with open('private-key.json', 'w') as f:
    json.dump(json.loads(private_key), f, indent=2)

# Save public key
with open('public-key.json', 'w') as f:
    json.dump(json.loads(public_key), f, indent=2)

print("Private key saved to private-key.json")
print("Public key saved to public-key.json")
```

#### Option C: Using Node.js (JWK format) - Manual

```javascript
const jose = require('node-jose');
const fs = require('fs');

jose.JWK.createKey('RSA', 2048, { alg: 'RS256', use: 'sig' })
  .then(key => {
    // Save private key
    fs.writeFileSync('private-key.json', JSON.stringify(key.toJSON(true), null, 2));
    
    // Save public key
    fs.writeFileSync('public-key.json', JSON.stringify(key.toJSON(false), null, 2));
    
    console.log('Keys generated successfully!');
  });
```

### Step 2: Register Public Key in LINE Developers Console

1. Go to [LINE Developers Console](https://developers.line.biz/console/)
2. Select your channel
3. Go to **Channel Settings** → **Basic settings** tab
4. Find **"Assertion signing key"** section
5. Click **"Register a public key"** button
6. Paste your **public key** (in JWK format - JSON)
   - If you have PEM format, convert it to JWK first
7. Click **"Register"**
8. **Copy the Key ID (`kid`)** that LINE returns - this is your `LINE_KEY_ID`

### Step 3: Configure Environment Variables

Add to your `.env` file:

```env
# Required for JWT token service
LINE_CHANNEL_ID=your_channel_id
LINE_PRIVATE_KEY_PATH=keys/private-key.pem  # or keys/private-key.json for JWK
LINE_KEY_ID=your_key_id_from_line  # The kid returned after registering public key
```

**Important Notes:**
- `LINE_KEY_ID` must match the `kid` returned by LINE after registering your public key
- The private key must be from the same key pair as the public key you registered
- **JWK format (JSON) is recommended** per LINE documentation examples
- PEM format is also supported for backward compatibility
- When using JWK format, the file should contain the full JSON object (as shown in LINE examples)

### Step 4: Verify Configuration

The system will automatically:
- Validate that all required environment variables are set
- Check that the private key file exists and is readable
- Verify the private key format
- Include proper JWT header (`alg: RS256`, `typ: JWT`, `kid: your_key_id`)
- Use correct JWT payload (`iss`, `sub`, `aud`, `exp`, `token_exp`)

## Error Handling

### "Cannot find channel key" (404 Error)

This means LINE cannot find a matching key. Common causes:

1. **`LINE_KEY_ID` doesn't match** - Get the correct key ID from LINE Developers Console
2. **Private key doesn't match public key** - Ensure you're using the private key from the same key pair
3. **Public key not registered** - Register your public key in LINE Developers Console first

### "JWT token service not configured"

This means required environment variables are missing. Check:
- `LINE_CHANNEL_ID` is set
- `LINE_PRIVATE_KEY_PATH` is set and points to a valid file
- `LINE_KEY_ID` is set (this is now **required** for JWT)

### Fallback Behavior

If JWT token service fails or is not configured:
- System automatically uses `LINE_CHANNEL_ACCESS_TOKEN` from environment variables
- Only logs a warning once (not on every request)
- All functionality continues to work normally

## JWT Token Structure

According to LINE documentation, the JWT must have:

### Header
```json
{
  "alg": "RS256",
  "typ": "JWT",
  "kid": "your_key_id_from_line"
}
```

### Payload
```json
{
  "iss": "your_channel_id",
  "sub": "your_channel_id",  // Must be same as iss
  "aud": "https://api.line.me/",
  "exp": 1234567890,  // JWT expiration (max 30 minutes)
  "token_exp": 2592000  // Channel access token expiration (max 30 days)
}
```

## Testing

After configuration, test the JWT token service:

1. Restart your server
2. Check logs for:
   - `✅ Channel access token v2.1 issued successfully. Key ID: ...` (success)
   - Or fallback message if JWT is not configured
3. Send a test message to your LINE bot
4. Verify it responds correctly

## Troubleshooting

### Private Key Format Issues

If you get "Private key format appears invalid":
- PEM format should start with `-----BEGIN PRIVATE KEY-----` or `-----BEGIN RSA PRIVATE KEY-----`
- JWK format should be valid JSON starting with `{`

### Key ID Mismatch

If you get 404 "Cannot find channel key":
1. Go to LINE Developers Console → Channel Settings → Basic settings
2. Check the Key ID shown next to your registered public key
3. Ensure `LINE_KEY_ID` in `.env` matches exactly

### Key Pair Mismatch

If JWT generation succeeds but token issuance fails:
- Ensure the private key matches the public key registered in LINE
- Re-generate key pair and re-register if needed

## References

- [LINE Official Documentation](https://developers.line.biz/en/docs/messaging-api/generate-json-web-token/)
- [JWT Libraries](https://www.jwt.io/libraries)
- [RFC 7523 - Using JWTs as Authorization Grants](https://datatracker.ietf.org/doc/html/rfc7523)

