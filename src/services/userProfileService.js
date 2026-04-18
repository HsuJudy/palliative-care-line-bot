/**
 * User Profile Service
 * Handles storing and retrieving user ethnic profiles
 * Note: Currently uses in-memory storage. Can be upgraded to database later.
 * @module services/userProfileService
 */

import { createProfileId } from '../models/ethnicProfile.js';

// In-memory storage (can be replaced with database)
const userProfiles = new Map();

/**
 * Create or update user ethnic profile
 * @param {string} userId - LINE User ID
 * @param {Object} profileData - Profile data
 * @param {string} profileData.ethnicGroup - Ethnic group category
 * @param {string} [profileData.ethnicSubgroup] - Ethnic subgroup
 * @param {string} [profileData.religion] - Religion
 * @param {Object} [profileData.preferences] - User preferences
 * @returns {Object} Created/updated profile
 */
export function upsertUserProfile(userId, profileData) {
  const existingProfile = userProfiles.get(userId);
  
  const profile = {
    id: existingProfile?.id || createProfileId(userId),
    userId,
    ethnicGroup: profileData.ethnicGroup,
    ethnicSubgroup: profileData.ethnicSubgroup || null,
    religion: profileData.religion || null,
    preferences: profileData.preferences || {},
    optedOut: existingProfile?.optedOut || false,
    createdAt: existingProfile?.createdAt || new Date(),
    updatedAt: new Date(),
  };
  
  userProfiles.set(userId, profile);
  return profile;
}

/**
 * Get user profile by user ID
 * @param {string} userId - LINE User ID
 * @returns {Object|null} User profile or null if not found
 */
export function getUserProfile(userId) {
  return userProfiles.get(userId) || null;
}

/**
 * Update user profile opted-out status
 * @param {string} userId - LINE User ID
 * @param {boolean} optedOut - Whether user opted out
 * @returns {Object|null} Updated profile or null if not found
 */
export function updateOptedOutStatus(userId, optedOut) {
  const profile = userProfiles.get(userId);
  if (!profile) {
    return null;
  }
  
  profile.optedOut = optedOut;
  profile.updatedAt = new Date();
  
  userProfiles.set(userId, profile);
  return profile;
}

/**
 * Check if user has a profile
 * @param {string} userId - LINE User ID
 * @returns {boolean} Whether user has a profile
 */
export function hasUserProfile(userId) {
  return userProfiles.has(userId);
}

/**
 * Delete user profile (for GDPR/PDPA compliance)
 * @param {string} userId - LINE User ID
 * @returns {boolean} Whether profile was deleted
 */
export function deleteUserProfile(userId) {
  return userProfiles.delete(userId);
}

/**
 * Get all user profiles (for admin/debugging purposes)
 * @returns {Object[]} Array of all profiles
 */
export function getAllUserProfiles() {
  return Array.from(userProfiles.values());
}

