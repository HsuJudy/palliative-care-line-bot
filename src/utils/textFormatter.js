/**
 * Text Formatting Utilities
 * Utilities for formatting transcription text
 * @module utils/textFormatter
 */

/**
 * Format transcription text with paragraphs and punctuation
 * @param {string} text - Raw transcription text
 * @param {Array} segments - Transcription segments with timestamps (optional)
 * @returns {string} Formatted text
 */
export function formatTranscriptionText(text, segments = []) {
  if (!text || text.trim().length === 0) {
    return '';
  }

  let formatted = text.trim();

  // Add paragraph breaks for long pauses (if segments available)
  if (segments && segments.length > 1) {
    const lines = [];
    let currentLine = '';
    
    segments.forEach((segment, index) => {
      const segmentText = segment.text?.trim() || '';
      if (!segmentText) return;

      // Check for pause (gap > 2 seconds)
      if (index > 0) {
        const prevEnd = segments[index - 1].end || 0;
        const currentStart = segment.start || 0;
        const gap = currentStart - prevEnd;
        
        if (gap > 2) {
          // Add current line and start new paragraph
          if (currentLine) {
            lines.push(currentLine.trim());
            currentLine = '';
          }
        }
      }

      currentLine += segmentText + ' ';
    });

    if (currentLine) {
      lines.push(currentLine.trim());
    }

    if (lines.length > 0) {
      formatted = lines.join('\n\n');
    }
  }

  // Ensure proper punctuation at end
  if (formatted && !/[。！？.!?]$/.test(formatted.trim())) {
    formatted = formatted.trim() + '。';
  }

  return formatted.trim();
}

/**
 * Truncate text to maximum length
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @param {string} [suffix='...'] - Suffix to add if truncated
 * @returns {string} Truncated text
 */
export function truncateText(text, maxLength, suffix = '...') {
  if (!text || text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength - suffix.length) + suffix;
}

/**
 * Split text into chunks for display
 * @param {string} text - Text to split
 * @param {number} chunkSize - Maximum chunk size
 * @returns {Array<string>} Array of text chunks
 */
export function splitTextIntoChunks(text, chunkSize = 500) {
  if (!text || text.length <= chunkSize) {
    return [text];
  }

  const chunks = [];
  let currentChunk = '';

  // Split by sentences first
  const sentences = text.split(/([。！？.!?])/);
  
  for (let i = 0; i < sentences.length; i += 2) {
    const sentence = sentences[i] + (sentences[i + 1] || '');
    
    if (currentChunk.length + sentence.length > chunkSize) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = '';
      }
    }
    
    currentChunk += sentence;
  }

  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

