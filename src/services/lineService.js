import { Client } from '@line/bot-sdk';
import dotenv from 'dotenv';
import {
  createWelcomeMessage,
  createSimplifiedWelcomeMessage,
  createWelcomeBackMessage,
  createPendingActionsMessage,
  createErrorMessage,
  createConditionSelectionMenu, 
  createLegalQueryMessage, 
  createLegalQueryPrompt,
  createTriggerSetupFormMessage,
  createTriggerConfirmationMessage,
  createTriggerStatusListMessage,
  createEthnicBackgroundSelectionMessage,
  createEthnicCustomPromptMessage,
  createReligiousGuidelinePromptMessage,
  createDetailedEthnicCustomsMessage,
  createLegacyRecordingMessage,
  createMediationResultMessage,
  createMediationPromptMessage,
  createWeeklyReportMessage,
  createSpeechInputMessage,
  createGatekeeperRegistrationMessage,
  createGatekeeperTOTPSetupMessage,
  createGatekeeperAuthenticationMessage,
  createGatekeeperAuthenticationSuccessMessage,
  createGatekeeperAuthenticationFailureMessage,
  createRoleBasedFollowUpMessage,
  createFhirAuthorizationPrompt,
} from '../utils/flexMessages.js';
import {
  createCulturalBackgroundSelectionMessage,
  createIndigenousEthnicitySelectionMessage,
  createNewImmigrantNationalitySelectionMessage,
  createCulturalResourcesListMessage,
  createCulturalResourceDetailMessage,
  createCulturalSuggestionsMessage,
} from '../utils/culturalFlexMessages.js';
import { logError, createUserFriendlyErrorMessage } from '../utils/logger.js';
import { getChannelAccessToken } from './tokenService.js';
import { sendLoadingAnimation } from '../utils/lineHelpers.js';
import { queryCondition, recognizeConditionIntent, queryRelatedLegalDocuments } from './clinicalConditionService.js';
import { queryVectorDB } from './ragService.js';
import { createTrigger, getUserTriggers, cancelTrigger, sendTriggerNow } from './triggerService.js';
import { 
  shouldShowPrompt, 
  generateProactivePrompt,
  incrementConversationTurnCount,
  handleEthnicPromptSkipped,
  handleEthnicPromptDismissed,
  recordPromptShown,
  recordEthnicBackgroundCompleted,
  checkConversationKeywords,
  checkFeatureUsage,
} from './proactivePromptService.js';
import { 
  getUserProfile, 
  upsertUserProfile 
} from './userProfileService.js';
import { 
  getCustomsForProfile 
} from './ethnicCustomsService.js';
import { 
  needsMediation,
  detectConflict 
} from './conflictDetectionService.js';
import { 
  analyzeMediationRequest 
} from './mediationService.js';
import { 
  generateWeeklyReport,
  getFamilyMembers
} from './weeklyReportService.js';
import { 
  initializeFhirClient
} from './fhirService.js';
import {
  isFhirServerAvailable,
  handleFhirRequiredFeature,
  createFallbackMessageWithOptions,
} from './fhirFallbackService.js';
import {
  getPatientIdByLineUserId
} from './userSessionService.js';
import {
  getConversationState,
  saveConversationState,
  moveToNextStep,
  completeConversationFlow,
  pauseConversationFlow,
  resumeConversationFlow,
  cancelConversationFlow,
  getUserActiveConversationStates,
} from './conversationStateService.js';
import { FlowTypes } from '../models/conversationState.js';
import {
  getUserState,
  setUserState,
  initializeUserState,
  getPendingActions,
} from './userStateService.js';
import { UserState } from '../models/userState.js';
import {
  createCommonQuickReply,
  createSkipAndPauseQuickReply,
  createYesNoQuickReply,
  createTriggerSetupQuickReply,
  createAfterConditionQueryQuickReply,
  addQuickReply,
} from '../utils/quickReplyUtils.js';
import {
  startMemoirFlow,
  submitMemoirAnswer,
  getMemoirById,
} from './memoirService.js';
import {
  startFuneralFlow,
  saveFuneralPreference,
  startDigitalLegacyFlow,
} from './legacyAssistantService.js';
import {
  getCulturalProfile,
  upsertCulturalProfile,
  getCulturalResources,
  getCulturalResourceById,
  createConsultationLog,
  getCulturalSuggestions,
} from './culturalService.js';
import {
  registerGatekeeper,
  getGatekeeperByLineUserId,
} from './gatekeeperService.js';
import {
  createMemoirQuestionCard,
  createFuneralStyleSelectionCard,
  createDigitalLegacyGuideCard,
  createMemoirPreviewCard,
} from '../utils/flexMessages.js';
import {
  ensureDefaultRichMenu,
  ensureUserRichMenu,
} from './richMenuService.js';
import {
  trackUserFollowed,
  trackUserUnfollowed,
  trackRoleSelected,
  trackFhirAuthStarted,
  trackFhirAuthCompleted,
  trackFeatureUsed,
} from './analyticsService.js';
import {
  getUserVariant,
  TestConfigs,
} from './abTestService.js';

// Reload environment variables to ensure latest values
dotenv.config({ override: true });

// Create a function to get LINE client with current access token
let clientInstance = null;

/**
 * Get LINE client instance with current access token
 * Automatically refreshes token if needed
 */
async function getClient() {
  try {
    const accessToken = await getChannelAccessToken();
    
    // Create new client instance if token changed or client doesn't exist
    if (!clientInstance || clientInstance.channelAccessToken !== accessToken) {
      clientInstance = new Client({
        channelAccessToken: accessToken,
      });
    }
    
    return clientInstance;
  } catch (error) {
    // Check if fallback is available
    const fallbackToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    const hasFallback = !!fallbackToken;
    
    // Only log as error if no fallback is available
    // Otherwise, it's expected behavior when JWT is not configured
    if (!hasFallback) {
      console.error('[GET_CLIENT] JWT token service failed and no fallback token available:', error.message);
      logError(error, {
        context: 'get_channel_access_token',
      });
      throw new Error('No valid channel access token available. JWT service failed and LINE_CHANNEL_ACCESS_TOKEN is not set.');
    }
    
    // JWT failed but fallback is available - this is expected when JWT is not configured
    // Only log warning once to reduce noise
    if (!getClient._fallbackLogged) {
      console.warn('[GET_CLIENT] JWT token service not available, using fallback token from LINE_CHANNEL_ACCESS_TOKEN');
      console.warn('[GET_CLIENT] JWT error (expected if not configured):', error.message.split('\n')[0]);
      getClient._fallbackLogged = true;
    }
    
    // Fallback to environment variable if token service fails
    // Always create new instance to ensure we use the fallback token
    clientInstance = new Client({
      channelAccessToken: fallbackToken,
    });
    return clientInstance;
  }
}

/**
 * Handle incoming webhook events from LINE
 * @param {Object} event - LINE webhook event
 */
export async function handleWebhook(event) {
  // Log all incoming events for debugging
  console.log('[HANDLE_WEBHOOK] Processing event:', {
    type: event.type,
    userId: event.source?.userId || 'unknown',
    hasReplyToken: !!event.replyToken,
    webhookEventId: event.webhookEventId || 'missing',
    timestamp: new Date().toISOString(),
  });
  
  try {
    if (event.type === 'message') {
      await handleMessage(event);
    } else if (event.type === 'follow') {
      await handleFollow(event);
    } else if (event.type === 'unfollow') {
      await handleUnfollow(event);
    } else if (event.type === 'postback') {
      console.log('[HANDLE_WEBHOOK] Routing to handlePostback:', {
        postbackData: event.postback?.data || 'missing',
        replyToken: event.replyToken ? 'present' : 'missing',
        userId: event.source?.userId || 'unknown',
      });
      await handlePostback(event);
      console.log('[HANDLE_WEBHOOK] handlePostback completed successfully');
    } else {
      console.warn('[HANDLE_WEBHOOK] Unhandled event type:', event.type);
    }
  } catch (error) {
    // Log error with structured format
    console.error('[HANDLE_WEBHOOK] Error processing event:', {
      error: error.message,
      stack: error.stack,
      eventType: event.type,
      postbackData: event.postback?.data || null,
      userId: event.source?.userId || null,
    });
    
    logError(error, {
      userId: event.source?.userId || null,
      eventType: event.type,
      messageType: event.message?.type || null,
      postbackData: event.postback?.data || null,
    });
    
    // Send user-friendly error message
    if (event.replyToken) {
      try {
        const client = await getClient();
        const userMessage = createUserFriendlyErrorMessage(error);
        await client.replyMessage(event.replyToken, createErrorMessage(userMessage));
      } catch (replyError) {
        // Log error sending reply message
        console.error('[HANDLE_WEBHOOK] Failed to send error reply:', {
          error: replyError.message,
          userId: event.source?.userId || null,
        });
        logError(replyError, {
          userId: event.source?.userId || null,
          context: 'failed_to_send_error_reply',
        });
      }
    }
  }
}

/**
 * Handle text messages from users
 */
async function handleMessage(event) {
  const { message, replyToken, source } = event;
  const client = await getClient();
  const userId = source.userId;
  
  if (message.type === 'text') {
    const userMessage = message.text.trim();
    
    // Handle "登入" command to initiate SMART on FHIR login
    if (userMessage === '登入' || userMessage === 'login') {
      const liffUrl = `https://liff.line.me/${process.env.LIFF_ID}`;
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '請點擊以下連結進行登入：',
        quickReply: {
          items: [
            {
              type: 'action',
              action: {
                type: 'uri',
                label: '🔐 開始登入',
                uri: liffUrl,
              },
            },
          ],
        },
      });
      return;
    }
    
    // Handle legal query keywords
    const legalKeywords = ['法律', '條文', '權利', '決策權', '預立醫療', '安寧', '緩和', '病人自主', '不施行', '心肺復甦'];
    const isLegalQuery = legalKeywords.some(keyword => userMessage.includes(keyword));
    
    if (isLegalQuery || userMessage === '查詢法律' || userMessage === '法律查詢' || userMessage === '查詢條文') {
      // Check if it's a legal query prompt
      if (userMessage === '查詢法律' || userMessage === '法律查詢' || userMessage === '查詢條文') {
        const legalPrompt = createLegalQueryPrompt();
        await client.replyMessage(replyToken, legalPrompt);
        return;
      }
      
      // Perform legal query
      try {
        // Phase 4.1: 追蹤功能使用事件
        trackFeatureUsed(source.userId, 'legal_query').catch(error => {
          logError(error, {
            userId: source.userId,
            context: 'track_feature_used_legal_query',
          });
        });
        
        // Show loading animation for RAG query (typically takes 2-5 seconds)
        await sendLoadingAnimation(source.userId);
        
        const results = await queryVectorDB(userMessage, {
          lawFilter: 'all',
          topK: 5,
          minSimilarity: 0.7,
        });
        
        const flexMessage = createLegalQueryMessage(results, userMessage);
        await client.replyMessage(replyToken, flexMessage);
        return;
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'legal_query',
          query: userMessage,
        });
        const userMessage_text = createUserFriendlyErrorMessage(error);
        await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
        return;
      }
    }
    
    // Handle clinical condition queries
    const conditionKeywords = [
      '臨床條件', '決策權力', '決策', '權利', '末期', '昏迷', 
      '植物人', '失智', '條件查詢', '查詢條件'
    ];
    
    if (conditionKeywords.some(keyword => userMessage.includes(keyword))) {
      // Try to recognize specific condition
      const conditionId = recognizeConditionIntent(userMessage);
      
      if (conditionId) {
        // Query specific condition
        try {
          // Phase 4.1: 追蹤功能使用事件
          trackFeatureUsed(source.userId, 'medical_consultation', { conditionId }).catch(error => {
            logError(error, {
              userId: source.userId,
              context: 'track_feature_used_medical_consultation',
            });
          });
          
          const result = await queryCondition(conditionId, null, false);
          // Add Quick Reply after condition query
          const messageWithQuickReply = addQuickReply(result.flexMessage, createAfterConditionQueryQuickReply());
          await client.replyMessage(replyToken, messageWithQuickReply);
          return;
        } catch (error) {
          logError(error, {
            userId: source.userId,
            context: 'condition_query',
            conditionId,
          });
          const userMessage_text = createUserFriendlyErrorMessage(error);
          await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
          return;
        }
      } else {
        // Show condition selection menu
        await client.replyMessage(replyToken, createConditionSelectionMenu());
        return;
      }
    }
    
    // Handle trigger-related keywords
    const triggerKeywords = ['設定觸發', '定時發送', '遺言觸發', '觸發設定', '查看觸發', '觸發列表', '取消觸發'];
    if (triggerKeywords.some(keyword => userMessage.includes(keyword))) {
      if (userMessage.includes('設定觸發') || userMessage.includes('定時發送') || userMessage.includes('遺言觸發')) {
        // Start trigger setup flow
        await saveConversationState(source.userId, FlowTypes.TRIGGER_SETUP, 0, {
          recordingId: null,
          triggerDate: null,
          recipientIds: [],
        }, 'active');
        const messageWithQuickReply = addQuickReply(createTriggerSetupFormMessage(), createTriggerSetupQuickReply());
        await client.replyMessage(replyToken, messageWithQuickReply);
        return;
      } else if (userMessage.includes('查看觸發') || userMessage.includes('觸發列表')) {
        try {
          const triggers = await getUserTriggers(source.userId);
          const message = createTriggerStatusListMessage(triggers);
          const messageWithQuickReply = addQuickReply(message, createTriggerSetupQuickReply());
          await client.replyMessage(replyToken, messageWithQuickReply);
          return;
        } catch (error) {
          logError(error, {
            userId: source.userId,
            context: 'get_user_triggers',
          });
          const userMessage_text = createUserFriendlyErrorMessage(error);
          await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
          return;
        }
      }
    }
    
    // Handle weekly report keywords
    const weeklyReportKeywords = ['週報', '週報', '本週狀況', '疼痛', '心情', '週報查詢', '查詢週報'];
    if (weeklyReportKeywords.some(keyword => userMessage.includes(keyword))) {
      try {
        const userId = source.userId;
        
        // Get patient ID from user session
        const patientId = getPatientIdByLineUserId(userId);
        
        if (!patientId) {
          // User hasn't logged in yet, prompt them to login
          const liffUrl = `https://liff.line.me/${process.env.LIFF_ID}`;
          await client.replyMessage(replyToken, {
            type: 'text',
            text: '週報功能需要您先登入並連結病患資料。🤍\n\n請點擊下方按鈕完成身份驗證，然後再查詢週報。',
            quickReply: {
              items: [
                {
                  type: 'action',
                  action: {
                    type: 'uri',
                    label: '🔐 開始登入',
                    uri: liffUrl,
                  },
                },
              ],
            },
          });
          return;
        }
        
        // Phase 2.3: Check if FHIR is available before attempting to use it
        const fhirCheck = await handleFhirRequiredFeature(source.userId, '生成週報');
        
        if (!fhirCheck.available) {
          // Send fallback message
          const fallbackMessage = createFallbackMessageWithOptions(
            '生成週報',
            fhirCheck.reason,
            fhirCheck.fallbackOptions
          );
          await client.replyMessage(replyToken, fallbackMessage);
          return;
        }
        
        // Initialize FHIR client and generate weekly report
        const fhirServerUrl = process.env.FHIR_SERVER_URL;
        const fhirClientId = process.env.FHIR_CLIENT_ID;
        
        if (!fhirServerUrl || !fhirClientId) {
          throw new Error('FHIR server configuration missing');
        }
        
        const fhirClient = await initializeFhirClient(
          fhirServerUrl,
          fhirClientId,
          `${process.env.APP_URL || 'https://taiwancares.com'}/liff/fhir-auth.html`
        );
        
        // Show loading animation for weekly report generation (typically takes 3-8 seconds)
        await sendLoadingAnimation(source.userId);
        
        // Phase 4.1: 追蹤功能使用事件
        trackFeatureUsed(userId, 'weekly_report', { patientId }).catch(error => {
          logError(error, {
            userId,
            context: 'track_feature_used_weekly_report',
          });
        });
        
        // Generate weekly report
        const report = await generateWeeklyReport(fhirClient, patientId);
        const flexMessage = createWeeklyReportMessage(report);
        
        // Send weekly report to user
        await client.replyMessage(replyToken, flexMessage);
        return;
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'generate_weekly_report',
        });
        const userMessage_text = createUserFriendlyErrorMessage(error, '抱歉，生成週報時發生錯誤。🤍\n\n請稍後再試，或聯繫醫療團隊尋求協助。');
        await client.replyMessage(replyToken, addQuickReply({
          type: 'text',
          text: userMessage_text,
        }, [
          {
            type: 'action',
            action: {
              type: 'message',
              label: '🔄 重試',
              text: '週報',
            },
          },
          {
            type: 'action',
            action: {
              type: 'message',
              label: '👤 聯絡社工',
              text: '聯絡社工',
            },
          },
          ...createCommonQuickReply().slice(0, 2), // Add first 2 common options
        ]));
        return;
      }
    }
    
    // Handle legacy recording keywords
    const legacyKeywords = ['遺言', '錄製', '錄音', '錄影', '道別', '永恆', '遺言錄製'];
    if (legacyKeywords.some(keyword => userMessage.includes(keyword))) {
      // Use separate LIFF ID for legacy recording, or fallback to main LIFF ID
      const legacyLiffId = process.env.LIFF_ID_LEGACY_RECORDING || process.env.LIFF_ID;
      if (!legacyLiffId) {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '抱歉，遺言錄製功能暫時無法使用。🤍\n\n請聯繫客服或稍後再試。',
        });
        return;
      }
      // LIFF URL format - LINE will redirect to the endpoint configured in LINE Console
      const liffUrl = `https://liff.line.me/${legacyLiffId}`;
      const legacyMessage = createLegacyRecordingMessage(liffUrl);
      await client.replyMessage(replyToken, legacyMessage);
      return;
    }
    
    // Handle gatekeeper-related keywords
    const gatekeeperKeywords = ['守門人', 'gatekeeper', '註冊守門人', '守門人註冊', '守門人認證', '解鎖遺言'];
    if (gatekeeperKeywords.some(keyword => userMessage.includes(keyword))) {
      const userId = source.userId;
      
      if (userMessage.includes('註冊') || userMessage.includes('註冊守門人') || userMessage === '守門人註冊') {
        // Check if user is already a gatekeeper
        const existingGatekeeper = getGatekeeperByLineUserId(userId);
        
        if (existingGatekeeper) {
          await client.replyMessage(replyToken, {
            type: 'text',
            text: '您已經是註冊的守門人。\n\n如需設定 TOTP 雙重驗證，請輸入「設定 TOTP」或「TOTP 設定」。',
          });
          return;
        }
        
        // Start gatekeeper registration flow
        try {
          // Get patient ID from user session (if available)
          const patientId = getPatientIdByLineUserId(userId) || `patient_${userId}`;
          
          // Register gatekeeper
          const result = await registerGatekeeper(patientId, userId);
          
          // Send registration success message with TOTP setup link
          const liffUrl = `${process.env.APP_URL || 'https://taiwancares.com'}${result.totpSetupUrl}`;
          const registrationMessage = createGatekeeperRegistrationMessage(liffUrl);
          await client.replyMessage(replyToken, registrationMessage);
          
          // Also send TOTP setup instructions
          await client.pushMessage(userId, {
            type: 'text',
            text: '📱 請點擊上方按鈕或使用以下連結設定 TOTP 雙重驗證：\n\n' + liffUrl,
          });
          return;
        } catch (error) {
          logError(error, {
            userId: userId,
            context: 'gatekeeper_registration',
          });
          
          if (error.message === '守門人已註冊') {
            await client.replyMessage(replyToken, {
              type: 'text',
              text: '您已經是註冊的守門人。如需重新設定，請聯繫系統管理員。',
            });
          } else {
            const userMessage_text = createUserFriendlyErrorMessage(error);
            await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
          }
          return;
        }
      } else if (userMessage.includes('認證') || userMessage.includes('解鎖') || userMessage === '守門人認證') {
        // Check if user is a gatekeeper
        const gatekeeper = getGatekeeperByLineUserId(userId);
        
        if (!gatekeeper) {
          await client.replyMessage(replyToken, {
            type: 'text',
            text: '您尚未註冊為守門人。\n\n請先輸入「守門人註冊」來完成註冊。',
          });
          return;
        }
        
        // Start authentication flow - ask for legacy ID
        await saveConversationState(userId, FlowTypes.GATEKEEPER_AUTHENTICATION, 0, {
          legacyId: null,
          totpCode: null,
        }, 'active');
        
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '請輸入要解鎖的遺言 ID（recording ID）：\n\n格式：rec_xxxxxxxx',
        });
        return;
      } else if (userMessage.includes('說明') || userMessage === '守門人說明') {
        // Show gatekeeper information
        const liffUrl = `${process.env.APP_URL || 'https://taiwancares.com'}/api/security/totp/setup?userId=${userId}`;
        const infoMessage = createGatekeeperRegistrationMessage(liffUrl);
        await client.replyMessage(replyToken, infoMessage);
        return;
      }
    }
    
    // Handle TOTP setup keywords
    const totpKeywords = ['設定 TOTP', 'TOTP 設定', '雙重驗證', '2FA'];
    if (totpKeywords.some(keyword => userMessage.includes(keyword))) {
      const userId = source.userId;
      const gatekeeper = getGatekeeperByLineUserId(userId);
      
      if (!gatekeeper) {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '您尚未註冊為守門人。\n\n請先輸入「守門人註冊」來完成註冊。',
        });
        return;
      }
      
      // Redirect to TOTP setup LIFF
      const liffUrl = `${process.env.APP_URL || 'https://taiwancares.com'}/api/security/totp/setup?userId=${userId}`;
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '請點擊以下連結設定 TOTP 雙重驗證：',
        quickReply: {
          items: [
            {
              type: 'action',
              action: {
                type: 'uri',
                label: '🔐 設定 TOTP',
                uri: liffUrl,
              },
            },
          ],
        },
      });
      return;
    }
    
    // Handle gatekeeper registration/TOTP setup verification flow
    const gatekeeperRegState = await getConversationState(userId, FlowTypes.GATEKEEPER_REGISTRATION);
    if (gatekeeperRegState && gatekeeperRegState.status === 'active') {
      if (gatekeeperRegState.stateData.action === 'verify_totp_setup') {
        // User is providing TOTP code to verify setup
        const totpCode = userMessage.trim();
        if (!/^\d{6}$/.test(totpCode)) {
          await client.replyMessage(replyToken, {
            type: 'text',
            text: '驗證碼格式錯誤。請輸入 6 位數驗證碼。',
          });
          return;
        }
        
        try {
          const { verifyToken, decryptSecret, parseEncryptedSecretFromStorage } = await import('./totpService.js');
          const { getDatabase } = await import('../database/db.js');
          
          const db = getDatabase();
          const gatekeeper = db.prepare(`
            SELECT id, totp_secret, is_active FROM gatekeepers WHERE user_id = ? OR line_user_id = ?
          `).get(userId, userId);
          
          if (!gatekeeper || gatekeeper.is_active !== 1) {
            await client.replyMessage(replyToken, {
              type: 'text',
              text: '找不到守門人記錄或已停用。',
            });
            return;
          }
          
          // Parse and decrypt secret
          const encryptedParts = parseEncryptedSecretFromStorage(gatekeeper.totp_secret);
          const secret = await decryptSecret(
            encryptedParts.encryptedData,
            encryptedParts.iv,
            encryptedParts.tag,
            encryptedParts.checksum
          );
          
          // Verify TOTP
          const isValid = verifyToken(secret, totpCode);
          
          if (isValid) {
            // Log verification
            db.prepare(`
              INSERT INTO gatekeeper_auth_logs (
                gatekeeper_id, action, auth_method, auth_status, success
              ) VALUES (?, ?, ?, ?, ?)
            `).run(
              gatekeeper.id,
              'verify',
              'totp',
              'success',
              1
            );
            
            await client.replyMessage(replyToken, {
              type: 'text',
              text: '✅ TOTP 設定驗證成功！\n\n您現在可以使用雙重驗證來解鎖遺言。\n\n輸入「守門人認證」即可開始解鎖流程。',
            });
            
            // Complete registration flow
            await completeConversationFlow(userId, FlowTypes.GATEKEEPER_REGISTRATION);
          } else {
            // Log failed verification
            db.prepare(`
              INSERT INTO gatekeeper_auth_logs (
                gatekeeper_id, action, auth_method, auth_status, success, error_message
              ) VALUES (?, ?, ?, ?, ?, ?)
            `).run(
              gatekeeper.id,
              'verify',
              'totp',
              'failed',
              0,
              'Invalid TOTP code'
            );
            
            await client.replyMessage(replyToken, {
              type: 'text',
              text: '❌ 驗證碼錯誤。\n\n請確認：\n• 驗證碼是否正確（6 位數）\n• 手機時間是否正確\n• 驗證碼是否在有效時間內（30 秒）\n\n請重新輸入驗證碼：',
            });
          }
          return;
        } catch (error) {
          logError(error, {
            userId: userId,
            context: 'gatekeeper_totp_setup_verification',
          });
          await client.replyMessage(replyToken, {
            type: 'text',
            text: '驗證過程中發生錯誤，請稍後再試。',
          });
          return;
        }
      }
    }
    
    // Handle gatekeeper authentication flow (checking for legacy ID input)
    const gatekeeperAuthState = await getConversationState(userId, FlowTypes.GATEKEEPER_AUTHENTICATION);
    if (gatekeeperAuthState && gatekeeperAuthState.status === 'active') {
      if (gatekeeperAuthState.currentStep === 0 && !gatekeeperAuthState.stateData.legacyId) {
        // User is providing legacy ID
        if (userMessage.startsWith('rec_')) {
          const legacyId = userMessage.trim();
          await saveConversationState(userId, FlowTypes.GATEKEEPER_AUTHENTICATION, 1, {
            legacyId: legacyId,
            totpCode: null,
          }, 'active');
          
          const authMessage = createGatekeeperAuthenticationMessage(legacyId);
          await client.replyMessage(replyToken, authMessage);
          return;
        } else {
          await client.replyMessage(replyToken, {
            type: 'text',
            text: '遺言 ID 格式錯誤。請輸入正確的格式：rec_xxxxxxxx\n\n或輸入「取消」來取消認證流程。',
          });
          return;
        }
      } else if (gatekeeperAuthState.currentStep === 1 && !gatekeeperAuthState.stateData.totpCode) {
        // User is providing TOTP code
        const totpCode = userMessage.trim();
        if (!/^\d{6}$/.test(totpCode)) {
          await client.replyMessage(replyToken, {
            type: 'text',
            text: '驗證碼格式錯誤。請輸入 6 位數驗證碼。',
          });
          return;
        }
        
        try {
          // Import security service to verify TOTP
          const { verifyTOTP } = await import('../routes/security.js');
          
          // Call TOTP verification directly
          // Note: We need to use the security route's logic, but we'll call the service directly
          const { verifyToken, decryptSecret, parseEncryptedSecretFromStorage } = await import('./totpService.js');
          const { getDatabase } = await import('../database/db.js');
          
          const db = getDatabase();
          const gatekeeper = db.prepare(`
            SELECT id, totp_secret, is_active FROM gatekeepers WHERE user_id = ? OR line_user_id = ?
          `).get(userId, userId);
          
          if (!gatekeeper || gatekeeper.is_active !== 1) {
            const failureMessage = createGatekeeperAuthenticationFailureMessage('找不到守門人記錄或已停用');
            await client.replyMessage(replyToken, failureMessage);
            return;
          }
          
          // Parse and decrypt secret
          const encryptedParts = parseEncryptedSecretFromStorage(gatekeeper.totp_secret);
          const secret = await decryptSecret(
            encryptedParts.encryptedData,
            encryptedParts.iv,
            encryptedParts.tag,
            encryptedParts.checksum
          );
          
          // Verify TOTP
          const isValid = verifyToken(secret, totpCode);
          
          if (isValid) {
            // Log successful authentication
            db.prepare(`
              INSERT INTO gatekeeper_auth_logs (
                gatekeeper_id, recording_id, action, auth_method, auth_status, success, ip_address
              ) VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(
              gatekeeper.id,
              gatekeeperAuthState.stateData.legacyId,
              'unlock',
              'totp',
              'success',
              1,
              '127.0.0.1' // In production, get from request
            );
            
            // Authentication successful
            const legacyUrl = `${process.env.APP_URL || 'http://localhost:3000'}/api/legacy/${gatekeeperAuthState.stateData.legacyId}`;
            const successMessage = createGatekeeperAuthenticationSuccessMessage(legacyUrl);
            await client.replyMessage(replyToken, successMessage);
            
            // Complete conversation flow
            await completeConversationFlow(userId, FlowTypes.GATEKEEPER_AUTHENTICATION);
          } else {
            // Log failed authentication
            db.prepare(`
              INSERT INTO gatekeeper_auth_logs (
                gatekeeper_id, recording_id, action, auth_method, auth_status, success, error_message, ip_address
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              gatekeeper.id,
              gatekeeperAuthState.stateData.legacyId,
              'unlock',
              'totp',
              'failed',
              0,
              'Invalid TOTP code',
              '127.0.0.1'
            );
            
            // Authentication failed
            const failureMessage = createGatekeeperAuthenticationFailureMessage('驗證碼錯誤');
            await client.replyMessage(replyToken, failureMessage);
          }
          return;
        } catch (error) {
          logError(error, {
            userId: userId,
            context: 'gatekeeper_authentication',
            legacyId: gatekeeperAuthState.stateData.legacyId,
          });
          const failureMessage = createGatekeeperAuthenticationFailureMessage('認證過程中發生錯誤');
          await client.replyMessage(replyToken, failureMessage);
          return;
        }
      }
    }
    
    // Handle mediation/conflict detection
    // Check if user needs mediation assistance
    if (needsMediation(userMessage) || userMessage.includes('需要調解') || userMessage.includes('意見分歧')) {
      try {
        const userId = source.userId;
        // Get patient ID from user session
        const patientId = getPatientIdByLineUserId(userId);
        
        // Initialize FHIR client if patient ID is available
        let fhirClient = null;
        if (patientId) {
          const fhirServerUrl = process.env.FHIR_SERVER_URL;
          const fhirClientId = process.env.FHIR_CLIENT_ID;
          if (fhirServerUrl && fhirClientId) {
            try {
              fhirClient = await initializeFhirClient(
                fhirServerUrl,
                fhirClientId,
                `${process.env.APP_URL || 'https://taiwancares.com'}/liff`
              );
            } catch (fhirError) {
              console.warn('Failed to initialize FHIR client for mediation:', fhirError);
              // Continue without FHIR client
            }
          }
        }
        
        // Show loading animation for mediation analysis (typically takes 3-10 seconds)
        await sendLoadingAnimation(userId);
        
        // Analyze mediation request
        const result = await analyzeMediationRequest(userId, userMessage, patientId, fhirClient);
        
        if (result.status === 'conflict_detected' && result.mediationResult) {
          const flexMessage = createMediationResultMessage(result.mediationResult, result.mediationId, result.patientId || patientId);
          await client.replyMessage(replyToken, flexMessage);
          return;
        } else {
          // Show mediation prompt if conflict not clearly detected
          await client.replyMessage(replyToken, createMediationPromptMessage());
          return;
        }
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'mediation_request',
        });
        const userMessage_text = createUserFriendlyErrorMessage(error);
        await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
        return;
      }
    }
    
    // Handle cultural consultation keywords
    const culturalKeywords = [
      '文化諮詢', '文化背景', '文化資源', '文化建議', '文化敏感', 
      '原住民諮詢', '新住民支援', '文化轉介'
    ];
    const isCulturalQuery = culturalKeywords.some(keyword => userMessage.includes(keyword));
    
    if (isCulturalQuery || userMessage === '文化諮詢' || userMessage === '文化資源' || userMessage === '文化背景') {
      try {
        const userId = source.userId;
        
        // Check if user has cultural profile
        const profile = getCulturalProfile(userId);
        
        if (!profile) {
          // Show cultural background selection
          await client.replyMessage(replyToken, createCulturalBackgroundSelectionMessage());
          return;
        }
        
        // Show cultural resources
        const filter = { targetCulture: profile.ethnicity };
        const resources = getCulturalResources(filter);
        const message = createCulturalResourcesListMessage(resources);
        await client.replyMessage(replyToken, message);
        return;
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'cultural_consultation_query',
          query: userMessage,
        });
        const userMessage_text = createUserFriendlyErrorMessage(error);
        await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
        return;
      }
    }
    
    // Phase 3.1: Increment conversation turn count for all messages (before checking prompts)
    const turnCount = await incrementConversationTurnCount(userId);
    
    // Phase 3.1: Check if we should show ethnic background prompt based on keywords, feature usage, or turn count
    const profile = getUserProfile(userId);
    
    if (!profile && await shouldShowPrompt(userId, null, userMessage)) {
      // Record that we're showing the prompt
      await recordPromptShown(userId);
      // Show ethnic background selection message
      await client.replyMessage(replyToken, createEthnicBackgroundSelectionMessage());
      return;
    }
    
    // Handle ethnic/funeral customs queries
    const ethnicKeywords = [
      '族群', '原住民', '新住民', '客家', '閩南', '喪葬', '習俗', 
      '傳統', '文化', '身後事', '喪禮', '葬禮'
    ];
    
    if (ethnicKeywords.some(keyword => userMessage.includes(keyword))) {
      const profile = getUserProfile(userId);
      
      if (!profile) {
        // Ask user to set up profile first
        await recordPromptShown(userId);
        await client.replyMessage(replyToken, createEthnicBackgroundSelectionMessage());
        return;
      }
      
      // Show customs for user's profile
      try {
        const customsData = getCustomsForProfile(profile);
        const flexMessage = createDetailedEthnicCustomsMessage(customsData);
        await client.replyMessage(replyToken, flexMessage);
        
        // Check if we should show proactive prompt (legacy logic)
        if (await shouldShowPrompt(userId, 'funeral_query')) {
          setTimeout(async () => {
            try {
              const prompt = generateProactivePrompt(userId, 'ethnic_custom', 'funeral_query');
              if (prompt) {
                await client.pushMessage(userId, createEthnicCustomPromptMessage(prompt, customsData));
              }
            } catch (error) {
              console.error('Error sending proactive prompt:', error);
            }
          }, 1000);
        }
        return;
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'ethnic_customs_query',
        });
        const userMessage_text = createUserFriendlyErrorMessage(error);
        await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
        return;
      }
    }
    
    // Try to parse trigger setup from text (format: recordingId, date, recipients)
    // This is a simple parser - in production, you might want a more sophisticated state machine
    const lines = userMessage.split('\n').map(l => l.trim()).filter(l => l);
    if (lines.length >= 3 && lines[0].startsWith('rec_')) {
      try {
        const recordingId = lines[0];
        const triggerDateStr = lines[1];
        const recipientIds = lines[2].split(',').map(id => id.trim()).filter(id => id);
        
        // Parse date (format: YYYY-MM-DD HH:mm)
        const [datePart, timePart] = triggerDateStr.split(' ');
        const [year, month, day] = datePart.split('-');
        const [hours, minutes] = (timePart || '00:00').split(':');
        const triggerDate = new Date(
          parseInt(year),
          parseInt(month) - 1,
          parseInt(day),
          parseInt(hours || 0),
          parseInt(minutes || 0)
        );
        
        if (isNaN(triggerDate.getTime())) {
          throw new Error('日期格式錯誤');
        }
        
        const trigger = await createTrigger(source.userId, {
          recordingId,
          triggerDate: triggerDate.toISOString(),
          recipientIds
        });
        
        const confirmationMessage = createTriggerConfirmationMessage(trigger);
        await client.replyMessage(replyToken, confirmationMessage);
        return;
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'create_trigger',
        });
        const userMessage_text = createUserFriendlyErrorMessage(error, '設定觸發失敗，請檢查格式是否正確。');
        await client.replyMessage(replyToken, {
          type: 'text',
          text: `❌ ${userMessage_text}`,
        });
        return;
      }
    }
    
    // Check for paused conversation flows
    const activeStates = await getUserActiveConversationStates(source.userId);
    if (activeStates.length > 0 && (userMessage === '繼續' || userMessage === '稍後繼續' || userMessage.includes('繼續'))) {
      // Resume the most recently updated paused flow
      const pausedFlow = activeStates.find(s => s.status === 'paused') || activeStates[0];
      try {
        await resumeConversationFlow(source.userId, pausedFlow.flowType);
        await client.replyMessage(replyToken, {
          type: 'text',
          text: `已恢復您的 ${pausedFlow.flowType} 流程，讓我們繼續完成。🤍`,
          quickReply: {
            items: createSkipAndPauseQuickReply(),
          },
        });
        return;
      } catch (error) {
        console.error('Error resuming conversation flow:', error);
      }
    }
    
    // Handle skip and pause commands
    if (userMessage === '跳過' || userMessage === '稍後繼續' || userMessage === '取消') {
      // Check if user has active conversation states
      if (activeStates.length > 0) {
        const activeFlow = activeStates[0];
        if (userMessage === '稍後繼續' || userMessage === '取消') {
          await pauseConversationFlow(source.userId, activeFlow.flowType);
          await client.replyMessage(replyToken, {
            type: 'text',
            text: '已為您暫存進度，輸入「繼續」即可繼續完成。🤍\n\n您也可以使用以下功能：',
            quickReply: {
              items: createCommonQuickReply(),
            },
          });
          return;
        } else if (userMessage === '跳過') {
          // Skip current step (move to next)
          try {
            await moveToNextStep(source.userId, activeFlow.flowType);
            // Continue with flow logic (would need flow-specific handling)
            await client.replyMessage(replyToken, {
              type: 'text',
              text: '已跳過此步驟。🤍',
              quickReply: {
                items: createSkipAndPauseQuickReply(),
              },
            });
            return;
          } catch (error) {
            console.error('Error skipping step:', error);
          }
        }
      }
    }
    
    // Check for active conversation flows first (memoir, funeral, digital legacy)
    const activeMemoirState = await getConversationState(source.userId, FlowTypes.MEMOIR);

    // Handle active memoir flow
    if (activeMemoirState && activeMemoirState.status === 'active') {
      try {
        const { memoirId, questions, currentQuestionIndex, answers } = activeMemoirState.stateData;
        const currentQuestion = questions[currentQuestionIndex];
        
        if (currentQuestion) {
          // Submit answer
          const result = await submitMemoirAnswer(
            source.userId,
            memoirId,
            currentQuestion.id,
            userMessage
          );
          
          if (result.isComplete) {
            // Memoir completed
            const memoir = await getMemoirById(memoirId);
            await client.replyMessage(replyToken, {
              type: 'text',
              text: '✅ 您的回憶錄已完成！我們已為您整理成文字記錄。'
            });
            await client.pushMessage(source.userId, createMemoirPreviewCard(memoir));
          } else {
            // Show next question
            await client.replyMessage(replyToken, createMemoirQuestionCard(
              result.nextQuestion,
              currentQuestionIndex + 1,
              questions.length
            ));
          }
          return;
        }
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'memoir_flow',
        });
        await client.replyMessage(replyToken, createErrorMessage('處理回憶錄答案時發生錯誤，請稍後再試。'));
        return;
      }
    }

    // Handle memoir keywords
    const memoirKeywords = ['回憶錄', '人生故事', '想說的話', '珍貴回憶', '人生回憶'];
    if (memoirKeywords.some(keyword => userMessage.includes(keyword)) || userMessage === '回憶錄') {
      try {
        const result = await startMemoirFlow(source.userId);
        // Get total questions count from the state
        const memoirState = await getConversationState(source.userId, FlowTypes.MEMOIR);
        const totalQuestions = memoirState?.stateData?.questions?.length || 8;
        await client.replyMessage(replyToken, createMemoirQuestionCard(
          result.firstQuestion,
          0,
          totalQuestions
        ));
        return;
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'start_memoir',
        });
        await client.replyMessage(replyToken, createErrorMessage('啟動回憶錄流程時發生錯誤，請稍後再試。'));
        return;
      }
    }

    // Handle funeral keywords
    const funeralKeywords = ['告別式', '葬禮', '身後事', '告別', '喪禮'];
    if (funeralKeywords.some(keyword => userMessage.includes(keyword)) || userMessage === '告別式') {
      try {
        const result = await startFuneralFlow(source.userId);
        const funeralCard = createFuneralStyleSelectionCard(result.styles);
      await client.replyMessage(replyToken, {
        ...funeralCard,
        quickReply: {
          items: [
            {
              type: 'action',
              action: {
                type: 'message',
                label: '❓ 需要協助',
                text: '告別式說明',
              },
            },
            {
              type: 'action',
              action: {
                type: 'message',
                label: '🏠 返回主選單',
                text: '主選單',
              },
            },
          ],
        },
      });
        return;
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'start_funeral',
        });
        await client.replyMessage(replyToken, createErrorMessage('啟動告別式流程時發生錯誤，請稍後再試。'));
        return;
      }
    }

    // Handle digital legacy keywords
    const digitalLegacyKeywords = ['社群帳號', 'Facebook', 'LINE', 'Instagram', '數位遺產', '帳號遺產'];
    if (digitalLegacyKeywords.some(keyword => userMessage.includes(keyword)) || userMessage === '數位遺產') {
      try {
        const result = await startDigitalLegacyFlow(source.userId);
        await client.replyMessage(replyToken, createDigitalLegacyGuideCard(
          result.platforms,
          result.actionPreferences
        ));
        return;
      } catch (error) {
        logError(error, {
          userId: source.userId,
          context: 'start_digital_legacy',
        });
        await client.replyMessage(replyToken, createErrorMessage('啟動數位遺產流程時發生錯誤，請稍後再試。'));
        return;
      }
    }

    // Default response with Quick Reply
    await client.replyMessage(replyToken, addQuickReply({
      type: 'text',
      text: '您好，我是安寧照護陪伴機器人。🕊️\n\n我可以協助您：\n• 查看醫療資訊\n• 了解臨終照護\n• 查詢臨床條件決策權力\n• 查詢族群喪葬習俗\n• 錄製遺言\n• 設定遺言定時觸發\n• 查詢週報\n• 中立調解協助\n\n請選擇下方選項開始使用，或直接輸入您的需求。🤍',
    }, createCommonQuickReply()));
  }
}

/**
 * Check if user is a returning user (has existing state)
 * 檢查用戶是否為回歸用戶
 * 
 * @param {string} userId - LINE User ID
 * @returns {Promise<boolean>} True if user is returning, false if new user
 */
async function isReturningUser(userId) {
  try {
    const state = await getUserState(userId);
    return state !== null;
  } catch (error) {
    logError(error, {
      userId,
      context: 'check_returning_user',
    });
    // On error, treat as new user to be safe
    return false;
  }
}

/**
 * Handle welcome back flow for returning users
 * 處理回歸用戶的歡迎回來流程
 * 
 * @param {string} userId - LINE User ID
 * @param {string} replyToken - LINE reply token
 * @returns {Promise<void>}
 */
async function handleWelcomeBack(userId, replyToken) {
  const client = await getClient();
  
  try {
    // Send welcome back message
    await client.replyMessage(replyToken, createWelcomeBackMessage(userId));
    
    // Check for pending actions
    const pendingActions = await getPendingActions(userId);
    
    if (pendingActions && pendingActions.length > 0) {
      // Send pending actions message after a short delay
      setTimeout(async () => {
        try {
          const pendingMessage = createPendingActionsMessage(pendingActions);
          if (pendingMessage) {
            await client.pushMessage(userId, pendingMessage);
          }
        } catch (error) {
          logError(error, {
            userId,
            context: 'send_pending_actions',
            pendingActions,
          });
          // Don't fail the whole flow if pending actions message fails
        }
      }, 1500); // 1.5 second delay to avoid overwhelming user
    }
  } catch (error) {
    logError(error, {
      userId,
      context: 'handle_welcome_back',
    });
    
    // Fallback: send a simple welcome back text message
    try {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '🕊️ 歡迎回來！很高興再次見到您。\n\n請告訴我您需要什麼協助。🤍',
      });
    } catch (fallbackError) {
      logError(fallbackError, {
        userId,
        context: 'handle_welcome_back_fallback',
      });
    }
  }
}

/**
 * Handle when user follows the LINE account
 */
async function handleFollow(event) {
  const { replyToken, source } = event;
  const client = await getClient();
  const userId = source.userId;
  
  try {
    // Phase 4.1: 追蹤用戶加好友事件
    trackUserFollowed(userId).catch(error => {
      logError(error, {
        userId,
        context: 'track_user_followed',
      });
    });
    
    // Phase 1.4: 檢查是否為回歸用戶
    const isReturning = await isReturningUser(userId);
    
    if (isReturning) {
      // 回歸用戶：發送「歡迎回來」訊息
      await handleWelcomeBack(userId, replyToken);
    } else {
      // 新用戶：發送歡迎訊息（Phase 4.3: A/B 測試整合）
      // 根據 A/B 測試變體選擇訊息版本
      let welcomeMessage;
      try {
        const variant = await getUserVariant(userId, TestConfigs.WELCOME_MESSAGE_LENGTH.name);
        if (variant === 'B') {
          // B 組：詳細版本（使用原有 createSimplifiedWelcomeMessage，未來可擴展為更詳細版本）
          welcomeMessage = createSimplifiedWelcomeMessage();
        } else {
          // A 組：簡短版本（預設）
          welcomeMessage = createSimplifiedWelcomeMessage();
        }
      } catch (abError) {
        // A/B 測試失敗時使用預設版本
        logError(abError, {
          userId,
          context: 'ab_test_welcome_message',
        });
        welcomeMessage = createSimplifiedWelcomeMessage();
      }
      
      await client.replyMessage(replyToken, welcomeMessage);
      
      // 初始化用戶狀態
      try {
        await initializeUserState(userId);
      } catch (stateError) {
        logError(stateError, {
          userId,
          context: 'initialize_user_state_on_follow',
        });
        // Continue even if state initialization fails
      }
    }
    
    // Phase 1.5.1: 確保用戶的 Rich Menu 已設置（使用 Per-User Rich Menu）
    // 根據官方文件，per-user rich menu 的顯示優先級高於預設 rich menu
    // 在背景執行，不阻塞歡迎訊息
    ensureUserRichMenu(userId).catch(error => {
      logError(error, {
        userId,
        context: 'ensure_user_rich_menu_on_follow',
      });
      // 不影響用戶體驗，僅記錄錯誤
      // 如果 per-user rich menu 設置失敗，fallback 到預設 rich menu
      ensureDefaultRichMenu().catch(fallbackError => {
        logError(fallbackError, {
          userId,
          context: 'ensure_default_rich_menu_fallback',
        });
      });
    });
    
    // Phase 3: 族群背景詢問時機將重新設計
    // 暫時移除加好友後立即詢問族群背景的邏輯
    // 將改為在適當時機（關鍵字觸發、功能使用等）才詢問
    // 
    // 舊邏輯（已移除）:
    // if (shouldShowPrompt(userId, 'first_use')) {
    //   setTimeout(async () => {
    //     const prompt = generateProactivePrompt(userId, 'ethnic_custom', 'first_use');
    //     if (prompt && prompt.actionType === 'ask_ethnic_background') {
    //       await client.pushMessage(userId, createEthnicBackgroundSelectionMessage());
    //     }
    //   }, 2000);
    // }
  } catch (error) {
    logError(error, {
      userId: source?.userId || null,
      context: 'handle_follow',
    });
    
    // Fallback: send a simple welcome message
    try {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '🕊️ 歡迎使用安寧照護陪伴機器人。\n\n我是您的陪伴助手，隨時準備協助您。🤍',
      });
    } catch (fallbackError) {
      logError(fallbackError, {
        userId: source?.userId || null,
        context: 'handle_follow_fallback',
      });
    }
  }
}

/**
 * Handle when user unfollows the LINE account
 */
async function handleUnfollow(event) {
  const userId = event.source.userId;
  console.log(`User ${userId} unfollowed`);
  
  // Phase 4.1: 追蹤用戶取消好友事件
  trackUserUnfollowed(userId).catch(error => {
    logError(error, {
      userId,
      context: 'track_user_unfollowed',
    });
  });
  
  // Clean up user data if needed (respecting PDPA)
}

/**
 * Handle role selection after user chooses their role
 * 處理角色選擇邏輯
 * 
 * @param {string} userId - LINE User ID
 * @param {string} role - 角色類型: 'patient' | 'caregiver' | 'social_worker' | 'just_browsing'
 * @returns {Promise<void>}
 */
async function handleRoleSelection(userId, role) {
  const client = await getClient();
  
  // 驗證角色參數
  const validRoles = ['patient', 'caregiver', 'social_worker', 'just_browsing'];
  if (!validRoles.includes(role)) {
    logError(new Error(`Invalid role: ${role}`), {
      userId,
      context: 'role_selection',
      role,
    });
    // 發送錯誤訊息
    await client.pushMessage(userId, {
      type: 'text',
      text: '抱歉，無法識別您選擇的角色。🤍\n\n請重新選擇：',
    });
    // 重新發送歡迎訊息
    await client.pushMessage(userId, createSimplifiedWelcomeMessage());
    return;
  }
  
  try {
    // 初始化用戶狀態（如果還不存在）
    const currentState = await getUserState(userId);
    if (!currentState) {
      await initializeUserState(userId);
    }
    
    // 更新用戶狀態為 ROLE_SELECTED（使用資料庫持久化）
    await setUserState(userId, UserState.ROLE_SELECTED, { role });
    
    // Phase 4.1: 追蹤角色選擇事件
    trackRoleSelected(userId, role).catch(error => {
      logError(error, {
        userId,
        context: 'track_role_selected',
        role,
      });
    });
    
    // 生成並發送角色後續訊息
    const followUpMessage = createRoleBasedFollowUpMessage(role);
    await client.pushMessage(userId, followUpMessage);
    
    // 記錄成功
    console.log(`Role selected: userId=${userId}, role=${role}`);
  } catch (error) {
    logError(error, {
      userId,
      context: 'handle_role_selection',
      role,
    });
    
    // 發送錯誤訊息
    const userMessage = createUserFriendlyErrorMessage(error, '處理角色選擇時發生錯誤，請稍後再試。🤍');
    await client.pushMessage(userId, createErrorMessage(userMessage));
  }
}

/**
 * Handle postback events (button clicks, etc.)
 */
async function handlePostback(event) {
  const { postback, replyToken } = event;
  const data = postback?.data;
  
  // Debug logging - enhanced
  console.log('[POSTBACK] Postback received:', {
    data,
    replyToken: replyToken ? 'present' : 'missing',
    sourceType: event.source?.type,
    userId: event.source?.userId,
    webhookEventId: event.webhookEventId || 'missing',
    timestamp: event.timestamp,
    isRedelivery: event.deliveryContext?.isRedelivery || false,
    fullEvent: JSON.stringify(event, null, 2),
  });
  
  // Validate postback data
  if (!data) {
    console.error('[ERROR] Postback event missing data:', JSON.stringify(event, null, 2));
    logError(new Error('Postback event missing data'), {
      userId: event.source?.userId || null,
      context: 'postback_missing_data',
      event: JSON.stringify(event),
    });
    
    // Try to send error message if we have replyToken
    if (replyToken) {
      try {
        const client = await getClient();
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '抱歉，收到無效的操作請求。🤍\n\n請重新嘗試或聯繫客服。',
        });
      } catch (err) {
        console.error('[POSTBACK] Failed to send error message:', err.message);
      }
    }
    return;
  }
  
  // Get client early to catch any token issues
  let client;
  try {
    client = await getClient();
  } catch (error) {
    console.error('[POSTBACK] Failed to get LINE client:', {
      error: error.message,
      stack: error.stack,
      userId: event.source?.userId || null,
    });
    logError(error, {
      userId: event.source?.userId || null,
      context: 'get_client_failed',
      postbackData: data,
    });
    
    // Try to send error message
    if (replyToken) {
      try {
        // Try fallback client
        const fallbackClient = new Client({
          channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
        });
        await fallbackClient.replyMessage(replyToken, {
          type: 'text',
          text: '抱歉，系統暫時無法處理您的請求。🤍\n\n請稍後再試或聯繫客服。',
        });
      } catch (err) {
        console.error('[POSTBACK] Failed to send error with fallback client:', err.message);
      }
    }
    return;
  }
  
  // Validate replyToken for actions that need to reply
  const actionsRequiringReply = ['action=legal_query', 'action=wish_list', 'action=weekly_report', 'action=settings_help'];
  if (actionsRequiringReply.includes(data) && !replyToken) {
    console.error('[ERROR] Postback action requires replyToken but it is missing:', data);
    logError(new Error(`Postback action requires replyToken: ${data}`), {
      userId: event.source?.userId || null,
      context: 'postback_missing_reply_token',
      postbackData: data,
    });
    return;
  }
  
  // Handle Rich Menu postback actions (Phase 1.5.1)
  if (data === 'action=medical_consultation') {
    // 醫療諮詢 - 顯示臨床條件選擇選單
    const conditionMenu = createConditionSelectionMenu();
    // Add quick reply for better UX
    if (conditionMenu.type === 'flex') {
      await client.replyMessage(replyToken, {
        ...conditionMenu,
        quickReply: {
          items: [
            {
              type: 'action',
              action: {
                type: 'message',
                label: '❓ 需要協助',
                text: '醫療諮詢說明',
              },
            },
            {
              type: 'action',
              action: {
                type: 'message',
                label: '🏠 返回主選單',
                text: '主選單',
              },
            },
          ],
        },
      });
    } else {
      await client.replyMessage(replyToken, conditionMenu);
    }
    return;
  }
  
  if (data === 'action=legal_query') {
    // 法律查詢 - 顯示法律查詢提示
    try {
      if (!replyToken) {
        throw new Error('Missing replyToken for legal_query postback');
      }
      const legalPrompt = createLegalQueryPrompt();
      await client.replyMessage(replyToken, legalPrompt);
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'legal_query_postback',
        postbackData: data,
      });
      if (replyToken) {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '抱歉，載入法律查詢功能時發生錯誤。🤍\n\n請稍後再試或直接輸入您的問題。',
        });
      }
    }
    return;
  }
  
  if (data === 'action=wish_list') {
    // 遺願清單 - 顯示遺願相關功能選單
    try {
      if (!replyToken) {
        throw new Error('Missing replyToken for wish_list postback');
      }
      const userId = event.source.userId;
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '🕊️ 遺願清單功能\n\n您可以：\n• 錄製數位遺言\n• 設定告別式偏好\n• 管理數位遺產\n• 查看回憶錄\n\n請選擇下方選項或直接輸入您的需求。',
        quickReply: {
          items: [
            {
              type: 'action',
              action: {
                type: 'uri',
                label: '🎙️ 錄製遺言',
                uri: `https://liff.line.me/${process.env.LIFF_ID_LEGACY_RECORDING || process.env.LIFF_ID}`,
              },
            },
            {
              type: 'action',
              action: {
                type: 'message',
                label: '📝 回憶錄',
                text: '回憶錄',
              },
            },
            {
              type: 'action',
              action: {
                type: 'message',
                label: '⚰️ 告別式',
                text: '告別式',
              },
            },
            {
              type: 'action',
              action: {
                type: 'message',
                label: '💻 數位遺產',
                text: '數位遺產',
              },
            },
          ],
        },
      });
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'wish_list_postback',
        postbackData: data,
      });
      if (replyToken) {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '抱歉，載入遺願清單功能時發生錯誤。🤍\n\n請稍後再試或直接輸入您的需求。',
        });
      }
    }
    return;
  }
  
  if (data === 'action=weekly_report') {
    // 週報功能 - 與現有的週報處理邏輯相同
    const userId = event.source.userId;
    try {
      // Get patient ID from user session
      const patientId = getPatientIdByLineUserId(userId);
      
      if (!patientId) {
        // User hasn't logged in yet, prompt them to login via FHIR
        const appUrl = process.env.APP_URL || 'https://taiwancares.com';
        const liffUrl = `${appUrl}/liff?redirect=weekly_report`;
        const { createFhirAuthorizationPrompt } = await import('../utils/flexMessages.js');
        const fhirPrompt = createFhirAuthorizationPrompt(
          userId,
          '生成週報',
          liffUrl
        );
        await client.replyMessage(replyToken, fhirPrompt);
        return;
      }
      
      // Initialize FHIR client and generate weekly report
      const fhirServerUrl = process.env.FHIR_SERVER_URL;
      const fhirClientId = process.env.FHIR_CLIENT_ID;
      
      if (!fhirServerUrl || !fhirClientId) {
        throw new Error('FHIR server configuration missing');
      }
      
      const fhirClient = await initializeFhirClient(
        fhirServerUrl,
        fhirClientId,
        `${process.env.APP_URL || 'https://taiwancares.com'}/liff`
      );
      
      // Show loading animation for weekly report generation (typically takes 3-8 seconds)
      if (userId) {
        await sendLoadingAnimation(userId);
      }
      
      // Generate weekly report
      const report = await generateWeeklyReport(fhirClient, patientId);
      const flexMessage = createWeeklyReportMessage(report);
      
      // Send weekly report to user
      await client.replyMessage(replyToken, flexMessage);
      return;
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'weekly_report_from_rich_menu',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error, '抱歉，生成週報時發生錯誤。🤍\n\n請稍後再試，或聯繫醫療團隊尋求協助。');
      await client.replyMessage(replyToken, addQuickReply({
        type: 'text',
        text: userMessage_text,
      }, [
        {
          type: 'action',
          action: {
            type: 'message',
            label: '🔄 重試',
            text: '週報',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '👤 聯絡社工',
            text: '聯絡社工',
          },
        },
        ...createCommonQuickReply().slice(0, 2), // Add first 2 common options
      ]));
      return;
    }
  }
  
  if (data === 'action=settings_help') {
    // 設定/幫助 - 顯示設定和幫助選項
    try {
      if (!replyToken) {
        throw new Error('Missing replyToken for settings_help postback');
      }
      await client.replyMessage(replyToken, {
      type: 'text',
      text: '🕊️ 設定與幫助\n\n您可以：\n• 查看功能說明\n• 設定個人資料\n• 查看文化背景設定\n• 聯繫社工師\n\n請選擇下方選項或直接輸入您的需求。',
      quickReply: {
        items: [
          {
            type: 'action',
            action: {
              type: 'message',
              label: '📖 功能說明',
              text: '功能說明',
            },
          },
          {
            type: 'action',
            action: {
              type: 'message',
              label: '🌍 文化背景',
              text: '文化諮詢',
            },
          },
          {
            type: 'action',
            action: {
              type: 'uri',
              label: '📞 聯絡社工',
              uri: 'tel:+886-2-1234-5678', // 請替換為實際電話號碼
            },
          },
          {
            type: 'action',
            action: {
              type: 'message',
              label: '🔐 登入',
              text: '登入',
            },
          },
        ],
      },
    });
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'settings_help_postback',
        postbackData: data,
      });
      if (replyToken) {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '抱歉，載入設定功能時發生錯誤。🤍\n\n請稍後再試或直接輸入您的需求。',
        });
      }
    }
    return;
  }
  
  // Handle pending actions from welcome back message (Phase 1.4)
  if (data === 'action=show_role_selection') {
    const userId = event.source.userId;
    await client.replyMessage(replyToken, createSimplifiedWelcomeMessage());
    return;
  }
  
  if (data === 'action=show_ethnic_selection') {
    const userId = event.source.userId;
    await client.replyMessage(replyToken, createEthnicBackgroundSelectionMessage());
    return;
  }
  
  if (data === 'action=reactivate_account') {
    const userId = event.source.userId;
    try {
      // Reactivate user by setting state to ACTIVE
      await setUserState(userId, UserState.ACTIVE, {});
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '✅ 已重新啟用您的帳號。\n\n歡迎回來！我可以繼續協助您。🤍',
      });
    } catch (error) {
      logError(error, {
        userId,
        context: 'reactivate_account',
      });
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '重新啟用時發生錯誤，請稍後再試或聯繫社工師。🤍',
      });
    }
    return;
  }
  
  // Handle role selection (Phase 1.2)
  if (data.startsWith('action=select_role&role=')) {
    const params = new URLSearchParams(data);
    const role = params.get('role');
    const userId = event.source.userId;
    
    if (role) {
      await handleRoleSelection(userId, role);
      // 回覆確認訊息（避免 LINE 顯示錯誤）
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '已收到您的選擇，正在為您準備個人化服務...',
      });
      return;
    } else {
      logError(new Error('Missing role parameter'), {
        userId: event.source?.userId || null,
        context: 'role_selection_postback',
        data,
      });
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '抱歉，無法識別您的選擇。🤍\n\n請重新選擇：',
      });
      await client.pushMessage(userId, createSimplifiedWelcomeMessage());
      return;
    }
  }
  
  // Handle different postback actions
  if (data === 'action=speech_input') {
    const speechLiffId = process.env.LIFF_ID_SPEECH || process.env.LIFF_ID;
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    // Use standard LIFF URL format (符合 LINE API 文件)
    // Endpoint URL 應在 LINE Developers Console 中設為: https://your-domain.com/liff/speech
    const liffUrl = speechLiffId 
      ? `https://liff.line.me/${speechLiffId}`
      : `${appUrl}/liff/speech`; // Fallback for development
    const speechMessage = createSpeechInputMessage(liffUrl);
    await client.replyMessage(replyToken, speechMessage);
    return;
  }
  
  if (data === 'action=legacy_recording') {
    const legacyLiffId = process.env.LIFF_ID_LEGACY_RECORDING || process.env.LIFF_ID;
    if (!legacyLiffId) {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '抱歉，遺言錄製功能暫時無法使用。🤍\n\n請聯繫客服或稍後再試。',
      });
      return;
    }
    // LIFF URL format - LINE will redirect to endpoint configured in LINE Console
    // Make sure the LIFF app endpoint points to: ${APP_URL}/liff/legacy-recording.html
    const liffUrl = `https://liff.line.me/${legacyLiffId}`;
    const legacyMessage = createLegacyRecordingMessage(liffUrl);
    await client.replyMessage(replyToken, legacyMessage);
    return;
  }
  
  // Handle funeral style selection postback
  if (data.startsWith('{"action":"funeral_style_select"') || data.includes('funeral_style_select')) {
    try {
      let styleData;
      try {
        styleData = JSON.parse(data);
      } catch {
        // Try URLSearchParams format
        const params = new URLSearchParams(data);
        styleData = { action: 'funeral_style_select', style: params.get('style') };
      }
      
      const userId = event.source.userId;
      const style = styleData.style;
      
      if (!style) {
        throw new Error('Missing funeral style');
      }
      
      // Save funeral preference
      const { saveFuneralPreference } = await import('./legacyAssistantService.js');
      await saveFuneralPreference(userId, {
        style: style,
        status: 'draft',
      });
      
      await client.replyMessage(replyToken, {
        type: 'text',
        text: `✅ 已記錄您的告別式風格偏好：${styleData.style === 'simple' ? '簡約風格' : styleData.style === 'traditional' ? '傳統風格' : styleData.style === 'eco-friendly' ? '環保風格' : '自訂風格'}。🤍\n\n您可以隨時輸入「告別式」來修改設定。`,
        quickReply: {
          items: [
            {
              type: 'action',
              action: {
                type: 'message',
                label: '📝 繼續設定',
                text: '告別式',
              },
            },
            {
              type: 'action',
              action: {
                type: 'message',
                label: '🏠 返回主選單',
                text: '主選單',
              },
            },
          ],
        },
      });
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'funeral_style_select',
        postbackData: data,
      });
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '抱歉，儲存告別式偏好時發生錯誤。🤍\n\n請稍後再試或直接輸入「告別式」重新設定。',
      });
    }
    return;
  }
  
  // Handle mediation request
  if (data === 'action=request_mediation') {
    const userId = event.source.userId;
    try {
      // Prompt user to describe the conflict
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '請描述您遇到的意見分歧情況，例如：\n\n「家人對治療方式意見不同，不知道該怎麼辦」\n「我們對要不要繼續治療無法達成共識」\n\n我會為您提供客觀的醫療數據與選項對比。🤍',
      });
      return;
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'mediation_request_postback',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
      return;
    }
  }

  // Handle mediation request from weekly report button
  if (data.startsWith('action=mediation&')) {
    const userId = event.source.userId;
    try {
      const params = new URLSearchParams(data.split('&').slice(1).join('&'));
      const patientId = params.get('patientId');
      const trigger = params.get('trigger'); // 'weekly_report' or null
      
      // Get patient ID from user session if not provided
      const finalPatientId = patientId || getPatientIdByLineUserId(userId);
      
      // Initialize FHIR client if patient ID is available
      let fhirClient = null;
      if (finalPatientId) {
        const fhirServerUrl = process.env.FHIR_SERVER_URL;
        const fhirClientId = process.env.FHIR_CLIENT_ID;
        if (fhirServerUrl && fhirClientId) {
          fhirClient = await initializeFhirClient(
            fhirServerUrl,
            fhirClientId,
            `${process.env.APP_URL || 'https://taiwancares.com'}/liff`
          );
        }
      }
      
      // Analyze mediation request
      const message = trigger === 'weekly_report' 
        ? '家人對治療方式意見不同，需要調解協助'
        : '需要調解協助';
      
      const result = await analyzeMediationRequest(userId, message, finalPatientId, fhirClient);
      
      if (result.status === 'conflict_detected' && result.mediationResult) {
        // Store trigger information for logging
        result.triggeredBy = trigger === 'weekly_report' ? 'weekly_report' : 'user_request';
        
        // If triggered from weekly report, create reference
        if (trigger === 'weekly_report' && result.mediationResult.prognosisData?.weeklyReportData) {
          const wrData = result.mediationResult.prognosisData.weeklyReportData;
          result.weeklyReportReference = `${finalPatientId}-${wrData.weekStartDate}`;
        }
        
        const flexMessage = createMediationResultMessage(result.mediationResult, result.mediationId, result.patientId || finalPatientId);
        await client.replyMessage(replyToken, flexMessage);
      } else {
        await client.replyMessage(replyToken, createMediationPromptMessage());
      }
      return;
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'mediation_from_postback',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
      return;
    }
  }

  // Handle weekly report request from mediation button
  if (data.startsWith('action=weekly_report&')) {
    const userId = event.source.userId;
    try {
      const params = new URLSearchParams(data.split('&').slice(1).join('&'));
      const patientId = params.get('patientId');
      
      // Get patient ID from user session if not provided
      const finalPatientId = patientId || getPatientIdByLineUserId(userId);
      
      if (!finalPatientId) {
        const liffUrl = `https://liff.line.me/${process.env.LIFF_ID}`;
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '週報功能需要您先登入並連結病患資料。🤍\n\n請點擊下方按鈕完成身份驗證，然後再查詢週報。',
          quickReply: {
            items: [
              {
                type: 'action',
                action: {
                  type: 'uri',
                  label: '🔐 開始登入',
                  uri: liffUrl,
                },
              },
            ],
          },
        });
        return;
      }
      
      // Initialize FHIR client
      const fhirServerUrl = process.env.FHIR_SERVER_URL;
      const fhirClientId = process.env.FHIR_CLIENT_ID;
      
      if (!fhirServerUrl || !fhirClientId) {
        throw new Error('FHIR server configuration missing');
      }
      
      const fhirClient = await initializeFhirClient(
        fhirServerUrl,
        fhirClientId,
        `${process.env.APP_URL || 'https://taiwancares.com'}/liff`
      );
      
      // Show loading animation for weekly report generation (typically takes 3-8 seconds)
      if (userId) {
        await sendLoadingAnimation(userId);
      }
      
      // Generate weekly report
      const report = await generateWeeklyReport(fhirClient, finalPatientId);
      const flexMessage = createWeeklyReportMessage(report);
      
      // Send weekly report to user
      await client.replyMessage(replyToken, flexMessage);
      return;
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'weekly_report_from_postback',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
      return;
    }
  }

  // Handle mediation log selection
  if (data.startsWith('action=log_mediation_selection&')) {
    const params = new URLSearchParams(data.split('&').slice(1).join('&'));
    const mediationId = params.get('mediationId');
    const userId = event.source.userId;
    const patientId = params.get('patientId');
    const triggeredBy = params.get('triggeredBy'); // 'weekly_report', 'user_request', etc.
    
    try {
      // Log mediation session to database
      const response = await fetch(`${process.env.APP_URL || 'http://localhost:3000'}/api/mediation/log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mediationId,
          userId,
          patientId,
          triggeredBy: triggeredBy || 'user_request',
          userSelection: params.get('selection') || null,
          contactedSocialWorker: false,
          triggerContext: {},
        }),
      });
      
      if (response.ok) {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '已記錄您的選擇。🤍\n\n如需進一步協助，請聯繫醫療團隊或社工師。',
        });
      } else {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '已記錄您的選擇。🤍\n\n如需進一步協助，請聯繫醫療團隊或社工師。',
        });
      }
    } catch (error) {
      console.error('Error logging mediation selection:', error);
      // Still acknowledge to user even if logging fails
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '已記錄您的選擇。🤍\n\n如需進一步協助，請聯繫醫療團隊或社工師。',
      });
    }
    return;
  }

  if (data === 'action=login') {
    const liffUrl = `https://liff.line.me/${process.env.LIFF_ID}`;
    await client.replyMessage(replyToken, {
      type: 'text',
      text: '請點擊以下連結進行登入：',
      quickReply: {
        items: [
          {
            type: 'action',
            action: {
              type: 'uri',
              label: '🔐 開始登入',
              uri: liffUrl,
            },
          },
        ],
      },
    });
    return;
  }
  
  // Handle gatekeeper TOTP verify postback
  if (data === 'action=gatekeeper_totp_verify') {
    const userId = event.source?.userId;
    if (!userId) {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '無法識別使用者身份，請重新開始。',
      });
      return;
    }
    
    try {
      // Prompt user to enter TOTP code for verification
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '請輸入您的 6 位數驗證碼來驗證 TOTP 設定是否正確：\n\n（從 Google Authenticator 或類似 App 中取得）',
      });
      
      // Save state to track TOTP verification
      await saveConversationState(userId, FlowTypes.GATEKEEPER_REGISTRATION, 1, {
        action: 'verify_totp_setup',
      }, 'active');
    } catch (error) {
      logError(error, {
        userId: userId,
        context: 'gatekeeper_totp_verify_postback',
      });
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '驗證過程中發生錯誤，請稍後再試。',
      });
    }
    return;
  }
  
  // Handle gatekeeper authentication postback
  if (data.startsWith('action=gatekeeper_authenticate')) {
    const userId = event.source?.userId;
    if (!userId) {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '無法識別使用者身份，請重新開始。',
      });
      return;
    }
    
    try {
      // Parse legacy ID from postback data
      let legacyId = null;
      try {
        const postbackData = JSON.parse(data.replace('action=gatekeeper_authenticate&', ''));
        legacyId = postbackData.legacyId;
      } catch (e) {
        // Try alternative parsing
        const legacyIdMatch = data.match(/legacyId=([^&]+)/);
        legacyId = legacyIdMatch ? legacyIdMatch[1] : null;
      }
      
      if (!legacyId) {
        // Start authentication flow - ask for legacy ID
        await saveConversationState(userId, FlowTypes.GATEKEEPER_AUTHENTICATION, 0, {
          legacyId: null,
          totpCode: null,
        }, 'active');
        
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '請輸入要解鎖的遺言 ID（recording ID）：\n\n格式：rec_xxxxxxxx',
        });
        return;
      }
      
      // Save state and ask for TOTP code
      await saveConversationState(userId, FlowTypes.GATEKEEPER_AUTHENTICATION, 1, {
        legacyId: legacyId,
        totpCode: null,
      }, 'active');
      
      const authMessage = createGatekeeperAuthenticationMessage(legacyId);
      await client.replyMessage(replyToken, authMessage);
    } catch (error) {
      logError(error, {
        userId: userId,
        context: 'gatekeeper_authenticate_postback',
      });
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '處理認證請求時發生錯誤，請稍後再試。',
      });
    }
    return;
  }
  
  // Handle clinical condition selection
  if (data.startsWith('condition=')) {
    const conditionId = data.replace('condition=', '');
    try {
      const result = await queryCondition(conditionId, null, false);
      await client.replyMessage(replyToken, result.flexMessage);
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'condition_query_postback',
        conditionId,
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle view legal documents for clinical condition
  if (data.startsWith('action=view_legal')) {
    // Parse conditionId from postback data (format: action=view_legal&conditionId=terminal)
    const conditionIdMatch = data.match(/conditionId=([^&]+)/);
    const conditionId = conditionIdMatch ? conditionIdMatch[1] : null;
    
    if (!conditionId) {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '無法識別臨床條件，請重新查詢。',
      });
      return;
    }
    
    try {
      // Show loading animation for legal documents query (typically takes 2-5 seconds)
      const userId = event.source?.userId;
      if (userId) {
        await sendLoadingAnimation(userId);
      }
      
      // Query related legal documents
      const legalResults = await queryRelatedLegalDocuments(conditionId);
      
      if (legalResults && legalResults.length > 0) {
        // Get condition name for query text
        const { getConditionById } = await import('../models/clinicalCondition.js');
        const condition = getConditionById(conditionId);
        const queryText = condition ? `${condition.displayName} ${condition.legalBasis}` : '臨床條件決策權力';
        
        const flexMessage = createLegalQueryMessage(legalResults, queryText);
        await client.replyMessage(replyToken, flexMessage);
      } else {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '抱歉，目前找不到相關的法律條文。🤍\n\n請聯繫我們的社工師尋求協助。',
        });
      }
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'legal_query_for_condition_postback_full',
        conditionId: conditionIdMatch ? conditionIdMatch[1] : null,
      });
      const userMessage_text = createUserFriendlyErrorMessage(error, '查詢法律條文時發生錯誤，請稍後再試或聯繫社工師。🤍');
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle view full legal documents (same as view_legal, but could be extended)
  if (data.startsWith('action=view_legal_full')) {
    // Parse conditionId from postback data (format: action=view_legal_full&conditionId=terminal)
    const conditionIdMatch = data.match(/conditionId=([^&]+)/);
    const conditionId = conditionIdMatch ? conditionIdMatch[1] : null;
    
    if (!conditionId) {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '無法識別臨床條件，請重新查詢。',
      });
      return;
    }
    
    try {
      // Show loading animation for legal documents query (typically takes 2-5 seconds)
      const userId = event.source?.userId;
      if (userId) {
        await sendLoadingAnimation(userId);
      }
      
      // Query related legal documents with more results
      const legalResults = await queryRelatedLegalDocuments(conditionId);
      
      if (legalResults && legalResults.length > 0) {
        // Get condition name for query text
        const { getConditionById } = await import('../models/clinicalCondition.js');
        const condition = getConditionById(conditionId);
        const queryText = condition ? `${condition.displayName} ${condition.legalBasis}` : '臨床條件決策權力';
        
        const flexMessage = createLegalQueryMessage(legalResults, queryText);
        await client.replyMessage(replyToken, flexMessage);
      } else {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '抱歉，目前找不到相關的法律條文。🤍\n\n請聯繫我們的社工師尋求協助。',
        });
      }
    } catch (error) {
      console.error('Error querying legal documents for condition:', error);
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '查詢法律條文時發生錯誤，請稍後再試或聯繫社工師。🤍',
      });
    }
    return;
  }
  
  // Handle trigger setup
  if (data === 'action=setup_trigger') {
    await client.replyMessage(replyToken, {
      type: 'text',
      text: '請依序提供以下資訊（用換行分隔）：\n\n1. 錄製 ID\n2. 發送日期（格式：YYYY-MM-DD HH:mm，例如：2024-12-25 10:00）\n3. 收件人 LINE User ID（可多個，用逗號分隔）\n\n範例：\nrec_123456\n2024-12-25 10:00\nU1234567890,U0987654321',
    });
    return;
  }
  
  // Handle view triggers
  if (data === 'action=view_triggers') {
    try {
      const triggers = await getUserTriggers(event.source.userId);
      const message = createTriggerStatusListMessage(triggers);
      await client.replyMessage(replyToken, message);
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'get_user_triggers_postback',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle cancel trigger
  if (data.startsWith('action=cancel_trigger&triggerId=')) {
    const triggerId = data.replace('action=cancel_trigger&triggerId=', '');
    try {
      await cancelTrigger(triggerId, event.source.userId);
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '✅ 觸發設定已取消。',
      });
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'cancel_trigger',
        triggerId: params.get('triggerId'),
      });
      const userMessage_text = createUserFriendlyErrorMessage(error, '取消觸發設定失敗');
      await client.replyMessage(replyToken, {
        type: 'text',
        text: `❌ ${userMessage_text}`,
      });
    }
    return;
  }
  
  // Handle ethnic prompt skip actions (Phase 3.3)
  if (data.startsWith('action=ethnic_skip&')) {
    const userId = event.source.userId;
    const params = new URLSearchParams(data);
    const skipType = params.get('type');
    
    try {
      if (skipType === 'remind') {
        // 稍後再說 - schedule reminder
        await handleEthnicPromptSkipped(userId);
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '好的，我們會在適當時機再詢問您。🤍',
        });
      } else if (skipType === 'dismiss') {
        // 不要再詢問 - permanently dismiss
        await handleEthnicPromptDismissed(userId);
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '了解，我們不會再詢問您族群背景的問題。🤍\n\n如有需要，您可以隨時輸入「族群」來設定。',
        });
      }
    } catch (error) {
      logError(error, {
        userId,
        context: 'ethnic_prompt_skip',
        skipType,
      });
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '處理您的選擇時發生錯誤，請稍後再試。🤍',
      });
    }
    return;
  }
  
  // Handle ethnic background selection
  if (data.startsWith('ethnic=')) {
    const userId = event.source.userId;
    const ethnicValue = data.replace('ethnic=', '');
    
    if (ethnicValue === 'skip') {
      // Legacy skip handler - redirect to new handler
      await handleEthnicPromptSkipped(userId);
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '了解，您可以隨時透過輸入「族群」來設定族群背景。🤍',
      });
      return;
    }
    
    // Map ethnic values to subgroups (simplified - in production, show submenu)
    const ethnicGroup = ethnicValue;
    let ethnicSubgroup = null;
    
    // For now, use first available subgroup (in production, show submenu)
    if (ethnicValue === 'indigenous') {
      ethnicSubgroup = 'ami'; // Default to Amis
    } else if (ethnicValue === 'new_immigrant') {
      ethnicSubgroup = 'vietnam'; // Default to Vietnam
    }
    
    try {
      const profile = upsertUserProfile(userId, {
        ethnicGroup,
        ethnicSubgroup,
      });
      
      // Get customs and show prompt
      const customsData = getCustomsForProfile(profile);
      const prompt = generateProactivePrompt(userId, 'ethnic_custom', 'profile_setup');
      
      const ethnicGroupName = ethnicGroup === 'indigenous' ? '原住民' 
        : ethnicGroup === 'new_immigrant' ? '新住民' 
        : ethnicGroup === 'hakka' ? '客家' 
        : '閩南';
      
      await client.replyMessage(replyToken, {
        type: 'text',
        text: `已記錄您的族群背景：${ethnicGroupName}。🤍\n\n我們將在適當時機提供相關的喪葬習俗建議。`,
      });
      
      // Show proactive prompt after a delay
      if (prompt) {
        setTimeout(async () => {
          try {
            await client.pushMessage(userId, createEthnicCustomPromptMessage(prompt, customsData));
          } catch (error) {
            console.error('Error sending proactive prompt:', error);
          }
        }, 1000);
      }
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'set_ethnic_profile',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle prompt dismissal
  if (data.startsWith('action=dismiss_prompt')) {
    const params = new URLSearchParams(data);
    const promptId = params.get('promptId');
    const userId = event.source.userId;
    
    if (promptId) {
      const { dismissPrompt } = await import('./proactivePromptService.js');
      dismissPrompt(userId, promptId);
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '已關閉此提示。🤍\n\n您可以隨時透過輸入「族群」來查看相關資訊。',
      });
    }
    return;
  }
  
  // Handle view customs
  if (data.startsWith('action=view_customs')) {
    const userId = event.source.userId;
    const profile = getUserProfile(userId);
    
    if (!profile) {
      await client.replyMessage(replyToken, createEthnicBackgroundSelectionMessage());
      return;
    }
    
    try {
      const customsData = getCustomsForProfile(profile);
      const flexMessage = createDetailedEthnicCustomsMessage(customsData);
      await client.replyMessage(replyToken, flexMessage);
    } catch (error) {
      logError(error, {
        userId: event.source?.userId || null,
        context: 'get_customs_postback',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle cultural background selection
  if (data.startsWith('action=cultural_background&')) {
    const userId = event.source.userId;
    const params = new URLSearchParams(data);
    const background = params.get('background');
    
    if (background === 'skip') {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '了解，您可以隨時透過「文化諮詢」功能來設定文化背景。🤍',
      });
      return;
    }
    
    if (background === 'indigenous') {
      const message = createIndigenousEthnicitySelectionMessage();
      await client.replyMessage(replyToken, message);
      return;
    }
    
    if (background === 'new-immigrant') {
      const message = createNewImmigrantNationalitySelectionMessage();
      await client.replyMessage(replyToken, message);
      return;
    }
    
    if (background === 'han-chinese') {
      try {
        upsertCulturalProfile(userId, {
          culturalBackground: 'han-chinese',
          languages: ['zh-TW'],
          culturalPreferences: {},
        });
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '已記錄您的文化背景：漢人。🤍\n\n我們將為您提供相關的照護建議。',
        });
      } catch (error) {
        logError(error, {
          userId,
          context: 'cultural_background_han_chinese',
        });
        const userMessage_text = createUserFriendlyErrorMessage(error);
        await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
      }
      return;
    }
    
    return;
  }
  
  // Handle indigenous ethnicity selection
  if (data.startsWith('action=cultural_ethnicity&')) {
    const userId = event.source.userId;
    const params = new URLSearchParams(data);
    const ethnicity = params.get('ethnicity');
    
    try {
      upsertCulturalProfile(userId, {
        culturalBackground: 'indigenous',
        ethnicity,
        languages: ['zh-TW'],
        culturalPreferences: {},
      });
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '已記錄您的文化背景。🤍\n\n我們將為您提供符合原住民文化的照護建議與資源。',
      });
    } catch (error) {
      logError(error, {
        userId,
        context: 'cultural_ethnicity_selection',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle new immigrant nationality selection
  if (data.startsWith('action=cultural_nationality&')) {
    const userId = event.source.userId;
    const params = new URLSearchParams(data);
    const nationality = params.get('nationality');
    
    try {
      const languages = nationality === 'vietnam' ? ['vi', 'zh-TW'] :
                       nationality === 'indonesia' ? ['id', 'zh-TW'] :
                       nationality === 'thailand' ? ['th', 'zh-TW'] :
                       nationality === 'philippines' ? ['tl', 'zh-TW'] :
                       ['zh-TW'];
      
      upsertCulturalProfile(userId, {
        culturalBackground: 'new-immigrant',
        ethnicity: nationality,
        languages,
        culturalPreferences: {},
      });
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '已記錄您的文化背景。🤍\n\n我們將為您提供多語系支援與新住民相關的照護資源。',
      });
    } catch (error) {
      logError(error, {
        userId,
        context: 'cultural_nationality_selection',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle cultural resources list
  if (data === 'action=cultural_resources') {
    const userId = event.source.userId;
    try {
      const profile = getCulturalProfile(userId);
      const filter = profile ? { targetCulture: profile.ethnicity } : {};
      const resources = getCulturalResources(filter);
      const message = createCulturalResourcesListMessage(resources);
      await client.replyMessage(replyToken, message);
    } catch (error) {
      logError(error, {
        userId,
        context: 'cultural_resources_list',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle cultural resource detail
  if (data.startsWith('action=cultural_resource_detail&')) {
    const userId = event.source.userId;
    const params = new URLSearchParams(data);
    const resourceId = params.get('resourceId');
    
    try {
      const resource = getCulturalResourceById(resourceId);
      if (!resource) {
        await client.replyMessage(replyToken, {
          type: 'text',
          text: '找不到指定的文化資源。',
        });
        return;
      }
      
      const message = createCulturalResourceDetailMessage(resource);
      await client.replyMessage(replyToken, message);
    } catch (error) {
      logError(error, {
        userId,
        context: 'cultural_resource_detail',
        resourceId,
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle cultural referral
  if (data.startsWith('action=cultural_referral&')) {
    const userId = event.source.userId;
    const params = new URLSearchParams(data);
    const resourceId = params.get('resourceId');
    
    try {
      createConsultationLog(userId, {
        resourceId,
        consultationType: 'referral',
      });
      
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '已為您建立轉介記錄。🤍\n\n文化諮詢師將會主動與您聯繫。如需緊急協助，請聯繫醫療團隊。',
      });
    } catch (error) {
      logError(error, {
        userId,
        context: 'cultural_referral',
        resourceId,
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Handle cultural suggestions request
  if (data.startsWith('action=cultural_suggestions&')) {
    const userId = event.source.userId;
    const params = new URLSearchParams(data);
    const context = params.get('context') || 'palliative-care';
    
    try {
      const suggestions = getCulturalSuggestions(userId, context);
      const message = createCulturalSuggestionsMessage(suggestions, context);
      await client.replyMessage(replyToken, message);
    } catch (error) {
      logError(error, {
        userId,
        context: 'cultural_suggestions',
      });
      const userMessage_text = createUserFriendlyErrorMessage(error);
      await client.replyMessage(replyToken, createErrorMessage(userMessage_text));
    }
    return;
  }
  
  // Default case: log unhandled postback and send user-friendly message
  console.warn('[WARN] Unhandled postback action:', {
    data,
    userId: event.source?.userId || null,
    replyToken: replyToken ? 'present' : 'missing',
    fullEvent: JSON.stringify(event, null, 2),
  });
  logError(new Error(`Unhandled postback action: ${data}`), {
    userId: event.source?.userId || null,
    context: 'unhandled_postback',
    postbackData: data,
    fullEvent: JSON.stringify(event),
  });
  
  // Send a helpful message to the user
  if (replyToken) {
    try {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '抱歉，無法處理此操作。🤍\n\n請嘗試使用其他功能，或直接輸入您的問題。',
      });
      console.log('[POSTBACK] Sent unhandled postback response');
    } catch (replyError) {
      console.error('[POSTBACK] Failed to send unhandled postback reply:', {
        error: replyError.message,
        stack: replyError.stack,
        userId: event.source?.userId || null,
        postbackData: data,
      });
      logError(replyError, {
        userId: event.source?.userId || null,
        context: 'failed_to_send_unhandled_postback_reply',
        postbackData: data,
      });
    }
  } else {
    console.error('[ERROR] No replyToken available for postback:', {
      data,
      userId: event.source?.userId || null,
      event: JSON.stringify(event, null, 2),
    });
  }
  
  console.log('[POSTBACK] handlePostback completed for data:', data);
}

// Export getClient for use in other modules if needed
export { getClient };

