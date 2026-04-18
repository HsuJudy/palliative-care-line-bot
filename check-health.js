import dotenv from 'dotenv';
import { existsSync, mkdirSync, writeFileSync, unlinkSync, accessSync, constants } from 'fs';
import { createServer } from 'net';
import { getDatabase } from './src/database/db.js';

dotenv.config();

async function runHealthCheck() {
  console.log('🔍 Health Check...\n');

  const checks = {
    env: { pass: 0, fail: 0, warn: 0 },
    database: { pass: 0, fail: 0 },
    storage: { pass: 0, fail: 0 },
    network: { pass: 0, fail: 0 },
    server: { pass: 0, fail: 0 }
  };

// Check env vars
console.log('Environment Variables:');
const envChecks = [
  { key: 'LINE_CHANNEL_SECRET', required: true, desc: 'Required for LINE webhook verification' },
  { key: 'LINE_CHANNEL_ID', required: false, desc: 'Required for JWT token generation' },
  { key: 'LINE_CHANNEL_ACCESS_TOKEN', required: false, desc: 'Fallback for token service' },
  { key: 'LINE_PRIVATE_KEY_PATH', required: false, desc: 'Required for Channel Access Token v2.1' },
  { key: 'FHIR_SERVER_URL', required: false, desc: 'Required for FHIR features' },
  { key: 'FHIR_CLIENT_ID', required: false, desc: 'Required for FHIR authentication' },
  { key: 'LIFF_ID', required: false, desc: 'Required for LIFF pages to work' },
  { key: 'APP_URL', required: false, desc: 'Required for proper CORS and redirects' }
];

envChecks.forEach(({ key, required, desc }) => {
  const value = process.env[key];
  if (required) {
    if (value && value.trim() !== '') {
      console.log(`  ${key}: ✅ SET`);
      checks.env.pass++;
    } else {
      console.log(`  ${key}: ❌ MISSING (REQUIRED)`);
      console.log(`    → ${desc}`);
      checks.env.fail++;
    }
  } else {
    if (value && value.trim() !== '') {
      console.log(`  ${key}: ✅ SET`);
      checks.env.pass++;
    } else {
      console.log(`  ${key}: ⚠️  NOT SET`);
      console.log(`    → ${desc}`);
      checks.env.warn++;
    }
  }
});

// Check database
console.log('\nDatabase:');
try {
  const db = getDatabase();
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('  Status: ✅ Connected');
  console.log('  Tables:', tables.length);
  
  // Test write operation
  try {
    const testResult = db.prepare("SELECT 1 as test").get();
    if (testResult && testResult.test === 1) {
      console.log('  Read/Write: ✅ OK');
      checks.database.pass++;
    }
  } catch (e) {
    console.log('  Read/Write: ❌ Failed:', e.message);
    checks.database.fail++;
  }
  
  // Check for essential tables
  const essentialTables = ['user_sessions', 'legacy_triggers', 'transcription_analysis'];
  const existingTables = tables.map(t => t.name);
  const missingTables = essentialTables.filter(t => !existingTables.includes(t));
  
  if (missingTables.length > 0) {
    console.log('  ⚠️  Missing essential tables:', missingTables.join(', '));
  } else {
    console.log('  Essential tables: ✅ Present');
  }
} catch (error) {
  console.log('  Status: ❌ Error:', error.message);
  checks.database.fail++;
  console.log('  → Check database file permissions and that database directory exists');
}

// Check storage directories and permissions
console.log('\nStorage:');
const storageDirs = [
  { path: 'storage/temp', name: 'temp/' },
  { path: 'storage/encrypted', name: 'encrypted/' }
];

for (const { path, name } of storageDirs) {
  const exists = existsSync(path);
  
  if (!exists) {
    try {
      mkdirSync(path, { recursive: true });
      console.log(`  ${name}: ✅ Created`);
      checks.storage.pass++;
    } catch (e) {
      console.log(`  ${name}: ❌ Cannot create:`, e.message);
      checks.storage.fail++;
      continue;
    }
  } else {
    console.log(`  ${name}: ✅ Exists`);
    checks.storage.pass++;
  }
  
  // Test write permissions
  try {
    const testFile = `${path}/.health-check-test`;
    writeFileSync(testFile, 'test');
    unlinkSync(testFile);
    console.log(`  ${name} write permissions: ✅ OK`);
  } catch (e) {
    console.log(`  ${name} write permissions: ❌ Failed:`, e.message);
    checks.storage.fail++;
    console.log(`    → Check file system permissions for ${path}`);
  }
}

// Check port availability
const PORT = parseInt(process.env.PORT || 3000, 10);
console.log('\nServer:');
console.log('  Port:', PORT);

const checkPort = (port) => {
  return new Promise((resolve) => {
    const server = createServer();
    server.listen(port, () => {
      server.once('close', () => resolve(true));
      server.close();
    });
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve(false);
      } else {
        resolve(null); // Unknown error
      }
    });
  });
};

try {
  const portAvailable = await checkPort(PORT);
  if (portAvailable === true) {
    console.log('  Port availability: ✅ Available');
    checks.server.pass++;
  } else if (portAvailable === false) {
    console.log('  Port availability: ❌ Port is in use');
    console.log(`    → Stop the process using port ${PORT} or set PORT environment variable to a different port`);
    console.log(`    → Check with: lsof -i :${PORT}`);
    checks.server.fail++;
  } else {
    console.log('  Port availability: ⚠️  Could not determine (check manually)');
  }
} catch (error) {
  console.log('  Port availability: ⚠️  Check failed:', error.message);
}

// Check FHIR server connectivity (if configured)
if (process.env.FHIR_SERVER_URL) {
  console.log('\nFHIR Server:');
  try {
    const url = new URL(process.env.FHIR_SERVER_URL);
    console.log('  URL:', process.env.FHIR_SERVER_URL);
    
    // Try to fetch metadata endpoint (lightweight check)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    try {
      const response = await fetch(`${url.origin}${url.pathname}/metadata`, {
        method: 'HEAD',
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      if (response.ok || response.status === 405) { // 405 Method Not Allowed is OK for HEAD
        console.log('  Connectivity: ✅ Reachable');
        checks.network.pass++;
      } else {
        console.log(`  Connectivity: ⚠️  Server responded with status ${response.status}`);
        checks.network.fail++;
      }
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        console.log('  Connectivity: ❌ Timeout (server did not respond within 5 seconds)');
        console.log('    → Check network connectivity and firewall settings');
      } else {
        console.log('  Connectivity: ❌ Failed:', fetchError.message);
        console.log('    → Check FHIR_SERVER_URL is correct and server is accessible');
      }
      checks.network.fail++;
    }
  } catch (urlError) {
    console.log('  URL Format: ❌ Invalid:', urlError.message);
    checks.network.fail++;
  }
}

// Check LINE_PRIVATE_KEY_PATH file exists (if configured)
if (process.env.LINE_PRIVATE_KEY_PATH) {
  console.log('\nLINE Private Key:');
  const keyPath = process.env.LINE_PRIVATE_KEY_PATH;
  if (existsSync(keyPath)) {
    try {
      accessSync(keyPath, constants.R_OK);
      console.log('  File: ✅ Exists and readable');
      checks.env.pass++;
    } catch (e) {
      console.log('  File: ❌ Exists but not readable:', e.message);
      checks.env.fail++;
      console.log('    → Check file permissions: chmod 600', keyPath);
    }
  } else {
    console.log('  File: ❌ Not found at:', keyPath);
    checks.env.fail++;
    console.log('    → Ensure the private key file exists at the specified path');
  }
}

console.log('\n✅ Health check complete');
console.log('\n📋 Summary:');

// Calculate overall status
const totalFailures = 
  checks.env.fail + 
  checks.database.fail + 
  checks.storage.fail + 
  checks.network.fail + 
  checks.server.fail;

const totalWarnings = checks.env.warn;

// Environment variables summary
const hasRequired = !!process.env.LINE_CHANNEL_SECRET;
if (hasRequired) {
  console.log('  ✅ Required environment variables: OK');
} else {
  console.log('  ❌ Required environment variables: MISSING');
  console.log('     → App will NOT start without LINE_CHANNEL_SECRET');
}

const hasRecommended = !!(process.env.FHIR_SERVER_URL && process.env.LIFF_ID && process.env.APP_URL);
if (hasRecommended) {
  console.log('  ✅ Recommended environment variables: OK');
} else {
  console.log('  ⚠️  Recommended environment variables: Some missing');
  console.log('     → App will start but some features may not work');
  console.log('     → Consider setting: FHIR_SERVER_URL, LIFF_ID, APP_URL');
}

// Overall status
console.log('\n🔍 Check Results:');
console.log(`  Passed: ${checks.env.pass + checks.database.pass + checks.storage.pass + checks.network.pass + checks.server.pass}`);
console.log(`  Failed: ${totalFailures}`);
console.log(`  Warnings: ${totalWarnings}`);

  if (totalFailures === 0 && hasRequired) {
    console.log('\n✅ All critical checks passed! App should start successfully.');
  } else if (totalFailures > 0) {
    console.log('\n❌ Some checks failed. Please address the issues above before starting the app.');
    process.exit(1);
  } else if (!hasRequired) {
    console.log('\n❌ Missing required environment variables. App will not start.');
    process.exit(1);
  }
}

// Run the health check
runHealthCheck().catch((error) => {
  console.error('Fatal error during health check:', error);
  process.exit(1);
});

