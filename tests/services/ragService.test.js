/**
 * RAG Service Unit Tests
 * Tests for Task 1.1: Legal RAG Vector Database - Vector DB Operations
 * @module tests/services/ragService.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock ChromaDB client
const mockUpsert = jest.fn().mockResolvedValue(undefined);
const mockQuery = jest.fn().mockResolvedValue({
  ids: [['chunk1', 'chunk2']],
  documents: [['這是測試文件內容', '這是第二個文件塊']],
  metadatas: [[
    {
      law_name: 'PatientAutonomyAct',
      article_number: '第1條',
      section: '',
      chunk_index: 0,
      source_file: 'test.md',
    },
    {
      law_name: 'PatientAutonomyAct',
      article_number: '第2條',
      section: '',
      chunk_index: 1,
      source_file: 'test.md',
    },
  ]],
  distances: [[0.1, 0.2]], // Low distance = high similarity
});

const mockCount = jest.fn().mockResolvedValue(10);
const mockDeleteCollection = jest.fn().mockResolvedValue(undefined);
const mockCreateCollection = jest.fn().mockResolvedValue({ name: 'legal_documents' });

const mockCollection = {
  upsert: mockUpsert,
  query: mockQuery,
  count: mockCount,
  name: 'legal_documents',
};

const mockGetOrCreateCollection = jest.fn().mockResolvedValue(mockCollection);
const mockGetCollection = jest.fn().mockResolvedValue(mockCollection);

const mockChromaClient = {
  getOrCreateCollection: mockGetOrCreateCollection,
  getCollection: mockGetCollection,
  deleteCollection: mockDeleteCollection,
  createCollection: mockCreateCollection,
};

const mockDefaultEmbeddingFunction = jest.fn();

// Mock chromadb module
await jest.unstable_mockModule('chromadb', () => ({
  __esModule: true,
  ChromaClient: jest.fn().mockImplementation(() => mockChromaClient),
}));

await jest.unstable_mockModule('@chroma-core/default-embed', () => ({
  __esModule: true,
  DefaultEmbeddingFunction: jest.fn().mockImplementation(() => mockDefaultEmbeddingFunction),
}));

// Mock embeddings utility
const mockGenerateEmbedding = jest.fn().mockResolvedValue(new Array(1536).fill(0.1));
const mockGetEmbeddingDimension = jest.fn().mockReturnValue(1536);

await jest.unstable_mockModule(resolve(rootDir, 'src/utils/embeddings.js'), () => ({
  __esModule: true,
  generateEmbedding: mockGenerateEmbedding,
  getEmbeddingDimension: mockGetEmbeddingDimension,
}));

// Mock legal document models
const mockFormatQueryResponse = jest.fn((chunk, similarity) => ({
  formatted: `相似度: ${similarity.toFixed(2)}, 內容: ${chunk.chunkText}`,
}));

const mockFormatArticleReference = jest.fn((metadata) => 
  `${metadata.lawName} ${metadata.articleNumber}`
);

await jest.unstable_mockModule(resolve(rootDir, 'src/models/legalDocument.js'), () => ({
  __esModule: true,
  formatQueryResponse: mockFormatQueryResponse,
  formatArticleReference: mockFormatArticleReference,
  createChunkId: jest.fn((lawName, article, index, file) => 
    `${lawName}_${article}_${index}_${file}`
  ),
}));

describe('RAG Service', () => {
  let addDocumentsToVectorDB, queryVectorDB, getCollectionStats, clearVectorDB;

  beforeAll(async () => {
    // Set environment variables
    process.env.CHROMA_COLLECTION_NAME = 'test_legal_documents';
    process.env.CHROMA_URL = '';
    
    // Import service after mocks are set up
    const module = await import('../../src/services/ragService.js');
    addDocumentsToVectorDB = module.addDocumentsToVectorDB;
    queryVectorDB = module.queryVectorDB;
    getCollectionStats = module.getCollectionStats;
    clearVectorDB = module.clearVectorDB;
  });

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
  });

  describe('addDocumentsToVectorDB', () => {
    it('should add documents to vector database', async () => {
      const testChunks = [
        {
          id: 'chunk1',
          chunkText: '這是測試文件內容',
          embedding: new Array(1536).fill(0.1),
          metadata: {
            lawName: 'PatientAutonomyAct',
            articleNumber: '第1條',
            section: '',
            chunkIndex: 0,
            sourceFile: 'test.md',
          },
        },
      ];

      const result = await addDocumentsToVectorDB(testChunks);

      expect(result).toEqual({ success: true, count: 1 });
      expect(mockUpsert).toHaveBeenCalledTimes(1);
      
      const upsertCall = mockUpsert.mock.calls[0][0];
      expect(upsertCall.ids).toEqual(['chunk1']);
      expect(upsertCall.documents).toEqual(['這是測試文件內容']);
      expect(upsertCall.embeddings).toHaveLength(1);
    });

    it('should return success with count 0 for empty chunks', async () => {
      const result = await addDocumentsToVectorDB([]);

      expect(result).toEqual({ success: true, count: 0 });
      expect(mockUpsert).not.toHaveBeenCalled();
    });

    it('should handle multiple chunks', async () => {
      const testChunks = [
        {
          id: 'chunk1',
          chunkText: '內容1',
          embedding: new Array(1536).fill(0.1),
          metadata: {
            lawName: 'PatientAutonomyAct',
            articleNumber: '第1條',
            chunkIndex: 0,
            sourceFile: 'test.md',
          },
        },
        {
          id: 'chunk2',
          chunkText: '內容2',
          embedding: new Array(1536).fill(0.2),
          metadata: {
            lawName: 'HospicePalliativeCareAct',
            articleNumber: '第2條',
            chunkIndex: 1,
            sourceFile: 'test.md',
          },
        },
      ];

      const result = await addDocumentsToVectorDB(testChunks);

      expect(result).toEqual({ success: true, count: 2 });
      expect(mockUpsert).toHaveBeenCalledTimes(1);
    });

    it('should throw error on failure', async () => {
      mockUpsert.mockRejectedValueOnce(new Error('Database error'));

      const testChunks = [
        {
          id: 'chunk1',
          chunkText: '內容',
          embedding: new Array(1536).fill(0.1),
          metadata: {
            lawName: 'PatientAutonomyAct',
            articleNumber: '第1條',
            chunkIndex: 0,
            sourceFile: 'test.md',
          },
        },
      ];

      await expect(addDocumentsToVectorDB(testChunks)).rejects.toThrow();
    });
  });

  describe('queryVectorDB', () => {
    it('should query vector database and return results', async () => {
      const queryText = '病人自主權利';
      const options = {
        lawFilter: 'all',
        topK: 5,
        minSimilarity: 0.7,
      };

      const results = await queryVectorDB(queryText, options);

      expect(mockGenerateEmbedding).toHaveBeenCalledWith(queryText);
      expect(mockQuery).toHaveBeenCalled();
      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      
      // Check result structure
      const firstResult = results[0];
      expect(firstResult).toHaveProperty('chunk');
      expect(firstResult).toHaveProperty('similarity');
      expect(firstResult).toHaveProperty('formattedResponse');
      expect(firstResult).toHaveProperty('articleReference');
    });

    it('should filter by law type', async () => {
      const queryText = '測試查詢';
      const options = {
        lawFilter: 'PatientAutonomyAct',
        topK: 5,
        minSimilarity: 0.5,
      };

      await queryVectorDB(queryText, options);

      const queryCall = mockQuery.mock.calls[0][0];
      expect(queryCall.where).toEqual({ law_name: 'PatientAutonomyAct' });
    });

    it('should use default options when not provided', async () => {
      const queryText = '測試查詢';

      await queryVectorDB(queryText);

      const queryCall = mockQuery.mock.calls[0][0];
      expect(queryCall.nResults).toBe(5); // Default topK
      expect(queryCall.where).toBeUndefined(); // Default 'all' filter
    });

    it('should filter results by minimum similarity', async () => {
      // Mock distances that result in low similarities
      mockQuery.mockResolvedValueOnce({
        ids: [['chunk1', 'chunk2']],
        documents: [['內容1', '內容2']],
        metadatas: [[
          { law_name: 'PatientAutonomyAct', article_number: '第1條', section: '', chunk_index: 0, source_file: 'test.md' },
          { law_name: 'PatientAutonomyAct', article_number: '第2條', section: '', chunk_index: 1, source_file: 'test.md' },
        ]],
        distances: [[0.4, 0.8]], // Low similarity (1 - distance < 0.7)
      });

      const queryText = '測試';
      const options = {
        minSimilarity: 0.7,
        topK: 5,
      };

      const results = await queryVectorDB(queryText, options);

      // Results with similarity < 0.7 should be filtered out
      results.forEach(result => {
        expect(result.similarity).toBeGreaterThanOrEqual(0.7);
      });
    });

    it('should throw error on query failure', async () => {
      // Reset mock to default resolved value first
      mockQuery.mockReset();
      mockQuery.mockRejectedValueOnce(new Error('Query error'));

      const queryText = '測試查詢';

      // Disable cache to ensure the query is actually executed
      await expect(queryVectorDB(queryText, { useCache: false })).rejects.toThrow();
    });
  });

  describe('getCollectionStats', () => {
    it('should return collection statistics', async () => {
      const stats = await getCollectionStats();

      expect(mockCount).toHaveBeenCalled();
      expect(stats).toHaveProperty('count');
      expect(stats).toHaveProperty('name');
      expect(stats.count).toBe(10);
      expect(stats.name).toBe('legal_documents');
    });

    it('should throw error on failure', async () => {
      mockCount.mockRejectedValueOnce(new Error('Count error'));

      await expect(getCollectionStats()).rejects.toThrow();
    });
  });

  describe('clearVectorDB', () => {
    it('should clear the vector database', async () => {
      const result = await clearVectorDB();

      expect(mockDeleteCollection).toHaveBeenCalled();
      expect(mockCreateCollection).toHaveBeenCalled();
      expect(result).toEqual({ success: true });
    });

    it('should throw error on failure', async () => {
      mockDeleteCollection.mockRejectedValueOnce(new Error('Delete error'));

      await expect(clearVectorDB()).rejects.toThrow();
    });
  });
});
