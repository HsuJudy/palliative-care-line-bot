/**
 * FHIR Authorization Handler for LIFF App
 * Phase 2.2 & 2.4: 3-step authorization flow with enhanced error handling
 */

// Configuration from environment (should be set via server-side rendering or API)
const CONFIG = {
  fhirServerUrl: window.FHIR_SERVER_URL || process.env.FHIR_SERVER_URL || null,
  clientId: window.FHIR_CLIENT_ID || process.env.FHIR_CLIENT_ID || null,
  redirectUri:
    (typeof window.FHIR_REDIRECT_URI === 'string' && window.FHIR_REDIRECT_URI.trim())
      ? window.FHIR_REDIRECT_URI.trim()
      : window.location.origin + window.location.pathname,
  scope:
    (typeof window.FHIR_SCOPE === 'string' && window.FHIR_SCOPE.trim())
      ? window.FHIR_SCOPE.trim()
      : 'launch openid fhirUser patient/*.read',
};

let liffId = null;
let fhirClient = null;
let currentStep = 1;

/**
 * Error Types for Phase 2.4
 */
const ERROR_TYPES = {
  NETWORK_ERROR: 'network_error',
  AUTHORIZATION_EXPIRED: 'authorization_expired',
  SERVER_ERROR: 'server_error',
  USER_CANCELLED: 'user_cancelled',
  CONFIGURATION_ERROR: 'configuration_error',
  UNKNOWN_ERROR: 'unknown_error',
};

/**
 * Error Messages (User-friendly, non-technical)
 */
const ERROR_MESSAGES = {
  [ERROR_TYPES.NETWORK_ERROR]: {
    title: '網路連線問題',
    message: '無法連接到醫療資訊系統，請檢查您的網路連線。',
    solution: '請確認：\n• 您的裝置已連接到網路\n• 網路連線穩定\n• 稍後再試',
  },
  [ERROR_TYPES.AUTHORIZATION_EXPIRED]: {
    title: '授權已過期',
    message: '您的授權已過期，需要重新授權。',
    solution: '請重新進行授權流程，這只需要幾秒鐘。',
  },
  [ERROR_TYPES.SERVER_ERROR]: {
    title: '醫療系統暫時無法使用',
    message: '醫療資訊系統目前無法回應，可能是系統維護中。',
    solution: '請稍後再試，或聯繫系統管理員。',
  },
  [ERROR_TYPES.USER_CANCELLED]: {
    title: '授權已取消',
    message: '您已取消授權流程。',
    solution: '您可以隨時重新開始授權，或選擇稍後再說。',
  },
  [ERROR_TYPES.CONFIGURATION_ERROR]: {
    title: '系統設定問題',
    message: '系統設定不完整，無法進行授權。',
    solution: '請聯繫系統管理員處理此問題。',
  },
  [ERROR_TYPES.UNKNOWN_ERROR]: {
    title: '發生錯誤',
    message: '授權過程中發生未預期的錯誤。',
    solution: '請稍後再試，或聯繫系統管理員。',
  },
};

/**
 * Initialize LIFF and start authorization flow
 */
async function initialize() {
  try {
    // Initialize LIFF
    await initializeLIFF();
    
    // Check if FHIR is configured
    if (!isFhirConfigured()) {
      showError(ERROR_TYPES.CONFIGURATION_ERROR, 'FHIR 伺服器未配置');
      return;
    }
    
    // Start at step 1
    showStep(1);
    
  } catch (error) {
    console.error('Initialization error:', error);
    showError(ERROR_TYPES.UNKNOWN_ERROR, error.message);
  }
}

/**
 * Initialize LINE LIFF SDK
 */
async function initializeLIFF() {
  if (!window.liff) {
    throw new Error('LIFF SDK 未載入');
  }
  
  // Get LIFF ID from URL parameter or environment
  const urlParams = new URLSearchParams(window.location.search);
  liffId = urlParams.get('liffId') || window.LIFF_ID;
  
  if (!liffId) {
    console.warn('LIFF ID not found, running in browser mode');
    return;
  }
  
  await window.liff.init({ liffId });
  
  if (!window.liff.isLoggedIn()) {
    // Redirect to LINE login if not logged in
    window.liff.login();
    return;
  }
  
  // Get LINE user profile
  const profile = await window.liff.getProfile();
  console.log('LINE User:', profile);
}

/**
 * Check if FHIR is properly configured
 */
function isFhirConfigured() {
  return CONFIG.fhirServerUrl && 
         !CONFIG.fhirServerUrl.includes('your-fhir-server') &&
         CONFIG.clientId && 
         !CONFIG.clientId.includes('your_fhir_client_id');
}

/**
 * Show specific step
 */
function showStep(step) {
  // Hide all steps
  document.querySelectorAll('.step-content').forEach(el => {
    el.classList.remove('active');
  });
  
  // Show target step
  const stepElement = document.getElementById(`step${step}`);
  if (stepElement) {
    stepElement.classList.add('active');
  }
  
  // Update progress indicator
  updateProgressIndicator(step);
  
  currentStep = step;
  
  // Auto-proceed to step 2 if on step 1 and button clicked
  if (step === 2) {
    startAuthorization();
  }
}

/**
 * Update progress indicator
 */
function updateProgressIndicator(activeStep) {
  document.querySelectorAll('.step').forEach((stepEl, index) => {
    const stepNumber = index + 1;
    stepEl.classList.remove('active', 'completed');
    
    if (stepNumber < activeStep) {
      stepEl.classList.add('completed');
      // Mark connector as completed
      const connector = stepEl.nextElementSibling;
      if (connector && connector.classList.contains('step-connector')) {
        connector.classList.add('completed');
      }
    } else if (stepNumber === activeStep) {
      stepEl.classList.add('active');
    }
  });
}

/**
 * Start authorization (Step 2)
 */
async function startAuthorization() {
  try {
    // Show loading
    document.getElementById('loadingIndicator').style.display = 'block';
    document.getElementById('errorContainer').style.display = 'none';
    
    // Initialize SMART on FHIR client
    await initializeSMART();
    
    // Load patient info to verify authorization
    await loadPatientInfo();
    
    // Success - move to step 3
    showStep(3);
    
  } catch (error) {
    console.error('Authorization error:', error);
    handleAuthorizationError(error);
  } finally {
    document.getElementById('loadingIndicator').style.display = 'none';
  }
}

/**
 * Initialize SMART on FHIR client with PKCE
 */
async function initializeSMART() {
  if (!isFhirConfigured()) {
    throw new Error('FHIR_SERVER_NOT_CONFIGURED');
  }
  
  try {
    // Use fhirclient library for SMART launch
    // Do not pass clientSecret in the browser; use server-side token exchange if required.
    fhirClient = await FHIR.oauth2.ready({
      clientId: CONFIG.clientId,
      serverUrl: CONFIG.fhirServerUrl,
      redirectUri: CONFIG.redirectUri,
      scope: CONFIG.scope,
      // PKCE is enabled by default
    });
    
    console.log('FHIR Client initialized:', fhirClient);
    
  } catch (error) {
    // Enhanced error handling for different OAuth error types
    if (error.message && error.message.includes('authorize')) {
      // The fhirclient library will handle the redirect automatically
      return;
    }
    
    // Parse and categorize error
    const errorType = categorizeError(error);
    throw { type: errorType, original: error };
  }
}

/**
 * Categorize error for Phase 2.4
 */
function categorizeError(error) {
  const errorMessage = error.message || error.toString().toLowerCase();
  
  // Network errors
  if (errorMessage.includes('network') || 
      errorMessage.includes('fetch') || 
      errorMessage.includes('timeout') ||
      errorMessage.includes('連線') ||
      errorMessage.includes('網路')) {
    return ERROR_TYPES.NETWORK_ERROR;
  }
  
  // Authorization expired
  if (errorMessage.includes('expired') || 
      errorMessage.includes('過期') ||
      errorMessage.includes('invalid_grant')) {
    return ERROR_TYPES.AUTHORIZATION_EXPIRED;
  }
  
  // Server errors
  if (errorMessage.includes('500') || 
      errorMessage.includes('503') ||
      errorMessage.includes('server_error') ||
      errorMessage.includes('伺服器')) {
    return ERROR_TYPES.SERVER_ERROR;
  }
  
  // User cancelled
  if (errorMessage.includes('cancelled') || 
      errorMessage.includes('取消') ||
      errorMessage.includes('access_denied')) {
    return ERROR_TYPES.USER_CANCELLED;
  }
  
  // Configuration errors
  if (errorMessage.includes('not configured') || 
      errorMessage.includes('未配置') ||
      errorMessage.includes('invalid_client')) {
    return ERROR_TYPES.CONFIGURATION_ERROR;
  }
  
  return ERROR_TYPES.UNKNOWN_ERROR;
}

/**
 * Handle authorization error (Phase 2.4)
 */
function handleAuthorizationError(error) {
  const errorType = error.type || categorizeError(error.original || error);
  const errorInfo = ERROR_MESSAGES[errorType] || ERROR_MESSAGES[ERROR_TYPES.UNKNOWN_ERROR];
  
  // Show error container
  document.getElementById('errorContainer').style.display = 'block';
  document.getElementById('errorMessage').textContent = errorInfo.message;
  
  // Show solution
  const solutionEl = document.getElementById('errorSolution');
  solutionEl.innerHTML = `<strong>解決方案：</strong><br>${errorInfo.solution.replace(/\n/g, '<br>')}`;
  
  // Log error for analysis
  logError(errorType, error.original || error);
}

/**
 * Show error message
 */
function showError(errorType, customMessage = null) {
  const errorInfo = ERROR_MESSAGES[errorType] || ERROR_MESSAGES[ERROR_TYPES.UNKNOWN_ERROR];
  
  document.getElementById('errorContainer').style.display = 'block';
  document.getElementById('errorMessage').textContent = customMessage || errorInfo.message;
  
  const solutionEl = document.getElementById('errorSolution');
  solutionEl.innerHTML = `<strong>解決方案：</strong><br>${errorInfo.solution.replace(/\n/g, '<br>')}`;
  
  // Show step 2 with error
  showStep(2);
}

/**
 * Log error for analysis (Phase 2.4)
 */
function logError(errorType, error) {
  // Send error log to server
  const logData = {
    errorType,
    errorMessage: error.message || error.toString(),
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    url: window.location.href,
  };
  
  // Try to send log to server (non-blocking)
  fetch('/api/logs/fhir-auth-error', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(logData),
  }).catch(err => {
    console.error('Failed to log error:', err);
  });
  
  // Also log to console
  console.error('FHIR Authorization Error:', logData);
}

/**
 * Load and verify patient information
 */
async function loadPatientInfo() {
  if (!fhirClient) {
    throw new Error('FHIR 客戶端未初始化');
  }
  
  try {
    // Get patient resource
    const patient = await fhirClient.patient.read();
    const patientId = patient.id;
    
    // Store LINE User ID → Patient ID mapping in session
    if (window.liff && window.liff.isLoggedIn()) {
      try {
        const profile = await window.liff.getProfile();
        const lineUserId = profile.userId;
        
        // Call session API to store the mapping
        const sessionApiUrl = `${window.location.origin}/api/session`;
        await fetch(sessionApiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            lineUserId: lineUserId,
            patientId: patientId,
            fhirServerUrl: CONFIG.fhirServerUrl,
          }),
        });
        
        console.log('Session created/updated successfully');
      } catch (error) {
        console.error('Error storing session:', error);
        // Don't fail the whole flow if session storage fails
      }
    }
    
  } catch (error) {
    console.error('Error loading patient info:', error);
    throw error;
  }
}

/**
 * Setup Event Handlers
 * Must be called after DOM is ready
 */
function setupEventHandlers() {
  console.log('Setting up event handlers...');
  
  // Step 1: Next button
  const nextBtn = document.getElementById('nextBtn');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      console.log('Next button clicked');
      showStep(2);
    });
    console.log('Next button handler attached');
  } else {
    console.error('nextBtn not found');
  }

  // Step 1: Cancel button
  const cancelBtn = document.getElementById('cancelBtn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      console.log('Cancel button clicked');
      if (window.liff) {
        window.liff.closeWindow();
      } else {
        window.history.back();
      }
    });
    console.log('Cancel button handler attached');
  } else {
    console.error('cancelBtn not found');
  }

  // Step 2: Back button
  const backBtn = document.getElementById('backBtn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      console.log('Back button clicked');
      showStep(1);
    });
    console.log('Back button handler attached');
  } else {
    console.error('backBtn not found');
  }

  // Step 2: Retry button
  const retryBtn = document.getElementById('retryBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      console.log('Retry button clicked');
      startAuthorization();
    });
    console.log('Retry button handler attached');
  } else {
    console.error('retryBtn not found');
  }

  // Step 3: Complete button
  const completeBtn = document.getElementById('completeBtn');
  if (completeBtn) {
    completeBtn.addEventListener('click', () => {
      console.log('Complete button clicked');
      if (window.liff) {
        window.liff.closeWindow();
      } else {
        // In browser mode, redirect or show success
        alert('授權完成！');
      }
    });
    console.log('Complete button handler attached');
  } else {
    console.error('completeBtn not found');
  }
  
  console.log('Event handlers setup complete');
}

/**
 * Initialize app when DOM is ready
 */
function initApp() {
  try {
    console.log('Initializing app...');
    console.log('Document ready state:', document.readyState);
    console.log('All buttons found:', {
      nextBtn: !!document.getElementById('nextBtn'),
      cancelBtn: !!document.getElementById('cancelBtn'),
      backBtn: !!document.getElementById('backBtn'),
      retryBtn: !!document.getElementById('retryBtn'),
      completeBtn: !!document.getElementById('completeBtn'),
    });
    
    setupEventHandlers();
    initialize();
  } catch (error) {
    console.error('Error in initApp:', error);
    // Still try to set up event handlers even if initialize fails
    try {
      setupEventHandlers();
    } catch (e) {
      console.error('Error setting up event handlers:', e);
    }
  }
}

// Auto-initialize on page load
if (document.readyState === 'loading') {
  console.log('Waiting for DOMContentLoaded...');
  document.addEventListener('DOMContentLoaded', () => {
    console.log('DOMContentLoaded fired');
    initApp();
  });
} else {
  console.log('DOM already ready, initializing immediately');
  initApp();
}

