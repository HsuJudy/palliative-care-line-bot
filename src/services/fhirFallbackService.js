/**
 * FHIR Fallback Service
 * Phase 2.3: Handle FHIR unavailability with graceful degradation
 * 
 * Provides fallback mechanisms when FHIR server is unavailable or user hasn't authorized
 * @module services/fhirFallbackService
 */

import { logError } from '../utils/logger.js';

/**
 * Check if FHIR server is available
 * @param {Object} [options] - Options
 * @param {boolean} [options.checkHealth=false] - Whether to perform actual health check
 * @returns {Promise<boolean>} True if FHIR server is available
 */
export async function isFhirServerAvailable(options = {}) {
  const { checkHealth = false } = options;
  
  // Check environment variables first
  const fhirServerUrl = process.env.FHIR_SERVER_URL;
  const fhirClientId = process.env.FHIR_CLIENT_ID;
  
  if (!fhirServerUrl || !fhirClientId) {
    return false;
  }
  
  // Check if URLs are placeholder values
  if (fhirServerUrl.includes('your-fhir-server') || 
      fhirClientId.includes('your_fhir_client_id')) {
    return false;
  }
  
  // Optional: Perform actual health check
  if (checkHealth) {
    try {
      const healthCheckUrl = `${fhirServerUrl.replace(/\/$/, '')}/.well-known/smart-configuration`;
      const response = await fetch(healthCheckUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(5000), // 5 second timeout
      });
      
      return response.ok;
    } catch (error) {
      console.warn('FHIR health check failed:', error.message);
      return false;
    }
  }
  
  return true;
}

/**
 * Handle feature that requires FHIR authorization
 * @param {string} userId - LINE user ID
 * @param {string} featureName - Name of the feature (e.g., '查看臨床條件', '生成週報')
 * @param {Object} [options] - Options
 * @param {boolean} [options.checkUserAuthorization=false] - Check if user has already authorized
 * @returns {Promise<Object>} Result object with { available, message, fallbackOptions }
 */
export async function handleFhirRequiredFeature(userId, featureName, options = {}) {
  const { checkUserAuthorization = false } = options;
  
  // Check if FHIR server is available
  const fhirAvailable = await isFhirServerAvailable();
  
  if (!fhirAvailable) {
    return {
      available: false,
      reason: 'fhir_unavailable',
      message: createFallbackMessage(featureName, 'fhir_unavailable'),
      fallbackOptions: getFallbackOptions(featureName),
    };
  }
  
  // Check if user has authorized (if requested)
  if (checkUserAuthorization) {
    // TODO: Check user session/authorization status
    // This would require integration with userSessionService
    // For now, we assume user needs to authorize
    const userAuthorized = false; // Placeholder
    
    if (!userAuthorized) {
      return {
        available: false,
        reason: 'user_not_authorized',
        message: createFallbackMessage(featureName, 'user_not_authorized'),
        fallbackOptions: getFallbackOptions(featureName),
      };
    }
  }
  
  return {
    available: true,
    reason: null,
    message: null,
    fallbackOptions: null,
  };
}

/**
 * Create fallback message for unavailable FHIR feature
 * @param {string} featureName - Name of the feature
 * @param {string} reason - Reason for unavailability ('fhir_unavailable' or 'user_not_authorized')
 * @returns {Object} Flex Message for fallback
 */
function createFallbackMessage(featureName, reason) {
  const featureDisplayName = featureName || '此功能';
  
  if (reason === 'fhir_unavailable') {
    return {
      type: 'flex',
      altText: `${featureDisplayName}目前無法使用`,
      contents: {
        type: 'bubble',
        header: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: '⚠️ 功能暫時無法使用',
              weight: 'bold',
              size: 'xl',
              color: '#FFFFFF',
            },
          ],
          backgroundColor: '#FF9800',
          paddingAll: '20px',
        },
        body: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: `${featureDisplayName}目前無法使用，因為醫療資訊系統暫時無法連接。`,
              wrap: true,
              size: 'md',
              margin: 'md',
              color: '#333333',
            },
            {
              type: 'separator',
              margin: 'md',
            },
            {
              type: 'text',
              text: '您可以：',
              weight: 'bold',
              size: 'sm',
              color: '#666666',
              margin: 'md',
            },
            {
              type: 'text',
              text: '• 稍後再試',
              size: 'sm',
              color: '#666666',
              margin: 'xs',
            },
            {
              type: 'text',
              text: '• 使用其他功能',
              size: 'sm',
              color: '#666666',
              margin: 'xs',
            },
            {
              type: 'text',
              text: '• 聯繫系統管理員',
              size: 'sm',
              color: '#666666',
              margin: 'xs',
            },
          ],
        },
      },
    };
  }
  
  // user_not_authorized
  return {
    type: 'flex',
    altText: `需要授權以使用${featureDisplayName}`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🔐 需要授權',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: `為了使用${featureDisplayName}，您需要先授權連接您的醫療資料。`,
            wrap: true,
            size: 'md',
            margin: 'md',
            color: '#333333',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '授權後您可以：',
            weight: 'bold',
            size: 'sm',
            color: '#666666',
            margin: 'md',
          },
          {
            type: 'text',
            text: '• 查看醫療記錄',
            size: 'sm',
            color: '#666666',
            margin: 'xs',
          },
          {
            type: 'text',
            text: '• 獲得個人化建議',
            size: 'sm',
            color: '#666666',
            margin: 'xs',
          },
          {
            type: 'text',
            text: '• 使用完整功能',
            size: 'sm',
            color: '#666666',
            margin: 'xs',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '開始授權',
              uri: `https://liff.line.me/${process.env.LIFF_ID || ''}`,
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'postback',
              label: '稍後再說',
              data: JSON.stringify({
                action: 'fhir_auth_later',
                featureName: featureDisplayName,
              }),
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Get fallback options for a feature
 * @param {string} featureName - Name of the feature
 * @returns {Array<Object>} Array of fallback option objects
 */
function getFallbackOptions(featureName) {
  const options = [];
  
  // Common fallback options
  options.push({
    label: '稍後再試',
    action: {
      type: 'postback',
      data: JSON.stringify({
        action: 'retry_fhir_feature',
        featureName: featureName,
      }),
    },
  });
  
  options.push({
    label: '使用其他功能',
    action: {
      type: 'postback',
      data: JSON.stringify({
        action: 'show_main_menu',
      }),
    },
  });
  
  // Feature-specific fallback options
  if (featureName.includes('臨床條件') || featureName.includes('診斷')) {
    options.push({
      label: '手動輸入診斷資訊',
      action: {
        type: 'postback',
        data: JSON.stringify({
          action: 'manual_condition_input',
        }),
      },
    });
  }
  
  if (featureName.includes('週報') || featureName.includes('報告')) {
    options.push({
      label: '查看基本資訊',
      action: {
        type: 'postback',
        data: JSON.stringify({
          action: 'show_basic_info',
        }),
      },
    });
  }
  
  return options;
}

/**
 * Create fallback message with alternative options
 * @param {string} featureName - Name of the feature
 * @param {string} reason - Reason for unavailability
 * @param {Array<Object>} fallbackOptions - Array of fallback options
 * @returns {Object} Enhanced Flex Message with fallback options
 */
export function createFallbackMessageWithOptions(featureName, reason, fallbackOptions = []) {
  const baseMessage = createFallbackMessage(featureName, reason);
  
  // Add fallback options as buttons if provided
  if (fallbackOptions && Array.isArray(fallbackOptions) && fallbackOptions.length > 0) {
    // Ensure footer exists
    if (!baseMessage.contents.footer) {
      baseMessage.contents.footer = {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [],
        flex: 0,
      };
    }
    
    fallbackOptions.forEach(option => {
      baseMessage.contents.footer.contents.push({
        type: 'button',
        style: 'link',
        height: 'sm',
        action: option.action,
        label: option.label,
      });
    });
  }
  
  return baseMessage;
}

