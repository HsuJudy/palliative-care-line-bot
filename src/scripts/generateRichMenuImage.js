import { createCanvas, loadImage, registerFont } from 'canvas';
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 設計顏色（符合項目風格）
const colors = {
  beige: '#F5F5DC',
  lightBlue: '#E6F3FF',
  primary: '#8B7D6B',
  primaryDark: '#7a6d5d',
  text: '#333333',
  textLight: '#666666',
  white: '#FFFFFF',
  border: '#DDDDDD',
};

// Rich Menu 尺寸
const WIDTH = 2500;
const HEIGHT = 1686;

// 6 個功能區域佈局（3x2）
// 第一行：3 個圖示，每個寬度 833px
// 第二行：3 個圖示，每個寬度 833px
const AREA_WIDTH = 833; // (2500 - 2) / 3 ≈ 833
const AREA_HEIGHT = 843;

// 功能區域配置
const areas = [
  {
    title: '法律查詢',
    icon: '⚖️',
    position: { x: 0, y: 0 },
    width: AREA_WIDTH,
    color: '#8B7D6B',
  },
  {
    title: '遺願清單',
    icon: '📋',
    position: { x: 834, y: 0 },
    width: AREA_WIDTH,
    color: '#8B7D6B',
  },
  {
    title: '數位遺言',
    icon: '🎙️',
    position: { x: 1667, y: 0 },
    width: AREA_WIDTH,
    color: '#8B7D6B',
  },
  {
    title: '週報功能',
    icon: '📊',
    position: { x: 0, y: 844 },
    width: AREA_WIDTH,
    color: '#8B7D6B',
  },
  {
    title: '設定/幫助',
    icon: '⚙️',
    position: { x: 834, y: 844 },
    width: AREA_WIDTH,
    color: '#8B7D6B',
  },
  {
    title: '聯絡護理站',
    icon: '💬',
    position: { x: 1667, y: 844 },
    width: AREA_WIDTH,
    color: '#8B7D6B',
  },
];

/**
 * 生成 Rich Menu 圖片
 */
async function generateRichMenuImage() {
  // 創建畫布
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  // 繪製漸層背景
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, colors.beige);
  gradient.addColorStop(1, colors.lightBlue);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 繪製每個功能區域
  areas.forEach((area, index) => {
    const { x, y } = area.position;

    // 繪製區域背景（白色卡片，帶圓角和陰影效果）
    ctx.save();
    
    // 陰影效果（使用多個陰影來模擬）
    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
    
    // 區域背景（白色，帶圓角）
    ctx.fillStyle = colors.white;
    const cornerRadius = 24;
    const rectX = x + 20;
    const rectY = y + 20;
    const rectWidth = area.width - 40;
    const rectHeight = AREA_HEIGHT - 40;
    
    // 繪製圓角矩形（手動實現，確保兼容性）
    ctx.beginPath();
    ctx.moveTo(rectX + cornerRadius, rectY);
    ctx.lineTo(rectX + rectWidth - cornerRadius, rectY);
    ctx.quadraticCurveTo(rectX + rectWidth, rectY, rectX + rectWidth, rectY + cornerRadius);
    ctx.lineTo(rectX + rectWidth, rectY + rectHeight - cornerRadius);
    ctx.quadraticCurveTo(rectX + rectWidth, rectY + rectHeight, rectX + rectWidth - cornerRadius, rectY + rectHeight);
    ctx.lineTo(rectX + cornerRadius, rectY + rectHeight);
    ctx.quadraticCurveTo(rectX, rectY + rectHeight, rectX, rectY + rectHeight - cornerRadius);
    ctx.lineTo(rectX, rectY + cornerRadius);
    ctx.quadraticCurveTo(rectX, rectY, rectX + cornerRadius, rectY);
    ctx.closePath();
    ctx.fill();
    
    ctx.restore();

    // 繪製區域邊框（可選，使用主色調）
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rectX + cornerRadius, rectY);
    ctx.lineTo(rectX + rectWidth - cornerRadius, rectY);
    ctx.quadraticCurveTo(rectX + rectWidth, rectY, rectX + rectWidth, rectY + cornerRadius);
    ctx.lineTo(rectX + rectWidth, rectY + rectHeight - cornerRadius);
    ctx.quadraticCurveTo(rectX + rectWidth, rectY + rectHeight, rectX + rectWidth - cornerRadius, rectY + rectHeight);
    ctx.lineTo(rectX + cornerRadius, rectY + rectHeight);
    ctx.quadraticCurveTo(rectX, rectY + rectHeight, rectX, rectY + rectHeight - cornerRadius);
    ctx.lineTo(rectX, rectY + cornerRadius);
    ctx.quadraticCurveTo(rectX, rectY, rectX + cornerRadius, rectY);
    ctx.closePath();
    ctx.stroke();

    // 繪製圖示背景圓圈
    const iconSize = 180; // Increased from 120 to 180
    const iconX = x + area.width / 2;
    const iconY = y + AREA_HEIGHT / 2 - 80; // Adjusted position
    
    // 圖示背景（主色調，帶透明度）
    ctx.fillStyle = area.color + '20'; // 20% 透明度
    ctx.beginPath();
    ctx.arc(iconX, iconY, iconSize / 2 + 30, 0, Math.PI * 2); // Increased circle size
    ctx.fill();

    // 繪製圖示（使用 emoji）
    // 注意：canvas 對 emoji 的支持有限，這裡使用較大的字體
    ctx.font = 'bold 150px Arial, "Apple Color Emoji", "Segoe UI Emoji"'; // Increased from 100px to 150px
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(area.icon, iconX, iconY);

    // 繪製標題
    ctx.font = 'bold 56px "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif'; // Increased from 36px to 56px
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    
    // 處理標題中的斜線（設定/幫助）
    const titleLines = area.title.split('/');
    if (titleLines.length > 1) {
      // 多行顯示
      titleLines.forEach((line, lineIndex) => {
        ctx.fillText(
          line,
          iconX,
          iconY + iconSize / 2 + 60 + (lineIndex * 70) // Increased spacing
        );
      });
    } else {
      ctx.fillText(area.title, iconX, iconY + iconSize / 2 + 60); // Increased spacing
    }

    // 繪製裝飾線（可選）
    ctx.strokeStyle = area.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(iconX - 60, iconY + iconSize / 2 + 20);
    ctx.lineTo(iconX + 60, iconY + iconSize / 2 + 20);
    ctx.stroke();
  });

  // 保存圖片
  const outputPath = join(process.cwd(), 'assets', 'images', 'rich-menu-default.png');
  const buffer = canvas.toBuffer('image/png');
  writeFileSync(outputPath, buffer);
  
  console.log(`✅ Rich Menu 圖片已生成: ${outputPath}`);
  console.log(`   尺寸: ${WIDTH}x${HEIGHT}px`);
  console.log(`   檔案大小: ${(buffer.length / 1024).toFixed(2)}KB`);
  
  return outputPath;
}

// 執行生成
generateRichMenuImage().catch(error => {
  console.error('❌ 生成 Rich Menu 圖片失敗:', error);
  process.exit(1);
});

