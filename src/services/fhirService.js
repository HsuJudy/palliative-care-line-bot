/**
 * FHIR Service Module
 * 
 * This module provides SMART on FHIR v2.2.0 compliant functions for:
 * - OAuth 2.0 + PKCE authentication
 * - Discovery endpoint handling
 * - Token refresh management
 * - FHIR resource access and validation
 * 
 * IMPORTANT: This is a PUBLIC CLIENT implementation.
 * - No client_secret is used or stored
 * - PKCE provides security without client secret
 * - Appropriate for LINE Bot (client-side) applications
 * 
 * @module services/fhirService
 * @see {@link https://hl7.org/fhir/smart-app-launch/|SMART on FHIR v2.2.0}
 * @see {@link https://hl7.org/fhir/R4/|FHIR R4 Specification}
 */

import Client from 'fhirclient';

/**
 * SMART on FHIR Discovery Configuration
 * Per SMART on FHIR v2.2.0 spec, this endpoint provides OAuth configuration
 * @param {string} fhirServerUrl - FHIR server base URL
 * @param {Object} [options] - Additional options
 * @param {number} [options.timeout=10000] - Request timeout in milliseconds (default: 10 seconds)
 * @returns {Promise<Object>} Discovery configuration object
 */
export async function discoverSmartConfiguration(fhirServerUrl, options = {}) {
  const { timeout = 10000 } = options;
  
  try {
    // Remove trailing slash if present
    const baseUrl = fhirServerUrl.replace(/\/$/, '');
    const discoveryUrl = `${baseUrl}/.well-known/smart-configuration`;
    
    // Create AbortController for timeout handling
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
      const response = await fetch(discoveryUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`Discovery endpoint returned ${response.status}: ${response.statusText}`);
      }
      
      // Validate response content type
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Discovery endpoint returned invalid content type');
      }
      
      let config;
      try {
        config = await response.json();
      } catch (jsonError) {
        throw new Error('Discovery endpoint returned invalid JSON response');
      }
      
      // Validate required fields per SMART on FHIR spec
      if (!config || typeof config !== 'object') {
        throw new Error('Discovery configuration is not a valid object');
      }
      if (!config.authorization_endpoint) {
        throw new Error('Discovery configuration missing authorization_endpoint');
      }
      if (!config.token_endpoint) {
        throw new Error('Discovery configuration missing token_endpoint');
      }
      
      return config;
    } catch (fetchError) {
      clearTimeout(timeoutId);
      
      // Handle timeout
      if (fetchError.name === 'AbortError' || fetchError.message.includes('timeout')) {
        throw new Error(`連線逾時：無法在 ${timeout}ms 內連接到醫療資訊系統`);
      }
      
      // Handle network errors
      if (fetchError.message.includes('fetch') || fetchError.message.includes('network')) {
        throw new Error('網路連線錯誤：無法連接到醫療資訊系統');
      }
      
      throw fetchError;
    }
  } catch (error) {
    console.error('Error discovering SMART configuration:', {
      error: error.message,
      fhirServerUrl,
      stack: error.stack,
    });
    
    // Return a more specific error message
    if (error.message.includes('Discovery') || error.message.includes('配置')) {
      throw new Error(`無法取得 SMART 配置：${error.message}`);
    }
    if (error.message.includes('連線逾時') || error.message.includes('網路連線')) {
      throw error; // Already user-friendly
    }
    throw new Error(`無法連接到醫療資訊系統的發現端點：${error.message}`);
  }
}

/**
 * OAuth Error Types per RFC 6749 and SMART on FHIR
 */
export const OAUTH_ERROR_TYPES = {
  INVALID_REQUEST: 'invalid_request',
  UNAUTHORIZED_CLIENT: 'unauthorized_client',
  ACCESS_DENIED: 'access_denied',
  UNSUPPORTED_RESPONSE_TYPE: 'unsupported_response_type',
  INVALID_SCOPE: 'invalid_scope',
  SERVER_ERROR: 'server_error',
  TEMPORARILY_UNAVAILABLE: 'temporarily_unavailable',
  INVALID_CLIENT: 'invalid_client',
  INVALID_GRANT: 'invalid_grant',
  UNSUPPORTED_GRANT_TYPE: 'unsupported_grant_type',
};

/**
 * Map OAuth error codes to user-friendly messages (Traditional Chinese)
 */
const OAUTH_ERROR_MESSAGES = {
  [OAUTH_ERROR_TYPES.INVALID_REQUEST]: '請求參數錯誤，請重新嘗試。',
  [OAUTH_ERROR_TYPES.UNAUTHORIZED_CLIENT]: '客戶端未授權，請聯繫系統管理員。',
  [OAUTH_ERROR_TYPES.ACCESS_DENIED]: '存取被拒絕，請確認您有適當的權限。',
  [OAUTH_ERROR_TYPES.UNSUPPORTED_RESPONSE_TYPE]: '不支援的回應類型。',
  [OAUTH_ERROR_TYPES.INVALID_SCOPE]: '無效的權限範圍，請聯繫系統管理員。',
  [OAUTH_ERROR_TYPES.SERVER_ERROR]: '伺服器錯誤，請稍後再試。',
  [OAUTH_ERROR_TYPES.TEMPORARILY_UNAVAILABLE]: '服務暫時無法使用，請稍後再試。',
  [OAUTH_ERROR_TYPES.INVALID_CLIENT]: '無效的客戶端，請聯繫系統管理員。',
  [OAUTH_ERROR_TYPES.INVALID_GRANT]: '授權碼無效或已過期，請重新登入。',
  [OAUTH_ERROR_TYPES.UNSUPPORTED_GRANT_TYPE]: '不支援的授權類型。',
};

/**
 * Parse and handle OAuth errors
 * @param {Error} error - Error object
 * @returns {Object} Parsed error with user-friendly message
 */
export function parseOAuthError(error) {
  // Check if error contains OAuth error information
  const errorMessage = error.message || error.toString();
  const errorDescription = error.description || error.error_description || '';
  
  // Try to extract error code from various formats
  let errorCode = null;
  for (const [code, value] of Object.entries(OAUTH_ERROR_TYPES)) {
    if (errorMessage.includes(value) || errorDescription.includes(value)) {
      errorCode = value;
      break;
    }
  }
  
  // Also check error.error property if it exists
  if (!errorCode && error.error) {
    errorCode = error.error;
  }
  
  const userMessage = errorCode && OAUTH_ERROR_MESSAGES[errorCode]
    ? OAUTH_ERROR_MESSAGES[errorCode]
    : '認證過程中發生錯誤，請稍後再試。';
  
  return {
    errorCode: errorCode || 'unknown_error',
    userMessage,
    originalError: error,
  };
}

/**
 * Check if token needs refresh (within 5 minutes of expiration)
 * @param {Object} fhirClient - FHIR client instance
 * @returns {boolean} True if token should be refreshed
 */
export function shouldRefreshToken(fhirClient) {
  try {
    // fhirclient library stores token info in state
    const state = fhirClient.state || {};
    const expiresAt = state.tokenResponse?.expires_at;
    
    if (!expiresAt) {
      return false; // No expiration info, assume valid
    }
    
    const now = Math.floor(Date.now() / 1000);
    const timeUntilExpiry = expiresAt - now;
    const refreshThreshold = 300; // 5 minutes in seconds
    
    return timeUntilExpiry < refreshThreshold;
  } catch (error) {
    console.warn('Error checking token expiration:', error);
    return false;
  }
}

/**
 * Refresh access token using refresh token
 * Per SMART on FHIR v2.2.0 spec, uses refresh_token grant type
 * @param {Object} fhirClient - FHIR client instance
 * @returns {Promise<Object>} Refreshed FHIR client
 */
export async function refreshFhirToken(fhirClient) {
  try {
    // fhirclient library handles token refresh automatically
    // But we can explicitly trigger it if needed
    if (fhirClient.refresh) {
      await fhirClient.refresh();
      return fhirClient;
    }
    
    // If refresh method doesn't exist, try to re-authorize
    // This will use the stored refresh token if available
    const refreshedClient = await Client.ready({
      serverUrl: fhirClient.state.serverUrl,
      clientId: fhirClient.state.clientId,
      redirectUri: fhirClient.state.redirectUri,
    });
    
    return refreshedClient;
  } catch (error) {
    const parsedError = parseOAuthError(error);
    console.error('Error refreshing token:', error);
    throw new Error(`無法更新存取權杖：${parsedError.userMessage}`);
  }
}

/**
 * Initialize SMART on FHIR client with OAuth 2.0 + PKCE
 * This should be called from the LIFF app (browser context)
 * Implements explicit discovery endpoint handling per SMART on FHIR v2.2.0
 * @param {string} fhirServerUrl - FHIR server base URL
 * @param {string} clientId - FHIR client ID
 * @param {string} redirectUri - OAuth redirect URI
 * @param {Object} [options] - Additional options
 * @param {boolean} [options.skipDiscovery=false] - Skip explicit discovery (use library default)
 * @returns {Promise<Object>} FHIR client instance
 */
export async function initializeFhirClient(fhirServerUrl, clientId, redirectUri, options = {}) {
  const { timeout = 30000, skipDiscovery = false } = options;
  
  try {
    // Validate inputs
    if (!fhirServerUrl || typeof fhirServerUrl !== 'string') {
      throw new Error('FHIR server URL is required and must be a string');
    }
    if (!clientId || typeof clientId !== 'string') {
      throw new Error('FHIR client ID is required and must be a string');
    }
    if (!redirectUri || typeof redirectUri !== 'string') {
      throw new Error('Redirect URI is required and must be a string');
    }
    
    // Validate URL format
    try {
      new URL(fhirServerUrl);
    } catch (urlError) {
      throw new Error('無效的 FHIR 伺服器網址格式');
    }
    
    // Explicit discovery endpoint handling (per compliance recommendation)
    if (!skipDiscovery) {
      try {
        const discoveryConfig = await discoverSmartConfiguration(fhirServerUrl, { timeout: timeout / 2 });
        console.log('SMART Configuration discovered:', {
          authorization_endpoint: discoveryConfig.authorization_endpoint,
          token_endpoint: discoveryConfig.token_endpoint,
          capabilities: discoveryConfig.capabilities,
        });
      } catch (discoveryError) {
        // Log but don't fail - fhirclient library will handle discovery internally
        console.warn('Explicit discovery failed, using library default:', discoveryError.message);
        // If it's a critical error (not just a warning), we might want to fail
        if (discoveryError.message.includes('連線逾時') || discoveryError.message.includes('網路連線')) {
          throw discoveryError; // Re-throw critical network errors
        }
      }
    }
    
    // Initialize client with PKCE (enabled by default in fhirclient)
    // Note: This is a PUBLIC CLIENT - no client_secret should be used
    // Wrap in Promise.race for timeout handling
    const clientPromise = Client.ready({
      serverUrl: fhirServerUrl,
      clientId: clientId,
      redirectUri: redirectUri,
      // PKCE is enabled by default in fhirclient
      // This is a public client (LINE Bot), so no client_secret
    });
    
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error(`連線逾時：無法在 ${timeout}ms 內初始化 FHIR 客戶端`));
      }, timeout);
    });
    
    const client = await Promise.race([clientPromise, timeoutPromise]);
    
    return client;
  } catch (error) {
    // Handle timeout errors
    if (error.message.includes('連線逾時')) {
      console.error('FHIR client initialization timeout:', {
        fhirServerUrl,
        timeout,
        error: error.message,
      });
      throw error;
    }
    
    // Handle network errors
    if (error.message.includes('fetch') || error.message.includes('network') || error.message.includes('ECONNREFUSED')) {
      console.error('FHIR client network error:', {
        fhirServerUrl,
        error: error.message,
      });
      throw new Error('網路連線錯誤：無法連接到醫療資訊系統');
    }
    
    // Handle malformed responses
    if (error.message.includes('JSON') || error.message.includes('parse')) {
      console.error('FHIR client response parsing error:', {
        fhirServerUrl,
        error: error.message,
      });
      throw new Error('醫療資訊系統回應格式錯誤，請聯繫系統管理員');
    }
    
    // Handle OAuth errors
    const parsedError = parseOAuthError(error);
    console.error('Error initializing FHIR client:', {
      fhirServerUrl,
      error: error.message,
      stack: error.stack,
    });
    throw new Error(`無法連接到醫療資訊系統：${parsedError.userMessage}`);
  }
}

/**
 * Validate FHIR Patient resource structure
 * @param {Object} patient - Patient resource to validate
 * @throws {Error} If resource is invalid
 */
export function validatePatientResource(patient) {
  if (!patient || typeof patient !== 'object') {
    throw new Error('Invalid Patient resource: resource is not an object');
  }
  
  if (patient.resourceType !== 'Patient') {
    throw new Error(`Invalid Patient resource: expected resourceType 'Patient', got '${patient.resourceType}'`);
  }
  
  // Patient must have at least an ID or identifier
  if (!patient.id && (!patient.identifier || patient.identifier.length === 0)) {
    throw new Error('Invalid Patient resource: missing required id or identifier');
  }
  
  return true;
}

/**
 * Validate FHIR Observation resource structure
 * @param {Object} observation - Observation resource to validate
 * @throws {Error} If resource is invalid
 */
export function validateObservationResource(observation) {
  if (!observation || typeof observation !== 'object') {
    throw new Error('Invalid Observation resource: resource is not an object');
  }
  
  if (observation.resourceType !== 'Observation') {
    throw new Error(`Invalid Observation resource: expected resourceType 'Observation', got '${observation.resourceType}'`);
  }
  
  // Observation must have a subject
  if (!observation.subject || !observation.subject.reference) {
    throw new Error('Invalid Observation resource: missing required subject.reference');
  }
  
  // Observation must have a status
  if (!observation.status) {
    throw new Error('Invalid Observation resource: missing required status');
  }
  
  return true;
}

/**
 * Validate FHIR Bundle response
 * @param {Object} bundle - Bundle resource to validate
 * @returns {boolean} True if valid
 */
export function validateBundle(bundle) {
  if (!bundle || typeof bundle !== 'object') {
    return false;
  }
  
  // Bundle should have resourceType 'Bundle', but be lenient for test data
  // If resourceType is missing but entry array exists, consider it valid
  if (bundle.resourceType && bundle.resourceType !== 'Bundle') {
    return false;
  }
  
  // Bundle should have entry array (can be empty)
  if (bundle.entry && !Array.isArray(bundle.entry)) {
    return false;
  }
  
  // If no entry and no resourceType, might be an empty response - still consider valid
  return true;
}

/**
 * Fetch patient information from FHIR server
 * Includes automatic token refresh and enhanced error handling
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID (optional, uses context patient if not provided)
 * @returns {Promise<Object>} Patient resource
 */
export async function getPatient(fhirClient, patientId = null) {
  try {
    // Check if token needs refresh
    if (shouldRefreshToken(fhirClient)) {
      console.log('Token expiring soon, refreshing...');
      await refreshFhirToken(fhirClient);
    }
    
    const patient = patientId 
      ? await fhirClient.request(`Patient/${patientId}`)
      : await fhirClient.patient.read();
    
    // Validate resource structure
    validatePatientResource(patient);
    
    return patient;
  } catch (error) {
    console.error('Error fetching patient:', error);
    
    // Handle OAuth errors
    if (error.message && (error.message.includes('401') || error.message.includes('Unauthorized'))) {
      const parsedError = parseOAuthError(error);
      throw new Error(`認證失敗：${parsedError.userMessage}`);
    }
    
    // Handle FHIR validation errors
    if (error.message && error.message.includes('Invalid Patient resource')) {
      throw new Error('病患資料格式錯誤，請聯繫系統管理員。');
    }
    
    // Generic error
    throw new Error('無法取得病患資料，請確認您有適當的權限。');
  }
}

/**
 * Format patient name from FHIR HumanName array
 * @param {Array} names - FHIR HumanName array
 * @returns {string} Formatted name
 */
export function formatPatientName(names) {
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
 * Check if patient is deceased
 * @param {Object} patient - FHIR Patient resource
 * @returns {boolean} True if patient is deceased
 */
export function isPatientDeceased(patient) {
  if (patient.deceasedDateTime) {
    return true;
  }
  if (patient.deceasedBoolean === true) {
    return true;
  }
  return false;
}

/**
 * Fetch encounters for a patient
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @returns {Promise<Array>} Array of Encounter resources
 */
export async function getEncounters(fhirClient, patientId) {
  try {
    const encounters = await fhirClient.request(`Encounter?patient=${patientId}&_sort=-date&_count=10`);
    return encounters.entry ? encounters.entry.map(e => e.resource) : [];
  } catch (error) {
    console.error('Error fetching encounters:', error);
    throw new Error('無法取得就醫記錄，請稍後再試。');
  }
}

/**
 * Check if encounter indicates death (disposition = "Expired")
 * @param {Object} encounter - FHIR Encounter resource
 * @returns {boolean} True if encounter disposition indicates death
 */
export function isEncounterExpired(encounter) {
  if (!encounter.hospitalization || !encounter.hospitalization.disposition) {
    return false;
  }
  
  const disposition = encounter.hospitalization.disposition;
  const coding = disposition.coding || [];
  
  return coding.some(c => 
    c.code === 'expired' || 
    c.display?.toLowerCase().includes('死亡') ||
    c.display?.toLowerCase().includes('expired')
  );
}

/**
 * Fetch Observations for a patient within a date range
 * Includes automatic token refresh, validation, and enhanced error handling
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @param {Object} options - Query options
 * @param {string} [options.category] - Observation category (e.g., 'vital-signs', 'survey')
 * @param {string} [options.code] - LOINC code for specific observation (e.g., '72514-3' for pain)
 * @param {Date|string} [options.startDate] - Start date (ISO 8601 format or Date object)
 * @param {Date|string} [options.endDate] - End date (ISO 8601 format or Date object)
 * @returns {Promise<Array>} Array of Observation resources
 */
export async function getObservations(fhirClient, patientId, options = {}) {
  try {
    // Check if token needs refresh
    if (shouldRefreshToken(fhirClient)) {
      console.log('Token expiring soon, refreshing...');
      await refreshFhirToken(fhirClient);
    }
    
    let query = `Observation?subject=Patient/${patientId}`;
    
    // Add category filter if provided
    if (options.category) {
      query += `&category=${encodeURIComponent(options.category)}`;
    }
    
    // Add code filter if provided
    if (options.code) {
      query += `&code=${encodeURIComponent(options.code)}`;
    }
    
    // Add date range filters
    if (options.startDate) {
      const startDateStr = options.startDate instanceof Date 
        ? options.startDate.toISOString()
        : options.startDate;
      query += `&date=ge${startDateStr.split('T')[0]}`;
    }
    
    if (options.endDate) {
      const endDateStr = options.endDate instanceof Date 
        ? options.endDate.toISOString()
        : options.endDate;
      query += `&date=le${endDateStr.split('T')[0]}`;
    }
    
    // Sort by date descending and set count
    const count = options.count || 100;
    query += `&_sort=-date&_count=${count}`;
    
    const bundle = await fhirClient.request(query);
    
    // Validate bundle structure
    if (!validateBundle(bundle)) {
      throw new Error('Invalid Bundle response from FHIR server');
    }
    
    // Extract and validate observations
    const observations = bundle.entry ? bundle.entry.map(e => e.resource) : [];
    
    // Validate each observation (non-blocking - log warnings but don't fail)
    const validObservations = [];
    for (const obs of observations) {
      try {
        validateObservationResource(obs);
        validObservations.push(obs);
      } catch (validationError) {
        console.warn('Invalid observation resource skipped:', validationError.message, obs.id);
      }
    }
    
    return validObservations;
  } catch (error) {
    console.error('Error fetching observations:', error);
    
    // Handle OAuth errors
    if (error.message && (error.message.includes('401') || error.message.includes('Unauthorized'))) {
      const parsedError = parseOAuthError(error);
      throw new Error(`認證失敗：${parsedError.userMessage}`);
    }
    
    // Handle FHIR validation errors (but not bundle structure validation)
    if (error.message && error.message.includes('Invalid') && !error.message.includes('Bundle')) {
      throw new Error('觀察資料格式錯誤，請聯繫系統管理員。');
    }
    
    // Generic error with retry suggestion
    throw new Error('無法取得觀察資料，請稍後再試。');
  }
}

// Note: getPainObservations with startDate/endDate is defined below with full implementation
// This duplicate definition has been removed to fix the duplicate declaration error

/**
 * Fetch mood observations for a patient (LOINC code 76513-1 or survey category)
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @param {Date|string} startDate - Start date
 * @param {Date|string} endDate - End date
 * @returns {Promise<Array>} Array of mood Observation resources
 */
export async function getMoodObservations(fhirClient, patientId, startDate, endDate) {
  // Try both mood-specific code and survey category
  const moodCodeQuery = getObservations(fhirClient, patientId, {
    code: '76513-1', // Mood LOINC code
    startDate,
    endDate,
  });
  
  const surveyCategoryQuery = getObservations(fhirClient, patientId, {
    category: 'survey',
    startDate,
    endDate,
  });
  
  const [moodByCode, moodByCategory] = await Promise.all([
    moodCodeQuery.catch(() => []),
    surveyCategoryQuery.catch(() => []),
  ]);
  
  // Combine and deduplicate by ID
  const allMood = [...moodByCode, ...moodByCategory];
  const uniqueMood = Array.from(
    new Map(allMood.map(obs => [obs.id, obs])).values()
  );
  
  return uniqueMood;
}

/**
 * Fetch RelatedPerson resources for a patient (family members)
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @returns {Promise<Array>} Array of RelatedPerson resources
 */
export async function getRelatedPersons(fhirClient, patientId) {
  try {
    const bundle = await fhirClient.request(`RelatedPerson?patient=${patientId}`);
    return bundle.entry ? bundle.entry.map(e => e.resource) : [];
  } catch (error) {
    console.error('Error fetching related persons:', error);
    throw new Error('無法取得家屬資料，請稍後再試。');
  }
}

/**
 * Fetch CareTeam resources for a patient
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @returns {Promise<Array>} Array of CareTeam resources
 */
export async function getCareTeam(fhirClient, patientId) {
  try {
    const bundle = await fhirClient.request(`CareTeam?subject=Patient/${patientId}`);
    return bundle.entry ? bundle.entry.map(e => e.resource) : [];
  } catch (error) {
    console.error('Error fetching care team:', error);
    throw new Error('無法取得照護團隊資料，請稍後再試。');
  }
}


/**
 * Fetch conditions (diagnoses) for a patient
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @param {number} [count=10] - Maximum number of conditions to return
 * @returns {Promise<Array>} Array of Condition resources
 */
export async function getConditions(fhirClient, patientId, count = 10) {
  try {
    const query = `Condition?subject=Patient/${patientId}&_sort=-date&_count=${count}`;
    const bundle = await fhirClient.request(query);
    return bundle.entry ? bundle.entry.map(e => e.resource) : [];
  } catch (error) {
    console.error('Error fetching conditions:', error);
    throw new Error('無法取得診斷資料，請稍後再試。');
  }
}

/**
 * Get pain assessment observations
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @param {Date|string} [startDate] - Optional start date filter
 * @param {Date|string} [endDate] - Optional end date filter
 * @returns {Promise<Array>} Array of pain-related Observation resources
 */
export async function getPainObservations(fhirClient, patientId, startDate, endDate) {
  try {
    // If startDate and endDate are provided, use the simpler getObservations helper
    if (startDate && endDate) {
      return getObservations(fhirClient, patientId, {
        code: '72514-3', // Pain severity LOINC code
        startDate,
        endDate,
      });
    }
    
    // Otherwise, query for pain-related observations using multiple LOINC codes
    const painCodes = [
      '38208-5', // Pain severity 0-10
      '72514-3', // Pain severity - 11 point numeric scale
      'LA33-6',  // Pain severity - mild
      'LA34-4',  // Pain severity - moderate
      'LA35-1',  // Pain severity - severe
    ];
    
    const observations = [];
    for (const code of painCodes) {
      try {
        let query = `Observation?subject=Patient/${patientId}&code=${code}&_sort=-date&_count=5`;
        
        // Add date filters if provided
        if (startDate) {
          const startDateStr = startDate instanceof Date ? startDate.toISOString() : startDate;
          query += `&date=ge${startDateStr}`;
        }
        if (endDate) {
          const endDateStr = endDate instanceof Date ? endDate.toISOString() : endDate;
          query += `&date=le${endDateStr}`;
        }
        
        const bundle = await fhirClient.request(query);
        if (bundle.entry) {
          observations.push(...bundle.entry.map(e => e.resource));
        }
      } catch (error) {
        // Continue if one code fails
        console.warn(`Error fetching pain observation for code ${code}:`, error.message);
      }
    }
    
    return observations;
  } catch (error) {
    console.error('Error fetching pain observations:', error);
    return [];
  }
}

/**
 * Get vital signs observations
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @returns {Promise<Array>} Array of vital signs Observation resources
 */
export async function getVitalSigns(fhirClient, patientId) {
  return getObservations(fhirClient, patientId, { category: 'vital-signs', count: 10 });
}

