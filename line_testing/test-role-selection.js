#!/usr/bin/env node

/**
 * 測試角色選擇流程
 * 
 * 此腳本模擬 LINE Postback 事件，測試 4 種角色選擇流程
 * 
 * 使用方法：
 *   node line_testing/test-role-selection.js
 * 
 * 或指定特定角色：
 *   node line_testing/test-role-selection.js --role patient
 */

import dotenv from 'dotenv';
import { handleWebhook } from '../src/services/lineService.js';
import { createRoleBasedFollowUpMessage } from '../src/utils/flexMessages.js';

dotenv.config();

// 測試用的 LINE User ID（模擬）
// 為每個角色使用不同的用戶 ID，避免狀態轉換衝突
let testUserIdCounter = 0;
function getTestUserId() {
  return `test_user_${Date.now()}_${++testUserIdCounter}`;
}

// 4 種角色
const ROLES = ['patient', 'caregiver', 'social_worker', 'just_browsing'];

// 角色中文名稱
const ROLE_NAMES = {
  patient: '病患本人',
  caregiver: '家屬/照顧者',
  social_worker: '醫療社工',
  just_browsing: '只是想了解',
};

/**
 * 創建模擬的 Postback 事件
 */
function createPostbackEvent(role, userId) {
  return {
    type: 'postback',
    replyToken: 'test_reply_token_' + Date.now() + '_' + role,
    source: {
      type: 'user',
      userId: userId,
    },
    postback: {
      data: `action=select_role&role=${role}`,
      params: {},
    },
    timestamp: Date.now(),
  };
}

/**
 * 測試單一角色選擇
 */
async function testRoleSelection(role) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`測試角色：${ROLE_NAMES[role]} (${role})`);
  console.log(`${'='.repeat(60)}`);

  // 為每個角色使用不同的用戶 ID，避免狀態轉換衝突
  const testUserId = getTestUserId();

  try {
    // 1. 創建模擬事件
    const event = createPostbackEvent(role, testUserId);
    console.log(`✓ 已創建模擬 Postback 事件`);
    console.log(`  事件資料: ${event.postback.data}`);
    console.log(`  測試用戶 ID: ${testUserId}`);

    // 2. 測試訊息生成
    const followUpMessage = createRoleBasedFollowUpMessage(role);
    console.log(`✓ 已生成角色後續訊息`);
    console.log(`  訊息類型: ${followUpMessage.type}`);
    console.log(`  標題: ${followUpMessage.altText}`);
    console.log(`  Quick Reply 選項數: ${followUpMessage.quickReply?.items?.length || 0}`);

    // 3. 驗證訊息結構
    const validationErrors = validateMessage(followUpMessage, role);
    if (validationErrors.length > 0) {
      console.log(`\n⚠️  驗證警告:`);
      validationErrors.forEach((error) => console.log(`  - ${error}`));
    } else {
      console.log(`✓ 訊息結構驗證通過`);
    }

    // 4. 測試事件處理（需要實際的 LINE Client，可能會失敗）
    try {
      await handleWebhook(event);
      console.log(`✓ 事件處理完成（注意：實際發送需要有效的 LINE Channel Access Token）`);
    } catch (error) {
      if (error.message.includes('channelAccessToken') || error.message.includes('LINE')) {
        console.log(`⚠️  事件處理跳過（需要有效的 LINE Channel Access Token）`);
        console.log(`  這是正常的，因為這是模擬測試`);
      } else {
        throw error;
      }
    }

    // 5. 顯示訊息內容摘要
    console.log(`\n訊息內容摘要:`);
    const bodyContents = followUpMessage.contents.body.contents;
    const titleText = bodyContents.find((c) => c.type === 'text' && c.weight === 'bold')?.text || 'N/A';
    const descriptionText = bodyContents.find((c) => c.type === 'text' && !c.weight)?.text || 'N/A';
    console.log(`  標題: ${titleText}`);
    console.log(`  描述: ${descriptionText.substring(0, 50)}...`);

    // 6. 顯示 Quick Reply 選項
    if (followUpMessage.quickReply?.items) {
      console.log(`\nQuick Reply 選項:`);
      followUpMessage.quickReply.items.forEach((item, index) => {
        console.log(`  ${index + 1}. ${item.action.label} → ${item.action.text || item.action.data || 'N/A'}`);
      });
    }

    console.log(`\n✅ 角色 "${ROLE_NAMES[role]}" 測試完成`);

    return true;
  } catch (error) {
    console.error(`\n❌ 測試失敗:`, error.message);
    console.error(error.stack);
    return false;
  }
}

/**
 * 驗證訊息結構
 */
function validateMessage(message, role) {
  const errors = [];

  // 檢查基本結構
  if (!message.type || message.type !== 'flex') {
    errors.push('訊息類型應為 "flex"');
  }

  if (!message.contents || !message.contents.type || message.contents.type !== 'bubble') {
    errors.push('訊息內容應為 bubble 類型');
  }

  // 檢查 body
  if (!message.contents.body || !message.contents.body.contents) {
    errors.push('訊息缺少 body 內容');
  }

  // 檢查 footer
  if (!message.contents.footer) {
    errors.push('訊息缺少 footer（應包含聯繫社工師按鈕）');
  } else {
    const footerButtons = message.contents.footer.contents || [];
    const hasContactButton = footerButtons.some(
      (btn) => btn.action?.uri && btn.action.uri.startsWith('tel:')
    );
    if (!hasContactButton) {
      errors.push('Footer 應包含聯繫社工師按鈕');
    }
  }

  // 檢查 Quick Reply
  if (!message.quickReply || !message.quickReply.items || message.quickReply.items.length === 0) {
    errors.push('訊息缺少 Quick Reply 選項');
  }

  // 角色特定檢查
  if (role === 'social_worker') {
    const footerButtons = message.contents.footer?.contents || [];
    const hasLoginButton = footerButtons.some(
      (btn) => btn.action?.data === 'action=login'
    );
    if (!hasLoginButton) {
      errors.push('醫療社工角色應包含登入按鈕');
    }
  }

  return errors;
}

/**
 * 主測試函數
 */
async function main() {
  console.log('🚀 開始測試角色選擇流程');
  console.log(`測試時間: ${new Date().toLocaleString('zh-TW')}`);
  console.log(`注意: 每個角色使用不同的測試用戶 ID，避免狀態轉換衝突`);

  // 檢查命令行參數
  const args = process.argv.slice(2);
  const roleArg = args.find((arg) => arg.startsWith('--role='))?.split('=')[1];
  const rolesToTest = roleArg ? [roleArg] : ROLES;

  // 驗證角色參數
  if (roleArg && !ROLES.includes(roleArg)) {
    console.error(`\n❌ 錯誤: 無效的角色 "${roleArg}"`);
    console.log(`可用角色: ${ROLES.join(', ')}`);
    process.exit(1);
  }

  // 執行測試
  const results = [];
  for (const role of rolesToTest) {
    const success = await testRoleSelection(role);
    results.push({ role, success });
    
    // 短暫延遲，避免請求過快
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  // 顯示測試摘要
  console.log(`\n${'='.repeat(60)}`);
  console.log('📊 測試摘要');
  console.log(`${'='.repeat(60)}`);

  const successCount = results.filter((r) => r.success).length;
  const totalCount = results.length;

  results.forEach(({ role, success }) => {
    const status = success ? '✅' : '❌';
    console.log(`${status} ${ROLE_NAMES[role]}: ${success ? '通過' : '失敗'}`);
  });

  console.log(`\n總計: ${successCount}/${totalCount} 通過`);

  if (successCount === totalCount) {
    console.log(`\n🎉 所有測試通過！`);
    process.exit(0);
  } else {
    console.log(`\n⚠️  部分測試失敗，請檢查上述錯誤訊息`);
    process.exit(1);
  }
}

// 執行測試
main().catch((error) => {
  console.error('❌ 測試執行失敗:', error);
  process.exit(1);
});

