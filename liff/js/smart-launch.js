/**
 * SMART on FHIR Launch Handler for LIFF App
 * Implements OAuth 2.0 + PKCE for secure authentication
 */

// Configuration from environment (should be set via server-side rendering or API)
const CONFIG = {
  fhirServerUrl: window.FHIR_SERVER_URL || 'https://your-fhir-server.com/fhir',
  clientId: window.FHIR_CLIENT_ID || 'your_fhir_client_id',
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

/**
 * Initialize LIFF and SMART on FHIR
 */
async function initialize() {
  try {
    // Initialize LIFF
    await initializeLIFF();
    
    // Try to initialize SMART on FHIR client
    try {
      await initializeSMART();
      
      // Update UI
      updateStatus('success', '登入成功！正在載入您的資訊...');
      document.getElementById('loginBtn').disabled = true;
      
      // Load patient information
      await loadPatientInfo();
    } catch (fhirError) {
      // Handle FHIR initialization errors
      if (fhirError.message === 'FHIR_SERVER_NOT_CONFIGURED') {
        // FHIR not configured, show message and enable login button
        updateStatus('info', 'FHIR 服務未配置。您可以繼續使用基本功能。');
        document.getElementById('loginBtn').disabled = false;
        document.getElementById('loginBtn').textContent = '繼續使用基本功能';
        console.log('FHIR not configured, running in basic mode');
      } else {
        // Other FHIR errors, re-throw to be caught by outer catch
        throw fhirError;
      }
    }
    
  } catch (error) {
    console.error('Initialization error:', error);
    updateStatus('error', `初始化失敗：${error.message || '未知錯誤'}`);
    document.getElementById('loginBtn').disabled = false;
    document.getElementById('loginBtn').textContent = '重試';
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
    // If no LIFF ID, we might be running in a browser (for development)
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
 * Map OAuth error codes to user-friendly messages (Traditional Chinese)
 */
const OAUTH_ERROR_MESSAGES = {
  'invalid_request': '請求參數錯誤，請重新嘗試。',
  'unauthorized_client': '客戶端未授權，請聯繫系統管理員。',
  'access_denied': '存取被拒絕，請確認您有適當的權限。',
  'unsupported_response_type': '不支援的回應類型。',
  'invalid_scope': '無效的權限範圍，請聯繫系統管理員。',
  'server_error': '伺服器錯誤，請稍後再試。',
  'temporarily_unavailable': '服務暫時無法使用，請稍後再試。',
  'invalid_client': '無效的客戶端，請聯繫系統管理員。',
  'invalid_grant': '授權碼無效或已過期，請重新登入。',
  'unsupported_grant_type': '不支援的授權類型。',
};

/**
 * Parse OAuth error and return user-friendly message
 */
function parseOAuthError(error) {
  const errorMessage = error.message || error.toString();
  const errorDescription = error.description || error.error_description || '';
  
  // Check for OAuth error codes
  for (const [code, message] of Object.entries(OAUTH_ERROR_MESSAGES)) {
    if (errorMessage.includes(code) || errorDescription.includes(code)) {
      return message;
    }
  }
  
  // Check error.error property if it exists
  if (error.error && OAUTH_ERROR_MESSAGES[error.error]) {
    return OAUTH_ERROR_MESSAGES[error.error];
  }
  
  return '認證過程中發生錯誤，請稍後再試。';
}

/**
 * Initialize SMART on FHIR client with PKCE
 * Implements enhanced error handling per SMART on FHIR v2.2.0 compliance
 */
async function initializeSMART() {
  // Check if FHIR is properly configured
  if (!CONFIG.fhirServerUrl || 
      CONFIG.fhirServerUrl.includes('your-fhir-server') || 
      !CONFIG.clientId || 
      CONFIG.clientId.includes('your_fhir_client_id')) {
    console.warn('FHIR not configured, skipping SMART initialization');
    throw new Error('FHIR_SERVER_NOT_CONFIGURED');
  }
  
  try {
    document.getElementById('loading').classList.add('active');
    
    // Use fhirclient library for SMART launch
    // Confidential client: use FHIR_CLIENT_SECRET on server only per fhirclient docs.
    // Browser flow uses PKCE by default; do not pass clientSecret here.
    fhirClient = await FHIR.oauth2.ready({
      clientId: CONFIG.clientId,
      serverUrl: CONFIG.fhirServerUrl,
      redirectUri: CONFIG.redirectUri,
      scope: CONFIG.scope,
      // PKCE is enabled by default
    });
    
    console.log('FHIR Client initialized:', fhirClient);
    document.getElementById('loading').classList.remove('active');
    
  } catch (error) {
    document.getElementById('loading').classList.remove('active');
    
    // Enhanced error handling for different OAuth error types
    if (error.message && error.message.includes('authorize')) {
      updateStatus('info', '正在導向至授權頁面...');
      // The fhirclient library will handle the redirect automatically
      return;
    }
    
    // Parse OAuth errors and show user-friendly messages
    const userMessage = parseOAuthError(error);
    updateStatus('error', `登入失敗：${userMessage}`);
    throw error;
  }
}

/**
 * Load and display patient information
 */
async function loadPatientInfo() {
  try {
    if (!fhirClient) {
      throw new Error('FHIR 客戶端未初始化');
    }
    
    document.getElementById('loading').classList.add('active');
    updateStatus('info', '正在載入病患資訊...');
    
    // Get patient resource
    const patient = await fhirClient.patient.read();
    const patientId = patient.id;
    
    // Format and display patient info
    const patientName = formatPatientName(patient.name);
    const birthDate = patient.birthDate || '資料暫無更新';
    const gender = patient.gender === 'male' ? '男' : 
                  patient.gender === 'female' ? '女' : '資料暫無更新';
    
    updateStatus('success', `歡迎，${patientName}！`);
    
    // Create patient info display
    const infoHtml = `
      <div style="text-align: left; margin-top: 20px; padding: 15px; background: #f5f5f5; border-radius: 8px;">
        <p><strong>姓名：</strong>${patientName}</p>
        <p><strong>出生日期：</strong>${birthDate}</p>
        <p><strong>性別：</strong>${gender}</p>
      </div>
    `;
    
    document.querySelector('.container').insertAdjacentHTML('beforeend', infoHtml);
    document.getElementById('loading').classList.remove('active');
    
    // Store LINE User ID → Patient ID mapping in session (if in LIFF context)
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
    document.getElementById('loading').classList.remove('active');
    console.error('Error loading patient info:', error);
    updateStatus('error', `無法載入病患資訊：${error.message || '未知錯誤'}`);
  }
}

/**
 * Format patient name from FHIR HumanName array
 */
function formatPatientName(names) {
  if (!names || names.length === 0) {
    return '資料暫無更新';
  }
  
  const name = names[0];
  if (name.text) {
    return name.text;
  }
  
  const family = name.family || '';
  const given = name.given ? name.given.join(' ') : '';
  return `${family} ${given}`.trim() || '資料暫無更新';
}

/**
 * Update status message
 */
function updateStatus(type, message) {
  const statusEl = document.getElementById('status');
  statusEl.className = `status ${type}`;
  statusEl.textContent = message;
  statusEl.style.display = 'block';
}

/**
 * Manual login button handler
 */
document.getElementById('loginBtn').addEventListener('click', async () => {
  try {
    document.getElementById('loginBtn').disabled = true;
    updateStatus('info', '正在啟動登入流程...');
    
    // Check if button text indicates basic mode
    const btnText = document.getElementById('loginBtn').textContent;
    if (btnText.includes('基本功能')) {
      // Basic mode - just show success message
      updateStatus('success', '已進入基本功能模式');
      // You can add navigation to a basic dashboard here
      return;
    }
    
    try {
      await initializeSMART();
      await loadPatientInfo();
    } catch (fhirError) {
      if (fhirError.message === 'FHIR_SERVER_NOT_CONFIGURED') {
        updateStatus('info', 'FHIR 服務未配置。您可以繼續使用基本功能。');
        document.getElementById('loginBtn').textContent = '繼續使用基本功能';
        document.getElementById('loginBtn').disabled = false;
      } else {
        throw fhirError;
      }
    }
  } catch (error) {
    console.error('Login error:', error);
    updateStatus('error', `登入失敗：${error.message || '未知錯誤'}`);
    document.getElementById('loginBtn').disabled = false;
    document.getElementById('loginBtn').textContent = '重試';
  }
});

// Auto-initialize on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

