# Fix Legal Consultation Postback and RAG Response Sanitization

## 1. Task Overview

### Task Title

**Title:** Fix Legal Consultation Postback Handler and Sanitize RAG Response Data

### Goal Statement

**Goal:** Fix two critical bugs affecting the legal consultation feature: (1) The "法律諮詢" button shows "does not exist" error when clicked, and (2) RAG (vector database) responses include unsanitized LLM instructions that are being displayed to users. The goal is to ensure the legal consultation feature works correctly and all responses are properly sanitized before being sent to users.

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js, LINE Bot SDK (@line/bot-sdk)
- **Language:** Node.js (JavaScript/ES6+)
- **Database & ORM:** SQLite3, ChromaDB (vector database for RAG)
- **UI & Styling:** LINE Flex Messages (JSON-based messaging UI)
- **Authentication:** LINE OAuth, JWT for FHIR
- **Key Architectural Patterns:** Service-oriented architecture, RESTful APIs, webhook-based event handling

### Current State

**What's Working:**
- Legal query functionality exists and processes user text messages with legal keywords
- RAG service (`ragService.js`) successfully queries ChromaDB vector database
- Postback handler for `action=legal_query` exists in `lineService.js` (line 1696)
- Rich menu service defines a button with postback `action=legal_query` (line 47 of `richMenuService.js`)

**What's Broken:**
1. **Legal Consultation Postback Issue:**
   - User clicks "法律諮詢" button in rich menu
   - System responds with "does not exist" or similar error message
   - Postback action might be mismatched or not properly handled
   - Need to verify if rich menu button label/action matches the handler

2. **RAG Response Sanitization Issue:**
   - RAG responses from vector database (`chunk.chunkText`) are displayed directly to users
   - Vector database contains LLM instructions/surrounding text that shouldn't be shown
   - `formatQueryResponse()` in `legalDocument.js` directly uses `chunk.chunkText` without sanitization
   - `createLegalQueryMessage()` in `flexMessages.js` displays `result.chunk.chunkText` without cleaning (line 3485)

**What Needs to Change:**
- Add sanitization function to remove LLM instructions/markup from chunk text
- Verify and fix postback action mapping for "法律諮詢" button
- Apply sanitization to all RAG responses before display

## 3. Context & Problem Definition

### Problem Statement

**Issue 1 - Legal Consultation Postback:**
When users click the "法律諮詢" (Legal Consultation) button in the rich menu, they receive an error message indicating the action "does not exist". This prevents users from accessing the legal consultation feature through the UI, forcing them to type keywords instead. This creates a poor user experience and suggests a mismatch between the rich menu button configuration and the postback handler.

**Issue 2 - RAG Data Sanitization:**
RAG (Retrieval-Augmented Generation) responses from the vector database are being sent directly to users without sanitization. The vector database chunks contain surrounding LLM instructions, metadata, or system prompts that were accidentally included during data ingestion. Users are seeing technical/instructional text mixed with legal content, which is unprofessional and confusing. This is a critical UX issue that needs immediate attention.

### Success Criteria

- [ ] When user clicks "法律諮詢" button in rich menu, it correctly triggers the legal query prompt
- [ ] No "does not exist" error appears when clicking the legal consultation button
- [ ] All RAG responses are sanitized to remove LLM instructions, system prompts, and metadata
- [ ] Only clean, user-friendly legal content is displayed to users
- [ ] Sanitization function handles common LLM instruction patterns (e.g., "You are a helpful assistant...", "Based on the context...", markdown formatting, etc.)
- [ ] Unit tests verify sanitization removes all instruction patterns
- [ ] Integration tests verify legal consultation postback works end-to-end

---

## 4. Development Mode Context

- **🚨 Project Stage:** Production system - fixes must be non-breaking and maintain backward compatibility
- **Breaking Changes:** Not acceptable - must maintain existing functionality
- **Data Handling:** No database schema changes needed. May need to re-index vector database if chunks contain instructions.
- **User Base:** Active users accessing legal consultation feature via LINE bot
- **Priority:** High - affects user experience and trust in the system

---

## 5. Technical Requirements

### Functional Requirements

- User clicks "法律諮詢" button → System displays legal query prompt message
- System sanitizes all RAG response text before displaying to users
- System removes LLM instruction patterns, system prompts, metadata markers from chunk text
- System preserves actual legal document content (article text, references)
- System maintains response formatting (line breaks, structure) for readability

### Non-Functional Requirements

- **Performance:** Sanitization must complete in < 10ms per response (minimal overhead)
- **Security:** Sanitization should prevent XSS/injection through text content (though LINE sanitizes, good practice)
- **Usability:** Sanitized text must remain readable and properly formatted
- **Maintainability:** Sanitization logic should be modular and testable

### Technical Constraints

- Must maintain compatibility with existing legal query flow
- Cannot break existing postback handlers
- Must preserve LINE Flex Message formatting
- Sanitization must handle Traditional Chinese text properly

---

## 6. Data & Database Changes

### Database Schema Changes

No database schema changes required. However, if vector database chunks contain instructions, they may need to be re-indexed after fixing the data ingestion process.

### Data Model Updates

No TypeScript/JS type changes needed. May add a utility function type:

```javascript
/**
 * @typedef {Function} TextSanitizer
 * @param {string} text - Raw text that may contain LLM instructions
 * @returns {string} Sanitized text with instructions removed
 */
```

### Data Migration Plan

1. **Immediate Fix:** Sanitize at display time (client-side sanitization)
2. **Future Cleanup (optional):** Re-index vector database with clean chunks (separate task)

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- Sanitization utility function should go in `/src/utils/textSanitizer.js`
- Apply sanitization in `formatQueryResponse()` in `/src/models/legalDocument.js`
- Optionally apply in `createLegalQueryMessage()` as a safety layer

### Server Actions

N/A - This is a read-only operation fix.

### Database Queries

No changes to database queries. RAG queries remain the same, only output is sanitized.

---

## 8. Frontend Changes

### New Components

N/A - Changes are in message formatting, not UI components.

### Page Updates

N/A - LINE bot doesn't use web pages.

### State Management

N/A - No state management changes needed.

---

## 9. Implementation Plan

### Phase 1: Fix Legal Consultation Postback (Priority 1)

1. **Investigate Postback Action Mapping**
   - [ ] Check rich menu button configuration in `richMenuService.js`
   - [ ] Verify postback action string matches handler in `lineService.js`
   - [ ] Test actual postback data received when button is clicked
   - [ ] Check for any action aliasing or translation layer

2. **Fix Postback Handler**
   - [ ] Ensure `action=legal_query` is correctly handled (line 1696)
   - [ ] Add handler for alternative action if button uses different string
   - [ ] Add error handling for missing/invalid postback actions
   - [ ] Add logging to debug postback flow

3. **Test Postback Flow**
   - [ ] Test clicking "法律諮詢" button triggers correct response
   - [ ] Verify no "does not exist" errors appear
   - [ ] Confirm legal query prompt displays correctly

### Phase 2: Implement RAG Response Sanitization (Priority 1)

1. **Create Sanitization Utility**
   - [ ] Create `/src/utils/textSanitizer.js`
   - [ ] Implement function to remove LLM instruction patterns:
     - Remove patterns like "You are a helpful assistant..."
     - Remove system prompts: "Based on the context...", "According to the information..."
     - Remove markdown formatting instructions
     - Remove XML/HTML-style instruction tags
     - Remove "Here's the answer:" type prefixes
   - [ ] Preserve legal article content and formatting
   - [ ] Handle Traditional Chinese text properly

2. **Integrate Sanitization**
   - [ ] Apply sanitization in `formatQueryResponse()` in `legalDocument.js` (line 77)
   - [ ] Apply sanitization in `createLegalQueryMessage()` as safety layer (line 3485)
   - [ ] Ensure sanitization doesn't break Flex Message formatting

3. **Test Sanitization**
   - [ ] Unit tests for sanitization function with various instruction patterns
   - [ ] Integration tests with real RAG responses
   - [ ] Verify legal content is preserved correctly
   - [ ] Test with edge cases (empty text, very long text, special characters)

### Phase 3: Validation & Testing

1. **End-to-End Testing**
   - [ ] Test complete legal consultation flow via button click
   - [ ] Test legal query via text message
   - [ ] Verify all RAG responses are sanitized
   - [ ] Check for regressions in other features

2. **Code Review**
   - [ ] Review sanitization regex patterns for correctness
   - [ ] Verify error handling is robust
   - [ ] Check logging is appropriate

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- Update this section as tasks are completed
- Mark each checkbox in Phase 1, 2, and 3 as work progresses
- Note any blockers or issues encountered
- Document any deviations from the plan

**Current Status:** Not Started

---

## 11. File Structure & Organization

### Files to Create

- `/src/utils/textSanitizer.js` - Sanitization utility function

### Files to Modify

- `/src/models/legalDocument.js` - Add sanitization to `formatQueryResponse()` (line 77)
- `/src/utils/flexMessages.js` - Add sanitization to `createLegalQueryMessage()` (line 3485) as safety layer
- `/src/services/lineService.js` - Fix/verify postback handler for legal consultation (line 1696)
- `/src/services/richMenuService.js` - Verify button configuration matches handler (line 47)

### Files to Test

- `/tests/utils/textSanitizer.test.js` - Unit tests for sanitization
- `/tests/services/lineService.test.js` - Integration tests for postback handling
- `/tests/services/ragService.test.js` - Verify sanitization in RAG flow

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **Start with Investigation:**
   - Read current postback handler code in `lineService.js` (around line 1696)
   - Read rich menu button configuration in `richMenuService.js` (around line 47)
   - Add debug logging to see actual postback data received
   - Check if there's a mismatch between button action and handler

2. **Fix Postback Issue:**
   - If action mismatch found, add handler for correct action OR fix button configuration
   - Add comprehensive error handling and logging
   - Test postback flow end-to-end

3. **Create Sanitization Function:**
   - Create `textSanitizer.js` with regex patterns to remove:
     - LLM system prompts (English and Traditional Chinese)
     - Instruction prefixes ("You are...", "Based on...", "Here's...")
     - Markdown/formatting instructions
     - XML/HTML instruction tags
   - Test with sample dirty text containing instructions

4. **Integrate Sanitization:**
   - Modify `formatQueryResponse()` to sanitize `chunk.chunkText` before formatting
   - Add sanitization in `createLegalQueryMessage()` as defensive layer
   - Ensure sanitization preserves legal article content and formatting

5. **Testing:**
   - Write unit tests for sanitization with various patterns
   - Test with real RAG responses from vector database
   - Verify no regressions in legal query functionality

### Communication Preferences

- Report findings when investigating the postback issue
- Show examples of unsanitized text (if found) and proposed sanitization
- Ask for clarification if LLM instruction patterns are unclear
- Update progress as each phase completes

### Code Quality Standards

- Follow existing code style and patterns
- Add JSDoc comments for new functions
- Use Traditional Chinese for user-facing messages (as per project rules)
- Write tests for all new functionality
- Add error handling and logging
- Follow FHIR R4 and LINE Bot SDK best practices

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**Potential Breaking Changes:**
- Sanitization might accidentally remove legitimate content if patterns are too aggressive
- Postback fix should be non-breaking if done correctly

**Performance Concerns:**
- Sanitization regex operations could be slow on very long texts
- Mitigation: Use efficient regex patterns, consider caching if needed

**User Workflow Impacts:**
- Positive: Legal consultation button will work correctly
- Positive: Users will see clean, professional responses
- No negative impacts expected if sanitization is implemented correctly

**Code Dependencies:**
- `legalDocument.js` is used by `ragService.js` and `lineService.js`
- Changes to `formatQueryResponse()` affect all RAG query results
- Need to ensure backward compatibility

**Testing Strategy:**
- Test with existing RAG responses to ensure no content is lost
- Test with edge cases (empty chunks, very long chunks, special characters)
- Test postback handler with various action formats

---

## 14. Additional Notes

### Known LLM Instruction Patterns to Remove

Based on common LLM response patterns, sanitization should remove:
- System prompts: "You are a helpful assistant...", "Based on the following context..."
- Instruction prefixes: "Here's the answer:", "According to the information provided..."
- Chinese equivalents: "根據以下內容...", "以下是回答...", "作為一個友善的助手..."
- Markdown instructions: "Format as:", "Use markdown:", etc.
- XML/HTML tags used for instructions: `<instruction>`, `<system>`, etc.
- JSON schema instructions if present

### Postback Action Verification

The rich menu button uses `action=legal_query` (line 47 of `richMenuService.js`), and the handler checks for `data === 'action=legal_query'` (line 1696 of `lineService.js`). These should match. The issue might be:
1. Button label says "法律諮詢" but action is different
2. Postback data is being modified/transformed somewhere
3. Error message is coming from a different code path

---

**🎯 Ready to Start Implementation**

This task addresses two critical bugs that affect user experience. Priority is high as they impact core functionality and user trust.


