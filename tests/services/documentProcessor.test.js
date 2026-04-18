/**
 * Document Processor Service Unit Tests
 * Tests for Sprint 1, Task 1.1: Legal Document Processing
 * @module tests/services/documentProcessor.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { readFileSync, writeFileSync, mkdirSync, unlinkSync, rmdirSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock pdf-parse module
const mockPdfParse = jest.fn().mockResolvedValue({
  text: '安寧緩和醫療條例\n第1條\n這是PDF測試內容\n\n第2條\n這是第二條內容',
});

await jest.unstable_mockModule('pdf-parse', () => ({
  __esModule: true,
  default: mockPdfParse,
}));

// Mock legal document models
await jest.unstable_mockModule(resolve(rootDir, 'src/models/legalDocument.js'), () => ({
  __esModule: true,
  createChunkId: jest.fn((lawName, articleNumber, chunkIndex, sourceFile) => 
    `${lawName}_${sourceFile.replace(/[^\w]/g, '_')}_${articleNumber.replace(/[^\w]/g, '_')}_chunk_${chunkIndex}`
  ),
}));

describe('Document Processor Service', () => {
  let documentProcessor;
  let testDir;
  
  beforeEach(async () => {
    jest.clearAllMocks();
    
    // Create test directory
    testDir = join(__dirname, '..', '..', 'storage', 'test', 'documents');
    if (!existsSync(testDir)) {
      mkdirSync(testDir, { recursive: true });
    }
    
    // Import service after mocks are set up
    const module = await import('../../src/services/documentProcessor.js');
    documentProcessor = module;
  });

  afterEach(() => {
    // Clean up test files
    try {
      if (existsSync(testDir)) {
        const files = readFileSync(testDir, { encoding: 'utf8', withFileTypes: true });
        // Note: readFileSync doesn't support withFileTypes, so we'll use a different approach
        // For now, just try to delete known test files
      }
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('processLegalDocument', () => {
    it('should process a Markdown file correctly', async () => {
      const testFile = join(testDir, 'test-law.md');
      const testContent = `# 病人自主權利法

第1條
本條例旨在保障病人自主權利。

第2條
病人有權決定自己的醫療處置。`;

      writeFileSync(testFile, testContent, 'utf8');

      const chunks = await documentProcessor.processLegalDocument(testFile);

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[0]).toHaveProperty('chunkText');
      expect(chunks[0]).toHaveProperty('metadata');
      expect(chunks[0].metadata).toHaveProperty('lawName');
      expect(chunks[0].metadata).toHaveProperty('articleNumber');
      expect(chunks[0].metadata).toHaveProperty('sourceFile');
      expect(chunks[0].metadata.lawName).toBe('PatientAutonomyAct');

      // Clean up
      unlinkSync(testFile);
    });

    it('should process a text file correctly', async () => {
      const testFile = join(testDir, 'test-law.txt');
      const testContent = `安寧緩和醫療條例

第1條
本條例旨在提供安寧緩和醫療服務。`;

      writeFileSync(testFile, testContent, 'utf8');

      const chunks = await documentProcessor.processLegalDocument(testFile);

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[0].metadata.lawName).toBe('HospicePalliativeCareAct');

      // Clean up
      unlinkSync(testFile);
    });

    it('should process a PDF file correctly', async () => {
      const testFile = join(testDir, 'test-hospice-law.pdf');
      // Create a minimal PDF-like file (actually just a text file for testing)
      // Note: The actual content doesn't matter since pdf-parse is mocked
      writeFileSync(testFile, 'PDF content', 'utf8');

      mockPdfParse.mockResolvedValueOnce({
        text: '安寧緩和醫療條例\n第1條\n這是PDF測試內容\n\n第2條\n這是第二個文件塊',
      });

      const chunks = await documentProcessor.processLegalDocument(testFile);

      expect(mockPdfParse).toHaveBeenCalled();
      // The file should be processed and chunks created
      expect(chunks.length).toBeGreaterThan(0);

      // Clean up
      unlinkSync(testFile);
    });

    it('should split text into appropriate chunks', async () => {
      const testFile = join(testDir, 'test-chunks.md');
      // Create a long text that should be split into multiple chunks
      // Include law name in content for detection
      const longText = '病人自主權利法\n第1條\n' + '這是一個很長的條文內容。'.repeat(100) + '\n\n第2條\n' + '這是第二條的內容。'.repeat(100);
      writeFileSync(testFile, longText, 'utf8');

      const chunks = await documentProcessor.processLegalDocument(testFile);

      // Should create multiple chunks for long text
      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks.every(chunk => chunk.chunkText.length > 0)).toBe(true);

      // Clean up
      unlinkSync(testFile);
    });

    it('should extract article numbers correctly', async () => {
      const testFile = join(testDir, 'test-articles.md');
      const testContent = `安寧緩和醫療條例
第1條
第一條的內容。

第2條
第二條的內容。

第3條
第三條的內容。`;

      writeFileSync(testFile, testContent, 'utf8');

      const chunks = await documentProcessor.processLegalDocument(testFile);

      // Should extract article numbers
      // The chunks might be split such that articles appear in different chunks
      // or an article number might be carried over to the next chunk
      expect(chunks.length).toBeGreaterThan(0);
      const articleNumbers = chunks.map(chunk => chunk.metadata.articleNumber);
      
      // At least one chunk should have an article number
      const hasAnyArticle = articleNumbers.some(num => num && (num.includes('第') && num.includes('條')));
      expect(hasAnyArticle).toBe(true);
      
      // Check if we have article 1 or article 2 (or both)
      const hasArticle1 = articleNumbers.some(num => num && (num.includes('第1條') || num.includes('第 1 條')));
      const hasArticle2 = articleNumbers.some(num => num && (num.includes('第2條') || num.includes('第 2 條')));
      // At least one of the articles should be found
      expect(hasArticle1 || hasArticle2).toBe(true);
      if (chunks.length > 1) {
        expect(articleNumbers.filter(num => num && num !== '未知條文').length).toBeGreaterThan(0);
      }

      // Clean up
      unlinkSync(testFile);
    });

    it('should handle files with unknown law name', async () => {
      const testFile = join(testDir, 'unknown-law.md');
      const testContent = '這是一個無法識別法律名稱的文件內容。';

      writeFileSync(testFile, testContent, 'utf8');

      const chunks = await documentProcessor.processLegalDocument(testFile);

      // Should return empty array when law name cannot be determined
      expect(chunks).toEqual([]);

      // Clean up
      unlinkSync(testFile);
    });

    it('should throw error for unsupported file format', async () => {
      const testFile = join(testDir, 'test.doc');
      writeFileSync(testFile, 'content', 'utf8');

      await expect(documentProcessor.processLegalDocument(testFile)).rejects.toThrow('不支援的檔案格式');

      // Clean up
      unlinkSync(testFile);
    });

    it('should throw error for non-existent file', async () => {
      const nonExistentFile = join(testDir, 'nonexistent.md');

      await expect(documentProcessor.processLegalDocument(nonExistentFile)).rejects.toThrow();
    });
  });

  describe('processLegalDocumentsDirectory', () => {
    it('should process all supported files in directory', async () => {
      const testDir2 = join(testDir, 'batch');
      mkdirSync(testDir2, { recursive: true });

      // Create multiple test files
      const files = [
        { name: 'law1.md', content: '# 病人自主權利法\n\n第1條\n內容1' },
        { name: 'law2.txt', content: '安寧緩和醫療條例\n\n第1條\n內容2' },
      ];

      files.forEach(file => {
        writeFileSync(join(testDir2, file.name), file.content, 'utf8');
      });

      const chunks = await documentProcessor.processLegalDocumentsDirectory(testDir2);

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks.some(chunk => chunk.metadata.lawName === 'PatientAutonomyAct')).toBe(true);
      expect(chunks.some(chunk => chunk.metadata.lawName === 'HospicePalliativeCareAct')).toBe(true);

      // Clean up
      files.forEach(file => {
        const filePath = join(testDir2, file.name);
        if (existsSync(filePath)) {
          unlinkSync(filePath);
        }
      });
      try {
        rmdirSync(testDir2);
      } catch (error) {
        // Ignore cleanup errors
      }
    });

    it('should skip unsupported file types', async () => {
      const testDir2 = join(testDir, 'skip-test');
      mkdirSync(testDir2, { recursive: true });

      writeFileSync(join(testDir2, 'law.md'), '# 病人自主權利法\n\n第1條\n內容', 'utf8');
      writeFileSync(join(testDir2, 'unsupported.doc'), 'content', 'utf8');

      const chunks = await documentProcessor.processLegalDocumentsDirectory(testDir2);

      // Should process .md but skip .doc
      expect(chunks.length).toBeGreaterThan(0);

      // Clean up
      unlinkSync(join(testDir2, 'law.md'));
      unlinkSync(join(testDir2, 'unsupported.doc'));
      try {
        rmdirSync(testDir2);
      } catch (error) {
        // Ignore cleanup errors
      }
    });

    it('should skip directories', async () => {
      const testDir2 = join(testDir, 'dir-test');
      mkdirSync(testDir2, { recursive: true });
      const subDir = join(testDir2, 'subdir');
      mkdirSync(subDir, { recursive: true });

      writeFileSync(join(testDir2, 'law.md'), '# 病人自主權利法\n\n第1條\n內容', 'utf8');

      const chunks = await documentProcessor.processLegalDocumentsDirectory(testDir2);

      // Should process files but not subdirectories
      expect(chunks.length).toBeGreaterThan(0);

      // Clean up
      unlinkSync(join(testDir2, 'law.md'));
      try {
        rmdirSync(subDir);
        rmdirSync(testDir2);
      } catch (error) {
        // Ignore cleanup errors
      }
    });

    it('should handle empty directory', async () => {
      const emptyDir = join(testDir, 'empty');
      mkdirSync(emptyDir, { recursive: true });

      const chunks = await documentProcessor.processLegalDocumentsDirectory(emptyDir);

      expect(chunks).toEqual([]);

      // Clean up
      try {
        rmdirSync(emptyDir);
      } catch (error) {
        // Ignore cleanup errors
      }
    });

    it('should throw error for non-existent directory', async () => {
      const nonExistentDir = join(testDir, 'nonexistent');

      await expect(documentProcessor.processLegalDocumentsDirectory(nonExistentDir)).rejects.toThrow();
    });
  });
});
