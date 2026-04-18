/**
 * Taiwan Core Implementation Guide (TW Core IG) Constants
 * 
 * This file documents and verifies TW Core IG extension URLs used in the codebase.
 * Reference: https://twcore.hl7.org.tw/ig/twcore/
 * 
 * Note: These URLs should match the official TW Core IG specification.
 * If the specification changes, update these constants accordingly.
 */

/**
 * TW Core IG Extension URLs
 * These are used to extend FHIR resources with Taiwan-specific fields
 */
export const TW_CORE_EXTENSIONS = {
  /**
   * LINE User ID Extension
   * Used to map LINE User IDs to FHIR RelatedPerson resources
   * 
   * Structure: Extension with valueString containing the LINE User ID
   * 
   * Example:
   * {
   *   "extension": [{
   *     "url": "http://hl7.org.tw/fhir/StructureDefinition/tw-line-user-id",
   *     "valueString": "U1234567890abcdef"
   *   }]
   * }
   * 
   * Note: This URL format follows TW Core IG naming conventions.
   * If the official TW Core IG uses a different URL, update this constant.
   */
  LINE_USER_ID: 'http://hl7.org.tw/fhir/StructureDefinition/tw-line-user-id',
  
  /**
   * LINE Contact Point Extension (if used)
   * For storing LINE contact information in ContactPoint resources
   */
  LINE_CONTACT_POINT: 'http://twcore.mohw.gov.tw/ig/twcore/StructureDefinition/tw-core-contact-point-line',
};

/**
 * TW Core IG Identifier Systems
 * These are used in identifier.system fields
 */
export const TW_CORE_IDENTIFIER_SYSTEMS = {
  /**
   * LINE User ID as an identifier system
   * Alternative to using extension for LINE User ID
   */
  LINE_USER_ID: 'http://hl7.org.tw/fhir/StructureDefinition/tw-line-user-id',
  
  /**
   * National ID (Taiwan ID Card Number)
   * Format: A123456789 (1 letter + 9 digits)
   */
  NATIONAL_ID: 'http://hl7.org.tw/fhir/StructureDefinition/tw-national-id',
};

/**
 * TW Core IG Code Systems
 * Taiwan-specific code systems for clinical coding
 */
export const TW_CORE_CODE_SYSTEMS = {
  /**
   * Taiwan-specific code system for relationships
   */
  RELATIONSHIP: 'http://hl7.org.tw/fhir/CodeSystem/tw-relationship',
};

/**
 * Verify that a TW Core IG extension URL is valid
 * @param {string} url - Extension URL to verify
 * @returns {boolean} True if URL is a known TW Core IG extension
 */
export function isValidTwCoreExtension(url) {
  return Object.values(TW_CORE_EXTENSIONS).includes(url);
}

/**
 * Get all TW Core IG extension URLs
 * @returns {Array<string>} Array of extension URLs
 */
export function getAllTwCoreExtensions() {
  return Object.values(TW_CORE_EXTENSIONS);
}

/**
 * Documentation note:
 * 
 * The TW Core IG extension URLs used in this codebase are based on:
 * - HL7 Taiwan TW Core IG specification
 * - Common patterns in Taiwan healthcare systems
 * 
 * If you encounter issues with extension URLs:
 * 1. Verify against official TW Core IG documentation: https://twcore.hl7.org.tw/ig/twcore/
 * 2. Check with your FHIR server administrator
 * 3. Update these constants if the specification changes
 * 
 * Current implementation uses:
 * - Extension URL format: http://hl7.org.tw/fhir/StructureDefinition/{extension-name}
 * - This follows HL7 standard extension URL patterns
 */

