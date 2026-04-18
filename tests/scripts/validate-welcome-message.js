/**
 * Validation Script for Welcome Message
 * 驗證歡迎訊息格式是否符合 LINE API 規範
 * 
 * Usage: node tests/scripts/validate-welcome-message.js
 */

import { createSimplifiedWelcomeMessage, createRoleBasedFollowUpMessage } from '../../src/utils/flexMessages.js';

/**
 * Validate Flex Message structure
 */
function validateFlexMessage(message, name) {
  console.log(`\n📋 驗證 ${name}...`);
  
  const errors = [];
  const warnings = [];
  
  // Check basic structure
  if (!message.type || message.type !== 'flex') {
    errors.push('訊息類型必須為 "flex"');
  }
  
  if (!message.altText) {
    errors.push('缺少 altText（無障礙文字）');
  }
  
  if (!message.contents) {
    errors.push('缺少 contents（訊息內容）');
  } else {
    if (message.contents.type !== 'bubble') {
      errors.push('contents.type 必須為 "bubble"');
    }
    
    // Check header
    if (!message.contents.header) {
      warnings.push('缺少 header（建議添加）');
    }
    
    // Check body
    if (!message.contents.body) {
      errors.push('缺少 body（訊息主體）');
    }
    
    // Check footer (optional)
    if (!message.contents.footer) {
      warnings.push('缺少 footer（建議添加聯繫按鈕）');
    }
  }
  
  // Check Quick Reply
  if (message.quickReply) {
    if (!Array.isArray(message.quickReply.items)) {
      errors.push('quickReply.items 必須是陣列');
    } else {
      if (message.quickReply.items.length === 0) {
        errors.push('quickReply.items 不能為空');
      }
      
      if (message.quickReply.items.length > 13) {
        errors.push('quickReply.items 最多 13 個項目');
      }
      
      // Validate each item
      message.quickReply.items.forEach((item, index) => {
        if (!item.type || item.type !== 'action') {
          errors.push(`quickReply.items[${index}].type 必須為 "action"`);
        }
        
        if (!item.action) {
          errors.push(`quickReply.items[${index}] 缺少 action`);
        } else {
          if (!item.action.type) {
            errors.push(`quickReply.items[${index}].action 缺少 type`);
          }
          
          if (!item.action.label) {
            errors.push(`quickReply.items[${index}].action 缺少 label`);
          } else {
            // Check label length (max 20 characters)
            if (item.action.label.length > 20) {
              warnings.push(`quickReply.items[${index}].action.label 超過 20 字元（${item.action.label.length}）`);
            }
          }
          
          // For postback actions
          if (item.action.type === 'postback') {
            if (!item.action.data) {
              errors.push(`quickReply.items[${index}].action 缺少 data（postback 必需）`);
            }
            if (!item.action.displayText) {
              warnings.push(`quickReply.items[${index}].action 缺少 displayText（建議添加）`);
            }
          }
        }
      });
    }
  } else {
    warnings.push('缺少 quickReply（建議添加）');
  }
  
  // Report results
  if (errors.length === 0 && warnings.length === 0) {
    console.log(`  ✅ ${name} 格式正確`);
  } else {
    if (errors.length > 0) {
      console.log(`  ❌ 發現 ${errors.length} 個錯誤：`);
      errors.forEach(error => console.log(`     - ${error}`));
    }
    if (warnings.length > 0) {
      console.log(`  ⚠️  發現 ${warnings.length} 個警告：`);
      warnings.forEach(warning => console.log(`     - ${warning}`));
    }
  }
  
  return { errors, warnings };
}

/**
 * Main validation
 */
function main() {
  console.log('🔍 開始驗證歡迎訊息格式...\n');
  console.log('='.repeat(60));
  
  // Validate simplified welcome message
  const welcomeMessage = createSimplifiedWelcomeMessage();
  const welcomeResult = validateFlexMessage(welcomeMessage, '簡化歡迎訊息');
  
  // Validate role-based follow-up messages
  const roles = ['patient', 'caregiver', 'social_worker', 'just_browsing'];
  const roleResults = {};
  
  roles.forEach(role => {
    const followUpMessage = createRoleBasedFollowUpMessage(role);
    roleResults[role] = validateFlexMessage(followUpMessage, `角色後續訊息 (${role})`);
  });
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 驗證總結：\n');
  
  const allErrors = [
    ...welcomeResult.errors,
    ...Object.values(roleResults).flatMap(r => r.errors),
  ];
  const allWarnings = [
    ...welcomeResult.warnings,
    ...Object.values(roleResults).flatMap(r => r.warnings),
  ];
  
  if (allErrors.length === 0 && allWarnings.length === 0) {
    console.log('✅ 所有訊息格式驗證通過！');
    console.log('\n📝 訊息統計：');
    console.log(`   - 歡迎訊息：${welcomeMessage.quickReply?.items.length || 0} 個 Quick Reply 選項`);
    roles.forEach(role => {
      const msg = createRoleBasedFollowUpMessage(role);
      console.log(`   - ${role} 後續訊息：${msg.quickReply?.items.length || 0} 個 Quick Reply 選項`);
    });
  } else {
    console.log(`❌ 發現 ${allErrors.length} 個錯誤，${allWarnings.length} 個警告`);
    process.exit(1);
  }
  
  console.log('\n✨ 驗證完成！');
}

// Run validation
main();

