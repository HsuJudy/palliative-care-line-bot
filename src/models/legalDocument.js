/**
 * Legal Document Data Models
 * @module models/legalDocument
 */

/**
 * @typedef {Object} LegalDocumentChunk
 * @property {string} id - Unique chunk identifier
 * @property {string} chunkText - The text content of the chunk
 * @property {number[]} embedding - Vector embedding for semantic search
 * @property {LegalDocumentMetadata} metadata - Metadata about the chunk
 */

/**
 * @typedef {Object} LegalDocumentMetadata
 * @property {'PatientAutonomyAct'|'HospicePalliativeCareAct'} lawName - Name of the law
 * @property {string} articleNumber - Article number (e.g., "第1條")
 * @property {string} [section] - Optional section identifier
 * @property {string} sourceFile - Source file name
 * @property {number} chunkIndex - Index of this chunk within the article
 */

/**
 * @typedef {Object} LegalQueryResult
 * @property {LegalDocumentChunk} chunk - The matching document chunk
 * @property {number} similarity - Similarity score (0-1)
 * @property {string} formattedResponse - Human-readable formatted response
 * @property {string} articleReference - Article reference (e.g., "病人自主權利法 第1條")
 */

/**
 * @typedef {Object} LegalQueryRequest
 * @property {string} query - User's query text
 * @property {string} [userId] - Optional user ID for logging (de-identified)
 * @property {'PatientAutonomyAct'|'HospicePalliativeCareAct'|'all'} [lawFilter] - Filter by law type
 * @property {number} [topK] - Number of results to return (default: 5)
 */

/**
 * Create a unique chunk ID
 * @param {string} lawName - Law name
 * @param {string} articleNumber - Article number
 * @param {number} chunkIndex - Chunk index
 * @param {string} sourceFile - Source file name (for uniqueness)
 * @returns {string} Unique chunk ID
 */
export function createChunkId(lawName, articleNumber, chunkIndex, sourceFile = '') {
  const normalizedArticle = articleNumber.replace(/[^\w]/g, '_');
  const normalizedFile = sourceFile.replace(/[^\w]/g, '_').replace(/\.[^.]*$/, '');
  // Include source file in ID to ensure uniqueness across different files
  return `${lawName}_${normalizedFile}_${normalizedArticle}_chunk_${chunkIndex}`;
}

/**
 * Format article reference for display
 * @param {LegalDocumentMetadata} metadata - Chunk metadata
 * @returns {string} Formatted article reference
 */
export function formatArticleReference(metadata) {
  const lawDisplayName = metadata.lawName === 'PatientAutonomyAct' 
    ? '病人自主權利法' 
    : '安寧緩和醫療條例';
  
  let reference = `${lawDisplayName} ${metadata.articleNumber}`;
  if (metadata.section) {
    reference += ` ${metadata.section}`;
  }
  return reference;
}

/**
 * Format query result for user display
 * @param {LegalDocumentChunk} chunk - Document chunk
 * @param {number} similarity - Similarity score
 * @returns {string} Formatted response text
 */
export function formatQueryResponse(chunk, similarity) {
  const reference = formatArticleReference(chunk.metadata);
  const confidence = Math.round(similarity * 100);
  
  return `根據 ${reference}：\n\n${chunk.chunkText}\n\n（相關度：${confidence}%）`;
}

