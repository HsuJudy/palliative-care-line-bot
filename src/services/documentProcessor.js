/**
 * Document processing service for legal documents
 * @module services/documentProcessor
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';
import { createChunkId } from '../models/legalDocument.js';

// Dynamic import for pdf-parse (ESM compatibility)
let pdfParse = null;
async function getPdfParse() {
  if (!pdfParse) {
    const pdfParseModule = await import('pdf-parse');
    pdfParse = pdfParseModule.default || pdfParseModule;
  }
  return pdfParse;
}

/**
 * Extract text from a file based on its extension
 * @param {string} filePath - Path to the file
 * @returns {Promise<string>} Extracted text content
 */
async function extractTextFromFile(filePath) {
  const ext = extname(filePath).toLowerCase();
  
  try {
    if (ext === '.pdf') {
      const pdfParser = await getPdfParse();
      const dataBuffer = readFileSync(filePath);
      const data = await pdfParser(dataBuffer);
      return data.text;
    } else if (ext === '.txt' || ext === '.md') {
      return readFileSync(filePath, 'utf-8');
    } else {
      throw new Error(`不支援的檔案格式：${ext}`);
    }
  } catch (error) {
    console.error(`Error extracting text from ${filePath}:`, error);
    throw new Error(`無法讀取檔案 ${filePath}：${error.message}`);
  }
}

/**
 * Parse article number from text (e.g., "第1條", "第一條", "Article 1")
 * @param {string} text - Text to parse
 * @returns {string|null} Article number if found
 */
function parseArticleNumber(text) {
  // Match patterns like "第1條", "第一條", "Article 1", etc.
  const patterns = [
    /第\s*(\d+)\s*條/,
    /第\s*([一二三四五六七八九十百千萬]+)\s*條/,
    /Article\s*(\d+)/i,
    /條文\s*(\d+)/,
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return `第${match[1]}條`;
    }
  }
  
  return null;
}

/**
 * Determine law name from file name or content
 * @param {string} fileName - File name
 * @param {string} content - File content (first 500 chars)
 * @returns {'PatientAutonomyAct'|'HospicePalliativeCareAct'|null} Law name
 */
function determineLawName(fileName, content) {
  const lowerFileName = fileName.toLowerCase();
  const lowerContent = content.substring(0, 500).toLowerCase();
  
  // Check for Patient Autonomy Act (病人自主權利法)
  if (
    lowerFileName.includes('病人自主') ||
    lowerFileName.includes('patient') ||
    lowerFileName.includes('autonomy') ||
    lowerContent.includes('病人自主權利法')
  ) {
    return 'PatientAutonomyAct';
  }
  
  // Check for Hospice Palliative Care Act (安寧緩和醫療條例)
  if (
    lowerFileName.includes('安寧') ||
    lowerFileName.includes('緩和') ||
    lowerFileName.includes('hospice') ||
    lowerFileName.includes('palliative') ||
    lowerContent.includes('安寧緩和醫療條例')
  ) {
    return 'HospicePalliativeCareAct';
  }
  
  return null;
}

/**
 * Split text into chunks with overlap for context preservation
 * @param {string} text - Text to split
 * @param {number} [chunkSize=500] - Target chunk size in characters
 * @param {number} [chunkOverlap=50] - Overlap between chunks
 * @returns {string[]} Array of text chunks
 */
function splitTextIntoChunks(text, chunkSize = 500, chunkOverlap = 50) {
  const chunks = [];
  const separators = ['\n\n', '\n', '。', '，', ' '];
  
  let currentChunk = '';
  let currentIndex = 0;
  
  while (currentIndex < text.length) {
    // Try to find the best separator to split on
    let bestSplitIndex = -1;
    let bestSeparator = '';
    
    for (const separator of separators) {
      const index = text.indexOf(separator, currentIndex);
      if (index !== -1 && index < currentIndex + chunkSize) {
        if (bestSplitIndex === -1 || index > bestSplitIndex) {
          bestSplitIndex = index;
          bestSeparator = separator;
        }
      }
    }
    
    // If no separator found within chunk size, split at chunk size
    if (bestSplitIndex === -1) {
      bestSplitIndex = Math.min(currentIndex + chunkSize, text.length);
      bestSeparator = '';
    }
    
    // Add text to current chunk
    const chunkText = text.substring(currentIndex, bestSplitIndex + bestSeparator.length);
    currentChunk += chunkText;
    
    // If chunk is large enough, save it and start new chunk with overlap
    if (currentChunk.length >= chunkSize || bestSplitIndex >= text.length - 1) {
      if (currentChunk.trim().length > 0) {
        chunks.push(currentChunk.trim());
      }
      
      // Start new chunk with overlap
      const overlapStart = Math.max(0, bestSplitIndex - chunkOverlap);
      currentChunk = text.substring(overlapStart, bestSplitIndex + bestSeparator.length);
      currentIndex = bestSplitIndex + bestSeparator.length;
    } else {
      currentIndex = bestSplitIndex + bestSeparator.length;
    }
  }
  
  // Add remaining chunk
  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks.filter(chunk => chunk.length > 0);
}

/**
 * Process a single legal document file
 * @param {string} filePath - Path to the document file
 * @returns {Promise<Array<{chunkText: string, metadata: Object}>>} Processed chunks with metadata
 */
export async function processLegalDocument(filePath) {
  try {
    // Extract text from file
    const text = await extractTextFromFile(filePath);
    
    // Determine law name
    const fileName = filePath.split('/').pop();
    const lawName = determineLawName(fileName, text);
    
    if (!lawName) {
      console.warn(`無法確定法律名稱：${fileName}，將跳過此檔案`);
      return [];
    }
    
    // Split into chunks
    const chunks = splitTextIntoChunks(text, 500, 50);
    
    // Process each chunk and extract metadata
    const processedChunks = [];
    let currentArticleNumber = null;
    
    for (let i = 0; i < chunks.length; i++) {
      const chunkText = chunks[i].trim();
      
      if (!chunkText) continue;
      
      // Try to extract article number from chunk
      const articleNumber = parseArticleNumber(chunkText) || currentArticleNumber || '未知條文';
      if (parseArticleNumber(chunkText)) {
        currentArticleNumber = articleNumber;
      }
      
      const chunkId = createChunkId(lawName, articleNumber, i, fileName);
      
      processedChunks.push({
        chunkText,
        metadata: {
          lawName,
          articleNumber,
          sourceFile: fileName,
          chunkIndex: i,
        },
        id: chunkId,
      });
    }
    
    return processedChunks;
  } catch (error) {
    console.error(`Error processing document ${filePath}:`, error);
    throw error;
  }
}

/**
 * Process all legal documents in a directory
 * @param {string} directoryPath - Path to directory containing legal documents
 * @returns {Promise<Array<{chunkText: string, metadata: Object, id: string}>>} All processed chunks
 */
export async function processLegalDocumentsDirectory(directoryPath) {
  try {
    const files = readdirSync(directoryPath);
    const allChunks = [];
    
    for (const file of files) {
      const filePath = join(directoryPath, file);
      const stats = statSync(filePath);
      
      // Skip directories
      if (stats.isDirectory()) {
        continue;
      }
      
      // Process supported file types
      const ext = extname(file).toLowerCase();
      if (['.pdf', '.txt', '.md'].includes(ext)) {
        console.log(`處理檔案：${file}`);
        const chunks = await processLegalDocument(filePath);
        allChunks.push(...chunks);
      } else {
        console.log(`跳過不支援的檔案：${file}`);
      }
    }
    
    return allChunks;
  } catch (error) {
    console.error(`Error processing directory ${directoryPath}:`, error);
    throw error;
  }
}

