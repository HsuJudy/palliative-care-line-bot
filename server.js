import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import webhookRouter from './src/routes/webhook.js';
import tokenRouter from './src/routes/token.js';
import ethnicRouter from './src/routes/ethnic.js';
import legacyRouter from './src/routes/legacy.js';
import legalRouter from './src/routes/legal.js';
import clinicalRouter from './src/routes/clinical.js';
import encryptionRouter from './src/routes/encryption.js';
import mediationRouter from './src/routes/mediation.js';
import weeklyReportRouter from './src/routes/weeklyReport.js';
import sessionRouter from './src/routes/session.js';
import memoirRouter from './src/routes/memoir.js';
import culturalRouter from './src/routes/cultural.js';
import speechRouter from './src/routes/speech.js';
import securityRouter from './src/routes/security.js';
import blockchainRouter from './src/routes/blockchain.js';
import gatekeeperRouter from './src/routes/gatekeeper.js';
import logsRouter from './src/routes/logs.js';
import metricsRouter from './src/routes/metrics.js';
import { errorHandler } from './src/middleware/errorHandler.js';
import { requestIdMiddleware } from './src/middleware/requestId.js';
import { ngrokSkipWarningMiddleware } from './src/middleware/ngrokSkipWarning.js';
import { startCronJob } from './src/services/cronService.js';
import { validateEnvironmentVariables } from './src/utils/envValidation.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Security middleware - must be first
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://liff.line.me", "https://static.line-scdn.net", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://api.line.me", "https://liff.line.me", "https://liffsdk.line-scdn.net"],
      frameSrc: ["'self'", "https://liff.line.me"],
    },
  },
  hsts: isProduction ? {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  } : false,
}));

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    // List of allowed origins
    const allowedOrigins = [
      'https://liff.line.me',
      process.env.APP_URL,
    ].filter(Boolean);
    
    // In development, allow localhost
    if (!isProduction) {
      allowedOrigins.push('http://localhost:3000', 'http://127.0.0.1:3000');
    }
    
    if (allowedOrigins.some(allowed => origin.startsWith(allowed))) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Enforce HTTPS in production
if (isProduction) {
  app.use((req, res, next) => {
    if (req.header('x-forwarded-proto') !== 'https') {
      res.redirect(`https://${req.header('host')}${req.url}`);
    } else {
      next();
    }
  });
}

// Request ID middleware (must be before routes for tracing)
app.use(requestIdMiddleware);

// ngrok skip warning middleware (for free tier limitations)
// Note: This may not fully resolve the warning for LINE LIFF apps
app.use(ngrokSkipWarningMiddleware);

// Health check endpoint (before body parsers)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// LINE Webhook route - MUST use raw body parser to preserve body for signature validation
// The LINE SDK middleware needs access to the raw body (req.rawBody or req.body as Buffer)
app.use('/webhook', express.raw({ type: 'application/json', limit: '10mb' }), webhookRouter);

// Body parsing middleware (for other routes)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Token management route
app.use('/token', tokenRouter);

// Ethnic customs route
app.use('/api/ethnic', ethnicRouter);

// Legacy trigger routes
app.use('/api/legacy', legacyRouter);

// Legal document query route
app.use('/api/legal', legalRouter);

// Clinical condition API route
app.use('/api/clinical', clinicalRouter);

// Encryption API route
app.use('/api/encryption', encryptionRouter);

// Weekly report API route
app.use('/api/weekly-report', weeklyReportRouter);

// Mediation API route
app.use('/api/mediation', mediationRouter);

// User session API route
app.use('/api/session', sessionRouter);
app.use('/api/memoir', memoirRouter);

// Logs API route (Phase 2.4: FHIR authorization error logging)
app.use('/api/logs', logsRouter);

// Cultural consultation API route
app.use('/api/cultural', culturalRouter);

// Speech recognition API route
app.use('/api/speech', speechRouter);

// Security API route (TOTP 2FA)
app.use('/api/security', securityRouter);

// Blockchain API route
app.use('/api/blockchain', blockchainRouter);

// Gatekeeper API route
app.use('/api/gatekeeper', gatekeeperRouter);

// Metrics API route (Phase 4.2: Monitoring and Optimization)
app.use('/api/metrics', metricsRouter);

// Serve LIFF HTML with injected FHIR configuration
app.get('/liff', (req, res) => {
  try {
    const htmlPath = join(__dirname, 'liff', 'index.html');
    let html = readFileSync(htmlPath, 'utf8');
    
    // Inject FHIR configuration into HTML
    const fhirConfig = `
    <script>
      // FHIR Configuration injected from server
      window.FHIR_SERVER_URL = ${JSON.stringify(process.env.FHIR_SERVER_URL || '')};
      window.FHIR_CLIENT_ID = ${JSON.stringify(process.env.FHIR_CLIENT_ID || '')};
      window.FHIR_REDIRECT_URI = ${JSON.stringify(process.env.FHIR_REDIRECT_URI || '')};
      window.FHIR_SCOPE = ${JSON.stringify(process.env.FHIR_SCOPE || '')};
      window.LIFF_ID = ${JSON.stringify(process.env.LIFF_ID || '')};
    </script>
    `;
    
    // Insert config script before the closing </head> tag
    html = html.replace('</head>', fhirConfig + '</head>');
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    console.error('Error serving LIFF HTML:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Serve speech recording LIFF page
app.get('/liff/speech', (req, res) => {
  try {
    const htmlPath = join(__dirname, 'liff', 'speech-recording.html');
    let html = readFileSync(htmlPath, 'utf8');
    
    // Inject LIFF configuration into HTML
    const liffId = process.env.LIFF_ID_SPEECH || process.env.LIFF_ID || '';
    const liffConfig = `
    <script>
      // LIFF Configuration injected from server
      window.LIFF_ID = ${JSON.stringify(liffId)};
      window.APP_URL = ${JSON.stringify(process.env.APP_URL || 'http://localhost:3000')};
    </script>
    `;
    
    // Insert config script before the closing </head> tag
    html = html.replace('</head>', liffConfig + '</head>');
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    console.error('Error serving speech recording LIFF HTML:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Serve cultural profile LIFF page
app.get('/liff/cultural-profile', (req, res) => {
  try {
    const htmlPath = join(__dirname, 'liff', 'cultural-profile.html');
    let html = readFileSync(htmlPath, 'utf8');
    
    // Inject LIFF configuration into HTML
    const liffId = process.env.LIFF_ID || '';
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const liffConfig = `
    <script>
      // LIFF Configuration injected from server
      window.LIFF_ID = ${JSON.stringify(liffId)};
      window.APP_URL = ${JSON.stringify(appUrl)};
    </script>
    `;
    
    // Insert config script before the closing </head> tag
    html = html.replace('</head>', liffConfig + '</head>');
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    console.error('Error serving cultural profile LIFF HTML:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Serve legacy recording LIFF page (can be accessed via separate LIFF ID)
app.get('/liff/legacy-recording', (req, res) => {
  try {
    const htmlPath = join(__dirname, 'liff', 'legacy-recording.html');
    let html = readFileSync(htmlPath, 'utf8');
    
    // Inject LIFF configuration into HTML
    // Use legacy recording LIFF ID if available, otherwise fallback to main LIFF ID
    const liffId = process.env.LIFF_ID_LEGACY_RECORDING || process.env.LIFF_ID || '';
    const liffConfig = `
    <script>
      // LIFF Configuration injected from server
      window.LIFF_ID = ${JSON.stringify(liffId)};
    </script>
    `;
    
    // Insert config script before the closing </head> tag
    html = html.replace('</head>', liffConfig + '</head>');
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    console.error('Error serving legacy recording LIFF HTML:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Serve TOTP setup LIFF page
app.get('/liff/totp-setup', (req, res) => {
  try {
    const htmlPath = join(__dirname, 'liff', 'totp-setup.html');
    let html = readFileSync(htmlPath, 'utf8');
    
    // Inject LIFF configuration into HTML
    const liffId = process.env.LIFF_ID || '';
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const liffConfig = `
    <script>
      // LIFF Configuration injected from server
      window.LIFF_ID = ${JSON.stringify(liffId)};
      window.APP_URL = ${JSON.stringify(appUrl)};
    </script>
    `;
    
    // Insert config script before the closing </head> tag
    html = html.replace('</head>', liffConfig + '</head>');
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    console.error('Error serving TOTP setup LIFF HTML:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Serve voice input LIFF page
app.get('/liff/voice-input', (req, res) => {
  try {
    const htmlPath = join(__dirname, 'liff', 'voice-input.html');
    let html = readFileSync(htmlPath, 'utf8');
    
    // Inject LIFF configuration into HTML
    const liffId = process.env.LIFF_ID_VOICE_INPUT || process.env.LIFF_ID_SPEECH || process.env.LIFF_ID || '';
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const liffConfig = `
    <script>
      // LIFF Configuration injected from server
      window.LIFF_ID = ${JSON.stringify(liffId)};
      window.APP_URL = ${JSON.stringify(appUrl)};
    </script>
    `;
    
    // Insert config script before the closing </head> tag
    html = html.replace('</head>', liffConfig + '</head>');
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    console.error('Error serving voice input LIFF HTML:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Serve FHIR authorization LIFF page (with and without .html extension)
app.get('/liff/fhir-auth.html', (req, res) => {
  try {
    const htmlPath = join(__dirname, 'liff', 'fhir-auth.html');
    let html = readFileSync(htmlPath, 'utf8');
    
    // Inject FHIR and LIFF configuration into HTML
    const fhirConfig = `
    <script>
      // FHIR Configuration injected from server
      window.FHIR_SERVER_URL = ${JSON.stringify(process.env.FHIR_SERVER_URL || '')};
      window.FHIR_CLIENT_ID = ${JSON.stringify(process.env.FHIR_CLIENT_ID || '')};
      window.FHIR_REDIRECT_URI = ${JSON.stringify(process.env.FHIR_REDIRECT_URI || '')};
      window.FHIR_SCOPE = ${JSON.stringify(process.env.FHIR_SCOPE || '')};
      window.LIFF_ID = ${JSON.stringify(process.env.LIFF_ID || '')};
    </script>
    `;
    
    // Insert config script before the closing </head> tag
    html = html.replace('</head>', fhirConfig + '</head>');
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    console.error('Error serving FHIR auth LIFF HTML:', error);
    res.status(500).send('Internal Server Error');
  }
});

app.get('/liff/fhir-auth', (req, res) => {
  // Redirect to .html version or serve same content
  try {
    const htmlPath = join(__dirname, 'liff', 'fhir-auth.html');
    let html = readFileSync(htmlPath, 'utf8');
    
    // Inject FHIR and LIFF configuration into HTML
    const fhirConfig = `
    <script>
      // FHIR Configuration injected from server
      window.FHIR_SERVER_URL = ${JSON.stringify(process.env.FHIR_SERVER_URL || '')};
      window.FHIR_CLIENT_ID = ${JSON.stringify(process.env.FHIR_CLIENT_ID || '')};
      window.FHIR_REDIRECT_URI = ${JSON.stringify(process.env.FHIR_REDIRECT_URI || '')};
      window.FHIR_SCOPE = ${JSON.stringify(process.env.FHIR_SCOPE || '')};
      window.LIFF_ID = ${JSON.stringify(process.env.LIFF_ID || '')};
    </script>
    `;
    
    // Insert config script before the closing </head> tag
    html = html.replace('</head>', fhirConfig + '</head>');
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    console.error('Error serving FHIR auth LIFF HTML:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Serve LIFF static assets (JS, CSS, etc.)
app.use('/liff', express.static(join(__dirname, 'liff')));

// Error handling middleware (must be last)
app.use(errorHandler);

/**
 * Check webhook readiness after server starts
 * Verifies that webhook endpoint is accessible and middleware is initialized
 */
async function checkWebhookReadiness() {
  try {
    const http = await import('http');
    
    return new Promise((resolve) => {
      const req = http.get(`http://localhost:${PORT}/webhook/health`, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const health = JSON.parse(data);
            if (health.status === 'ready') {
              console.log('✅ Webhook is ready and healthy');
              resolve(true);
            } else {
              console.warn('⚠️  Webhook health check warnings:');
              if (health.issues && health.issues.length > 0) {
                health.issues.forEach(issue => console.warn(`   - ${issue}`));
              }
              resolve(false);
            }
          } catch (e) {
            console.warn('⚠️  Could not parse webhook health check response');
            resolve(false);
          }
        });
      });
      
      req.on('error', () => {
        console.warn('⚠️  Could not reach webhook health endpoint (server may still be starting)');
        resolve(false);
      });
      
      req.setTimeout(2000, () => {
        req.destroy();
        console.warn('⚠️  Webhook health check timed out');
        resolve(false);
      });
    });
  } catch (error) {
    console.warn('⚠️  Webhook health check failed:', error.message);
    return false;
  }
}

// Validate environment variables and start server
(async () => {
  try {
    await validateEnvironmentVariables();
    
    // Start server
    app.listen(PORT, async () => {
      console.log(`🚀 Server is running on port ${PORT}`);
      console.log(`📱 LINE Webhook: http://localhost:${PORT}/webhook`);
      console.log(`🌐 LIFF App: http://localhost:${PORT}/liff`);
      
      // Check webhook readiness after a short delay
      setTimeout(async () => {
        await checkWebhookReadiness();
      }, 1000);
      
      // Start cron job for processing triggers
      startCronJob();
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
})();

export default app;

