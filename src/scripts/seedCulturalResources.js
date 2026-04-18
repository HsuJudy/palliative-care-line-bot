/**
 * Seed initial cultural resources data
 * Run this script to populate the cultural_resources table with initial data
 * @module scripts/seedCulturalResources
 */

import { createCulturalResource } from '../services/culturalService.js';
import { getDatabase } from '../database/db.js';

// Initial cultural resources data
const initialResources = [
  // Indigenous resources
  {
    resourceType: 'consultant',
    targetCulture: 'ami',
    title: '原住民文化諮詢師 - 阿美族',
    description: '提供阿美族傳統臨終儀式與喪葬習俗諮詢服務，協助家屬理解與規劃符合文化傳統的照護方式。',
    contactInfo: {
      phone: '02-1234-5678',
      email: 'cultural-consultant@example.com',
    },
    language: 'zh-TW',
  },
  {
    resourceType: 'organization',
    targetCulture: 'indigenous',
    title: '原住民文化關懷協會',
    description: '提供原住民家庭在臨終照護期間的文化支援與資源轉介服務。',
    resourceUrl: 'https://example.com/indigenous-care',
    language: 'zh-TW',
  },
  {
    resourceType: 'document',
    targetCulture: 'paiwan',
    title: '排灣族喪葬習俗指南',
    description: '詳細說明排灣族傳統喪葬儀式、禁忌與家族決策模式的相關文件。',
    resourceUrl: 'https://example.com/paiwan-guide',
    language: 'zh-TW',
  },
  
  // New immigrant resources
  {
    resourceType: 'consultant',
    targetCulture: 'vietnam',
    title: '新住民文化諮詢師 - 越南',
    description: '提供越南籍新住民家庭臨終照護諮詢服務，支援越南語溝通與文化敏感照護規劃。',
    contactInfo: {
      phone: '02-2345-6789',
      email: 'vietnamese-consultant@example.com',
    },
    language: 'vi',
  },
  {
    resourceType: 'consultant',
    targetCulture: 'indonesia',
    title: '新住民文化諮詢師 - 印尼',
    description: '提供印尼籍新住民家庭臨終照護諮詢服務，支援印尼語溝通與伊斯蘭文化習俗規劃。',
    contactInfo: {
      phone: '02-3456-7890',
      email: 'indonesian-consultant@example.com',
    },
    language: 'id',
  },
  {
    resourceType: 'organization',
    targetCulture: 'vietnam',
    title: '新住民服務中心',
    description: '提供新住民家庭在台灣的醫療權益資訊、語言翻譯服務與文化適應支援。',
    resourceUrl: 'https://example.com/new-immigrant-service',
    language: 'zh-TW',
  },
  {
    resourceType: 'document',
    targetCulture: 'new-immigrant',
    title: '新住民醫療決策權益指南',
    description: '說明新住民在台灣的醫療決策權益、家屬代理權與相關法律規定。',
    resourceUrl: 'https://example.com/new-immigrant-rights',
    language: 'zh-TW',
  },
  
  // General resources
  {
    resourceType: 'link',
    targetCulture: null,
    title: '多元文化照護資源網',
    description: '整合台灣多元文化照護資源的平台，提供各文化背景的臨終照護資訊。',
    resourceUrl: 'https://example.com/multicultural-care',
    language: 'zh-TW',
  },
  {
    resourceType: 'organization',
    targetCulture: null,
    title: '安寧照護文化諮詢服務',
    description: '提供多元文化背景家庭的安寧照護文化諮詢與轉介服務。',
    contactInfo: {
      phone: '02-4567-8901',
      email: 'palliative-cultural@example.com',
    },
    language: 'zh-TW',
  },
  {
    resourceType: 'document',
    targetCulture: 'thailand',
    title: '泰國籍新住民喪葬習俗參考',
    description: '說明泰國文化中的臨終儀式與喪葬習俗，協助家屬規劃符合文化傳統的照護。',
    resourceUrl: 'https://example.com/thai-customs',
    language: 'zh-TW',
  },
];

/**
 * Seed cultural resources
 */
function seedCulturalResources() {
  try {
    console.log('開始匯入初始文化資源資料...');
    
    // Ensure database is initialized
    const db = getDatabase();
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const resourceData of initialResources) {
      try {
        createCulturalResource(resourceData);
        console.log(`✓ 已建立資源：${resourceData.title}`);
        successCount++;
      } catch (error) {
        // Check if error is due to duplicate (resource already exists)
        if (error.message && error.message.includes('UNIQUE constraint')) {
          console.log(`⚠  資源已存在，跳過：${resourceData.title}`);
        } else {
          console.error(`✗ 建立資源失敗：${resourceData.title}`, error.message);
          errorCount++;
        }
      }
    }
    
    console.log(`\n匯入完成！成功：${successCount}，失敗：${errorCount}`);
    
  } catch (error) {
    console.error('匯入過程發生錯誤：', error);
    process.exit(1);
  }
}

// Run the seeding function
seedCulturalResources();

