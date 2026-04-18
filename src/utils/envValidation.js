/**
 * Environment Variable Validation
 * Validates all required environment variables on startup
 * @module utils/envValidation
 */

/**
 * Validate all required environment variables
 * @throws {Error} If required environment variables are missing or invalid
 */
export async function validateEnvironmentVariables() {
  const errors = [];
  const warnings = [];
  
  // Required environment variables
  const required = {
    LINE_CHANNEL_SECRET: process.env.LINE_CHANNEL_SECRET,
  };
  
  // Validate LINE_CHANNEL_SECRET format
  if (process.env.LINE_CHANNEL_SECRET) {
    const secret = process.env.LINE_CHANNEL_SECRET.trim();
    if (secret.length === 0) {
      errors.push('LINE_CHANNEL_SECRET is set but empty (only whitespace)');
    } else if (secret.length < 20) {
      warnings.push(`LINE_CHANNEL_SECRET seems too short (${secret.length} chars, typically 32+). This may cause webhook verification failures.`);
    }
    // Check for common issues
    if (secret.includes('\n') || secret.includes('\r')) {
      errors.push('LINE_CHANNEL_SECRET contains newline characters. Remove any line breaks.');
    }
  }
  
  // Optional but recommended environment variables
  const recommended = {
    FHIR_SERVER_URL: process.env.FHIR_SERVER_URL,
    FHIR_CLIENT_ID: process.env.FHIR_CLIENT_ID,
    LIFF_ID: process.env.LIFF_ID,
    APP_URL: process.env.APP_URL,
  };
  
  // Check required variables
  for (const [key, value] of Object.entries(required)) {
    if (!value || value.trim() === '') {
      errors.push(`Missing required environment variable: ${key}`);
    }
  }
  
  // Check recommended variables (warn if missing)
  for (const [key, value] of Object.entries(recommended)) {
    if (!value || value.trim() === '') {
      warnings.push(`Missing recommended environment variable: ${key}`);
    }
  }
  
  // Validate FHIR_SERVER_URL format if provided
  if (process.env.FHIR_SERVER_URL) {
    try {
      const url = new URL(process.env.FHIR_SERVER_URL);
      if (!['http:', 'https:'].includes(url.protocol)) {
        errors.push('FHIR_SERVER_URL must use http or https protocol');
      }
    } catch (e) {
      errors.push(`Invalid FHIR_SERVER_URL format: ${e.message}`);
    }
  }
  
  // Validate APP_URL format if provided
  if (process.env.APP_URL) {
    try {
      const url = new URL(process.env.APP_URL);
      if (!['http:', 'https:'].includes(url.protocol)) {
        errors.push('APP_URL must use http or https protocol');
      }
      
      // Check if ngrok is running and APP_URL matches
      try {
        const http = await import('http');
        const ngrokResponse = await new Promise((resolve, reject) => {
          const req = http.get('http://localhost:4040/api/tunnels', (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
              try {
                const tunnels = JSON.parse(data);
                const publicUrl = tunnels.tunnels?.[0]?.public_url;
                if (publicUrl && publicUrl !== process.env.APP_URL) {
                  warnings.push(`APP_URL (${process.env.APP_URL}) does not match current ngrok URL (${publicUrl}). Update APP_URL or restart ngrok.`);
                }
              } catch (e) {
                // ngrok not running or different format, ignore
              }
              resolve();
            });
          });
          req.on('error', () => resolve()); // ngrok not running, ignore
          req.setTimeout(1000, () => {
            req.destroy();
            resolve(); // timeout, ignore
          });
        });
      } catch (e) {
        // ngrok check failed, not critical
      }
    } catch (e) {
      errors.push(`Invalid APP_URL format: ${e.message}`);
    }
  }
  
  // Test middleware initialization if channel secret is present
  if (process.env.LINE_CHANNEL_SECRET && process.env.LINE_CHANNEL_SECRET.trim().length > 0) {
    try {
      const { middleware } = await import('@line/bot-sdk');
      const testConfig = {
        channelSecret: process.env.LINE_CHANNEL_SECRET.trim(),
        channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN || '',
      };
      middleware(testConfig);
    } catch (e) {
      errors.push(`LINE middleware initialization test failed: ${e.message}`);
    }
  }
  
  // Validate ADMIN_USER_IDS format if provided
  if (process.env.ADMIN_USER_IDS) {
    const adminIds = process.env.ADMIN_USER_IDS.split(',').map(id => id.trim()).filter(id => id);
    if (adminIds.length === 0) {
      warnings.push('ADMIN_USER_IDS is set but contains no valid user IDs');
    }
  }
  
  // Log warnings
  if (warnings.length > 0) {
    console.warn('⚠️  Environment variable warnings:');
    warnings.forEach(warning => console.warn(`   - ${warning}`));
  }
  
  // Throw errors if any
  if (errors.length > 0) {
    console.error('❌ Environment variable validation failed:');
    errors.forEach(error => console.error(`   - ${error}`));
    throw new Error(`Environment validation failed: ${errors.join('; ')}`);
  }
  
  console.log('✅ Environment variables validated successfully');
}

