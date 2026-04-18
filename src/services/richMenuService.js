import { readFileSync, existsSync } from 'fs';
import { getClient } from './lineService.js';
import { logError } from '../utils/logger.js';
import dotenv from 'dotenv';

dotenv.config();

// Rich Menu 配置快取
let defaultRichMenuId = null;

/**
 * 建立預設 Rich Menu 配置（3x2 佈局）
 * @returns {Object} Rich Menu 配置物件
 */
export function createDefaultRichMenuConfig() {
  const appUrl = process.env.APP_URL || 'https://taiwancares.com';
  const liffId = process.env.LIFF_ID;
  const legacyLiffId = process.env.LIFF_ID_LEGACY_RECORDING || liffId;
  const nursingStationUrl = process.env.NURSING_STATION_URL || 'line://ti/p/@228jnbec';
  
  // 6 個功能區域佈局（3x2）
  // 總尺寸：2500x1686px
  // 第一行：3 個圖示，每個寬度 833px
  // 第二行：3 個圖示，每個寬度 833px
  const areaHeight = 843;
  const areaWidth = 833; // (2500 - 2) / 3 ≈ 833
  
  return {
    size: {
      width: 2500,
      height: 1686,
    },
    selected: false, // 設為 false，使用 setDefaultRichMenu 設定為預設
    name: '安寧照護主選單',
    chatBarText: '功能選單',
    areas: [
      // 第一行：3 個圖示
      {
        bounds: {
          x: 0,
          y: 0,
          width: areaWidth,
          height: areaHeight,
        },
        action: {
          type: 'postback',
          data: 'action=legal_query',
          label: '法律查詢',
          displayText: '查詢法律條文',
        },
      },
      {
        bounds: {
          x: areaWidth + 1, // 834
          y: 0,
          width: areaWidth,
          height: areaHeight,
        },
        action: {
          type: 'postback',
          data: 'action=wish_list',
          label: '遺願清單',
          displayText: '查看遺願清單',
        },
      },
      {
        bounds: {
          x: (areaWidth + 1) * 2, // 1667
          y: 0,
          width: areaWidth,
          height: areaHeight,
        },
        action: {
          type: 'uri',
          uri: legacyLiffId 
            ? `https://liff.line.me/${legacyLiffId}`
            : `${appUrl}/liff/legacy-recording.html`,
          label: '數位遺言',
        },
      },
      // 第二行：3 個圖示
      {
        bounds: {
          x: 0,
          y: areaHeight + 1, // 844
          width: areaWidth,
          height: areaHeight,
        },
        action: {
          type: 'postback',
          data: 'action=weekly_report',
          label: '週報功能',
          displayText: '查詢週報',
        },
      },
      {
        bounds: {
          x: areaWidth + 1, // 834
          y: areaHeight + 1, // 844
          width: areaWidth,
          height: areaHeight,
        },
        action: {
          type: 'postback',
          data: 'action=settings_help',
          label: '設定/幫助',
          displayText: '查看設定與幫助',
        },
      },
      {
        bounds: {
          x: (areaWidth + 1) * 2, // 1667
          y: areaHeight + 1, // 844
          width: areaWidth,
          height: areaHeight,
        },
        action: {
          type: 'uri',
          uri: nursingStationUrl,
          label: '聯絡護理站',
        },
      },
    ],
  };
}

/**
 * 上傳 Rich Menu 圖片
 * @param {string} richMenuId - Rich Menu ID
 * @param {string} imagePath - 圖片檔案路徑
 * @returns {Promise<void>}
 */
export async function uploadRichMenuImage(richMenuId, imagePath) {
  try {
    const client = await getClient();
    
    // 檢查圖片檔案是否存在
    if (!existsSync(imagePath)) {
      throw new Error(`Rich Menu 圖片檔案不存在: ${imagePath}`);
    }
    
    // 讀取圖片檔案
    const imageBuffer = readFileSync(imagePath);
    
    // 檢查圖片大小（LINE 限制 1MB）
    const maxSize = 1024 * 1024; // 1MB
    if (imageBuffer.length > maxSize) {
      throw new Error(`Rich Menu 圖片大小超過限制（1MB），目前大小：${(imageBuffer.length / 1024).toFixed(2)}KB`);
    }
    
    // 上傳圖片
    await client.setRichMenuImage(richMenuId, imageBuffer);
    
    console.log(`✅ Rich Menu 圖片上傳成功: ${richMenuId}`);
  } catch (error) {
    logError(error, {
      context: 'upload_rich_menu_image',
      richMenuId,
      imagePath,
    });
    throw error;
  }
}

/**
 * 建立 Rich Menu
 * @param {Object} config - Rich Menu 配置
 * @returns {Promise<string>} Rich Menu ID
 */
export async function createRichMenu(config) {
  try {
    const client = await getClient();
    const richMenuId = await client.createRichMenu(config);
    
    console.log(`✅ Rich Menu 建立成功: ${richMenuId}`);
    return richMenuId;
  } catch (error) {
    logError(error, {
      context: 'create_rich_menu',
      config: JSON.stringify(config),
    });
    throw error;
  }
}

/**
 * 設定為預設 Rich Menu
 * @param {string} richMenuId - Rich Menu ID
 * @returns {Promise<void>}
 */
export async function setDefaultRichMenu(richMenuId) {
  try {
    const client = await getClient();
    await client.setDefaultRichMenu(richMenuId);
    
    console.log(`✅ 預設 Rich Menu 設定成功: ${richMenuId}`);
    defaultRichMenuId = richMenuId;
  } catch (error) {
    logError(error, {
      context: 'set_default_rich_menu',
      richMenuId,
    });
    throw error;
  }
}

/**
 * 取得 Rich Menu 資訊
 * @param {string} richMenuId - Rich Menu ID
 * @returns {Promise<Object|null>} Rich Menu 資訊，如果不存在則返回 null
 */
export async function getRichMenu(richMenuId) {
  try {
    const client = await getClient();
    const richMenu = await client.getRichMenu(richMenuId);
    return richMenu;
  } catch (error) {
    // 如果 Rich Menu 不存在，LINE API 會返回 404
    if (error.statusCode === 404) {
      console.warn(`⚠️  Rich Menu not found: ${richMenuId} (404)`);
      return null;
    }
    logError(error, {
      context: 'get_rich_menu',
      richMenuId,
    });
    throw error;
  }
}

/**
 * 取得預設 Rich Menu ID
 * @returns {Promise<string|null>} 預設 Rich Menu ID，如果不存在則返回 null
 */
export async function getDefaultRichMenuId() {
  try {
    const client = await getClient();
    const richMenuId = await client.getDefaultRichMenuId();
    return richMenuId;
  } catch (error) {
    // 如果沒有預設 Rich Menu，LINE API 會返回 404
    if (error.statusCode === 404) {
      return null;
    }
    logError(error, {
      context: 'get_default_rich_menu_id',
    });
    throw error;
  }
}

/**
 * 刪除 Rich Menu
 * @param {string} richMenuId - Rich Menu ID
 * @returns {Promise<void>}
 */
export async function deleteRichMenu(richMenuId) {
  try {
    const client = await getClient();
    await client.deleteRichMenu(richMenuId);
    
    console.log(`✅ Rich Menu 刪除成功: ${richMenuId}`);
  } catch (error) {
    logError(error, {
      context: 'delete_rich_menu',
      richMenuId,
    });
    throw error;
  }
}

/**
 * 列出所有 Rich Menu
 * @returns {Promise<Array>} Rich Menu 列表
 */
export async function listRichMenus() {
  try {
    const client = await getClient();
    const richMenuList = await client.getRichMenuList();
    return richMenuList.richmenus || [];
  } catch (error) {
    logError(error, {
      context: 'list_rich_menus',
    });
    throw error;
  }
}

/**
 * 初始化預設 Rich Menu
 * 檢查是否已有預設 Rich Menu，如果沒有則建立並設定
 * @param {string} imagePath - Rich Menu 圖片路徑（可選，如果沒有則跳過圖片上傳）
 * @returns {Promise<string|null>} Rich Menu ID，如果初始化失敗則返回 null
 */
export async function initializeDefaultRichMenu(imagePath = null) {
  try {
    // 檢查是否已有預設 Rich Menu
    const existingRichMenuId = await getDefaultRichMenuId();
    
    if (existingRichMenuId) {
      console.log(`ℹ️  預設 Rich Menu 已存在: ${existingRichMenuId}`);
      defaultRichMenuId = existingRichMenuId;
      return existingRichMenuId;
    }
    
    // 建立新的 Rich Menu
    const config = createDefaultRichMenuConfig();
    const richMenuId = await createRichMenu(config);
    
    // 如果有提供圖片路徑，則上傳圖片
    if (imagePath) {
      try {
        await uploadRichMenuImage(richMenuId, imagePath);
      } catch (imageError) {
        console.warn(`⚠️  Rich Menu 圖片上傳失敗，但 Rich Menu 已建立: ${imageError.message}`);
        // 繼續執行，即使圖片上傳失敗
      }
    } else {
      console.warn('⚠️  未提供 Rich Menu 圖片路徑，將使用無圖片的 Rich Menu');
    }
    
    // 設定為預設 Rich Menu
    await setDefaultRichMenu(richMenuId);
    
    console.log(`✅ 預設 Rich Menu 初始化完成: ${richMenuId}`);
    return richMenuId;
  } catch (error) {
    logError(error, {
      context: 'initialize_default_rich_menu',
      imagePath,
    });
    // 不拋出錯誤，避免影響其他功能
    console.error('❌ Rich Menu 初始化失敗:', error.message);
    return null;
  }
}

/**
 * 將 Rich Menu 連結到特定用戶（Per-User Rich Menu）
 * 根據官方文件，per-user rich menu 的顯示優先級高於預設 rich menu
 * @param {string} userId - 用戶 ID
 * @param {string} richMenuId - Rich Menu ID
 * @returns {Promise<void>}
 */
export async function linkRichMenuToUser(userId, richMenuId) {
  try {
    // Verify rich menu exists before linking
    const richMenu = await getRichMenu(richMenuId);
    if (!richMenu) {
      throw new Error(`Rich Menu not found: ${richMenuId}. Cannot link to user ${userId}`);
    }
    
    const client = await getClient();
    await client.linkRichMenuToUser(userId, richMenuId);
    
    console.log(`✅ Rich Menu 已連結到用戶: ${userId} -> ${richMenuId}`);
  } catch (error) {
    // Handle 404 errors gracefully
    if (error.statusCode === 404 || error.message.includes('not found')) {
      console.error(`❌ Cannot link Rich Menu ${richMenuId} to user ${userId}: Rich Menu does not exist`);
      throw new Error(`Rich Menu ${richMenuId} does not exist. Please deploy a rich menu first.`);
    }
    logError(error, {
      context: 'link_rich_menu_to_user',
      userId,
      richMenuId,
    });
    throw error;
  }
}

/**
 * 取消用戶的 Rich Menu 連結
 * 取消後，如果存在預設 Rich Menu，將顯示預設 Rich Menu
 * @param {string} userId - 用戶 ID
 * @returns {Promise<void>}
 */
export async function unlinkRichMenuFromUser(userId) {
  try {
    const client = await getClient();
    await client.unlinkRichMenuFromUser(userId);
    
    console.log(`✅ Rich Menu 已從用戶取消連結: ${userId}`);
  } catch (error) {
    logError(error, {
      context: 'unlink_rich_menu_from_user',
      userId,
    });
    throw error;
  }
}

/**
 * 取得用戶的 Rich Menu ID
 * @param {string} userId - 用戶 ID
 * @returns {Promise<string|null>} Rich Menu ID，如果用戶沒有連結的 Rich Menu 則返回 null
 */
export async function getUserRichMenuId(userId) {
  try {
    const client = await getClient();
    const richMenuId = await client.getRichMenuIdOfUser(userId);
    return richMenuId;
  } catch (error) {
    // 如果用戶沒有連結的 Rich Menu，LINE API 會返回 404
    if (error.statusCode === 404) {
      return null;
    }
    logError(error, {
      context: 'get_user_rich_menu_id',
      userId,
    });
    throw error;
  }
}

/**
 * 確保用戶的 Rich Menu 已設置（使用 Per-User Rich Menu）
 * 優先使用 per-user rich menu，如果不存在則使用預設 rich menu
 * @param {string} userId - 用戶 ID
 * @returns {Promise<boolean>} 如果 Rich Menu 已設置則返回 true
 */
export async function ensureUserRichMenu(userId) {
  try {
    // 檢查用戶是否已有 per-user rich menu
    const userRichMenuId = await getUserRichMenuId(userId);
    if (userRichMenuId) {
      // Verify the rich menu still exists
      const richMenu = await getRichMenu(userRichMenuId);
      if (richMenu) {
        console.log(`ℹ️  用戶已有 per-user Rich Menu: ${userId} -> ${userRichMenuId}`);
        return true;
      } else {
        // Rich menu was deleted, unlink it and continue to set up a new one
        console.warn(`⚠️  User's rich menu ${userRichMenuId} no longer exists, will set up new one`);
        try {
          await unlinkRichMenuFromUser(userId);
        } catch (unlinkError) {
          // Ignore unlink errors (might already be unlinked)
        }
      }
    }
    
    // 如果沒有 per-user rich menu，確保有預設 rich menu
    let richMenuId = defaultRichMenuId;
    
    if (!richMenuId) {
      const existingRichMenuId = await getDefaultRichMenuId();
      if (existingRichMenuId) {
        // Verify the default rich menu still exists
        const richMenu = await getRichMenu(existingRichMenuId);
        if (richMenu) {
          richMenuId = existingRichMenuId;
          defaultRichMenuId = existingRichMenuId;
        } else {
          // Default rich menu was deleted, clear cache
          console.warn(`⚠️  Default rich menu ${existingRichMenuId} no longer exists`);
          defaultRichMenuId = null;
        }
      }
      
      if (!richMenuId) {
        // 如果沒有預設 rich menu，初始化一個
        const { join } = await import('path');
        const defaultImagePath = join(process.cwd(), 'assets', 'images', 'rich-menu-default.png');
        richMenuId = await initializeDefaultRichMenu(defaultImagePath);
        if (!richMenuId) {
          return false;
        }
      }
    }
    
    // 將 rich menu 連結到用戶（使用 per-user rich menu）
    await linkRichMenuToUser(userId, richMenuId);
    return true;
  } catch (error) {
    logError(error, {
      context: 'ensure_user_rich_menu',
      userId,
    });
    // 不拋出錯誤，避免影響其他功能
    return false;
  }
}

/**
 * 確保預設 Rich Menu 已設置
 * 這是一個輕量級的檢查函數，用於在 handleFollow 中快速檢查
 * @returns {Promise<boolean>} 如果 Rich Menu 已設置則返回 true
 */
export async function ensureDefaultRichMenu() {
  try {
    // 如果已經有快取的 Rich Menu ID，驗證它仍然存在
    if (defaultRichMenuId) {
      const richMenu = await getRichMenu(defaultRichMenuId);
      if (richMenu) {
        return true;
      } else {
        // Rich menu was deleted, clear cache
        console.warn(`⚠️  Cached rich menu ${defaultRichMenuId} no longer exists`);
        defaultRichMenuId = null;
      }
    }
    
    // 檢查是否有預設 Rich Menu
    const existingRichMenuId = await getDefaultRichMenuId();
    
    if (existingRichMenuId) {
      // Verify it still exists
      const richMenu = await getRichMenu(existingRichMenuId);
      if (richMenu) {
        defaultRichMenuId = existingRichMenuId;
        return true;
      } else {
        console.warn(`⚠️  Default rich menu ${existingRichMenuId} no longer exists`);
      }
    }
    
    // 如果沒有，嘗試初始化（使用預設圖片路徑）
    const { join } = await import('path');
    const defaultImagePath = join(process.cwd(), 'assets', 'images', 'rich-menu-default.png');
    const richMenuId = await initializeDefaultRichMenu(defaultImagePath);
    if (richMenuId) {
      defaultRichMenuId = richMenuId;
    }
    return richMenuId !== null;
  } catch (error) {
    logError(error, {
      context: 'ensure_default_rich_menu',
    });
    // 不拋出錯誤，避免影響其他功能
    return false;
  }
}

