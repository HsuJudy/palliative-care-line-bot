/**
 * Database initialization and connection
 * @module database/db
 */

import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Database file path
const DB_DIR = join(__dirname, '..', '..', 'database');
const DB_PATH = join(DB_DIR, 'triggers.db');

// Ensure database directory exists
if (!existsSync(DB_DIR)) {
  mkdirSync(DB_DIR, { recursive: true });
}

let dbInstance = null;

/**
 * Get database instance (singleton)
 * @returns {Database} SQLite database instance
 */
export function getDatabase() {
  if (!dbInstance) {
    dbInstance = new Database(DB_PATH);
    dbInstance.pragma('journal_mode = WAL'); // Enable Write-Ahead Logging for better concurrency
    initializeDatabase(dbInstance);
  }
  return dbInstance;
}

/**
 * Initialize database tables
 * @param {Database} db - Database instance
 */
function initializeDatabase(db) {
  // Create legacy_triggers table (with reminder fields)
  db.exec(`
    CREATE TABLE IF NOT EXISTS legacy_triggers (
      id VARCHAR(255) PRIMARY KEY,
      recording_id VARCHAR(255) NOT NULL,
      user_id VARCHAR(255) NOT NULL,
      trigger_date DATETIME NOT NULL,
      recipient_ids TEXT NOT NULL,
      recipient_ids_json TEXT,
      gatekeeper_id VARCHAR(255),
      reminder_sent_7d BOOLEAN DEFAULT FALSE,
      reminder_sent_3d BOOLEAN DEFAULT FALSE,
      reminder_sent_1d BOOLEAN DEFAULT FALSE,
      status VARCHAR(20) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      sent_at TIMESTAMP NULL,
      cancelled_at DATETIME NULL,
      cancelled_by VARCHAR(255) NULL,
      error_message TEXT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_trigger_date ON legacy_triggers(trigger_date, status);
    CREATE INDEX IF NOT EXISTS idx_user_id ON legacy_triggers(user_id);
    CREATE INDEX IF NOT EXISTS idx_recording_id ON legacy_triggers(recording_id);
  `);

  // Add new columns to existing table (if they don't exist)
  // SQLite doesn't support IF NOT EXISTS for ALTER TABLE, so we use try-catch
  try {
    db.exec(`
      ALTER TABLE legacy_triggers ADD COLUMN recipient_ids_json TEXT;
      ALTER TABLE legacy_triggers ADD COLUMN gatekeeper_id VARCHAR(255);
      ALTER TABLE legacy_triggers ADD COLUMN reminder_sent_7d BOOLEAN DEFAULT FALSE;
      ALTER TABLE legacy_triggers ADD COLUMN reminder_sent_3d BOOLEAN DEFAULT FALSE;
      ALTER TABLE legacy_triggers ADD COLUMN reminder_sent_1d BOOLEAN DEFAULT FALSE;
      ALTER TABLE legacy_triggers ADD COLUMN cancelled_at DATETIME NULL;
      ALTER TABLE legacy_triggers ADD COLUMN cancelled_by VARCHAR(255) NULL;
    `);
  } catch (error) {
    // Columns may already exist, ignore error
    if (!error.message.includes('duplicate column')) {
      console.warn('Warning adding columns to legacy_triggers:', error.message);
    }
  }

  // Create reminder_logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reminder_logs (
      id VARCHAR(255) PRIMARY KEY,
      trigger_id VARCHAR(255) NOT NULL,
      reminder_type VARCHAR(10) NOT NULL CHECK(reminder_type IN ('7d', '3d', '1d', 'trigger')),
      recipient_id VARCHAR(255) NOT NULL,
      recipient_role VARCHAR(20) NOT NULL CHECK(recipient_role IN ('gatekeeper', 'family', 'recorder')),
      message_sent BOOLEAN DEFAULT FALSE,
      sent_at DATETIME NULL,
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (trigger_id) REFERENCES legacy_triggers(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_reminder_logs_trigger_id ON reminder_logs(trigger_id);
    CREATE INDEX IF NOT EXISTS idx_reminder_logs_recipient_id ON reminder_logs(recipient_id);
    CREATE INDEX IF NOT EXISTS idx_reminder_logs_sent_at ON reminder_logs(sent_at);
  `);

  // Create trigger_history table
  db.exec(`
    CREATE TABLE IF NOT EXISTS trigger_history (
      id VARCHAR(255) PRIMARY KEY,
      trigger_id VARCHAR(255) NOT NULL,
      action VARCHAR(20) NOT NULL CHECK(action IN ('created', 'reminder_sent', 'triggered', 'cancelled', 'failed')),
      recipient_id VARCHAR(255),
      message_content TEXT,
      status VARCHAR(10) DEFAULT 'success' CHECK(status IN ('success', 'failed')),
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (trigger_id) REFERENCES legacy_triggers(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_trigger_history_trigger_id ON trigger_history(trigger_id);
    CREATE INDEX IF NOT EXISTS idx_trigger_history_created_at ON trigger_history(created_at);
  `);

  // Create transcription_analysis table
  db.exec(`
    CREATE TABLE IF NOT EXISTS transcription_analysis (
      id VARCHAR(255) PRIMARY KEY,
      recording_id VARCHAR(255) NOT NULL UNIQUE,
      transcription_text TEXT NOT NULL,
      transcription_formatted TEXT,
      language VARCHAR(10) DEFAULT 'zh-TW',
      confidence_score DECIMAL(5,2),
      processing_time_seconds INT,
      emotion_analysis JSON,
      emotion_summary TEXT,
      key_moments JSON,
      status VARCHAR(20) DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'completed', 'failed')),
      error_message TEXT,
      patient_id VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_transcription_recording_id ON transcription_analysis(recording_id);
    CREATE INDEX IF NOT EXISTS idx_transcription_status ON transcription_analysis(status);
  `);

  // Add patient_id column if it doesn't exist (for existing databases)
  // This MUST be done BEFORE creating indexes on patient_id
  try {
    // Check if column exists by querying table info
    const tableInfo = db.prepare(`
      SELECT name FROM pragma_table_info('transcription_analysis') WHERE name = 'patient_id'
    `).get();
    
    if (!tableInfo) {
      // Column doesn't exist, add it
      db.exec(`ALTER TABLE transcription_analysis ADD COLUMN patient_id VARCHAR(255);`);
    }
  } catch (error) {
    // If table doesn't exist yet, try to add column (will fail gracefully)
    // If column already exists, that's okay - ignore error
    if (!error.message.includes('duplicate column') && !error.message.includes('no such table')) {
      console.warn('Warning adding patient_id to transcription_analysis:', error.message);
    }
  }

  // Create indexes on patient_id AFTER ensuring the column exists
  try {
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_transcription_patient_id ON transcription_analysis(patient_id);
      CREATE INDEX IF NOT EXISTS idx_transcription_patient_date ON transcription_analysis(patient_id, created_at);
    `);
  } catch (error) {
    // If indexes fail, log warning but don't fail initialization
    // This can happen if column still doesn't exist (edge case)
    console.warn('Warning creating patient_id indexes on transcription_analysis:', error.message);
  }

  // Create emotion_labels table
  db.exec(`
    CREATE TABLE IF NOT EXISTS emotion_labels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label_name VARCHAR(50) NOT NULL,
      label_zh_tw VARCHAR(50) NOT NULL,
      category VARCHAR(20) NOT NULL CHECK(category IN ('positive', 'neutral', 'caring')),
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_emotion_label_name ON emotion_labels(label_name);
  `);

  // Insert default emotion labels
  const emotionLabels = [
    ['calm', '平靜', 'neutral', '平靜、安詳的情緒'],
    ['grateful', '感激', 'positive', '感謝、感恩的情緒'],
    ['love', '愛', 'caring', '愛、關懷的情緒'],
    ['hope', '希望', 'positive', '希望、期待的情緒'],
    ['nostalgia', '不捨', 'caring', '不捨、懷念的情緒'],
    ['peaceful', '安詳', 'neutral', '安詳、寧靜的情緒'],
  ];

  const insertLabel = db.prepare(`
    INSERT OR IGNORE INTO emotion_labels (label_name, label_zh_tw, category, description)
    VALUES (?, ?, ?, ?)
  `);

  emotionLabels.forEach(([name, zhTw, category, desc]) => {
    insertLabel.run(name, zhTw, category, desc);
  });
  
  // Create encrypted_files table
  db.exec(`
    CREATE TABLE IF NOT EXISTS encrypted_files (
      id VARCHAR(255) PRIMARY KEY,
      recording_id VARCHAR(255) NOT NULL,
      file_type VARCHAR(50) NOT NULL CHECK(file_type IN ('audio', 'transcription', 'emotion_analysis')),
      original_file_path VARCHAR(500),
      encrypted_file_path VARCHAR(500) NOT NULL,
      encryption_key_id VARCHAR(255) NOT NULL,
      iv VARCHAR(64) NOT NULL,
      tag VARCHAR(64) NOT NULL,
      file_size_bytes BIGINT,
      checksum VARCHAR(64),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_encrypted_files_recording_id ON encrypted_files(recording_id);
    CREATE INDEX IF NOT EXISTS idx_encrypted_files_encryption_key_id ON encrypted_files(encryption_key_id);
  `);

  // Create audio_processing_log table
  db.exec(`
    CREATE TABLE IF NOT EXISTS audio_processing_log (
      id VARCHAR(255) PRIMARY KEY,
      recording_id VARCHAR(255) NOT NULL,
      original_file_path VARCHAR(500) NOT NULL,
      processed_file_path VARCHAR(500),
      processing_status VARCHAR(20) DEFAULT 'pending' CHECK(processing_status IN ('pending', 'processing', 'completed', 'failed')),
      noise_reduction_level DECIMAL(5,2),
      quality_improvement_score DECIMAL(5,2),
      processing_time_seconds INTEGER,
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_audio_recording_id ON audio_processing_log(recording_id);
    CREATE INDEX IF NOT EXISTS idx_audio_status ON audio_processing_log(processing_status);
  `);
  
  // Initialize encryption and access control tables
  // These tables are created by the respective services on first import
  // We'll initialize them here synchronously by importing the modules
  try {
    // Use dynamic import but handle it synchronously by catching errors
    // The actual table creation happens in initializeKeyManagement and initializeAccessControl
    // which are called when the modules are imported
    import('../services/keyManagementService.js').then((module) => {
      module.initializeKeyManagement();
    }).catch((err) => {
      console.warn('Warning: Could not initialize key management tables:', err.message);
    });
    
    import('../services/accessControlService.js').then((module) => {
      module.initializeAccessControl();
    }).catch((err) => {
      console.warn('Warning: Could not initialize access control tables:', err.message);
    });
  } catch (error) {
    console.warn('Warning initializing encryption tables:', error.message);
  }
  
  // Create mediation_logs table (without integration fields - added separately for migration compatibility)
  db.exec(`
    CREATE TABLE IF NOT EXISTS mediation_logs (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      patient_id VARCHAR(255),
      trigger_context TEXT,
      fhir_observations JSON,
      options_presented JSON,
      user_selection VARCHAR(100),
      contacted_social_worker BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_mediation_user_id ON mediation_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_mediation_created_at ON mediation_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_mediation_patient_id ON mediation_logs(patient_id);
  `);
  
  // Try to add integration fields if they don't exist (for existing databases)
  // This MUST be done BEFORE creating indexes on these columns
  try {
    const tableInfo = db.prepare(`
      SELECT name FROM pragma_table_info('mediation_logs') WHERE name = 'triggered_by'
    `).get();
    
    if (!tableInfo) {
      db.exec(`ALTER TABLE mediation_logs ADD COLUMN triggered_by VARCHAR(50) DEFAULT NULL;`);
    }
  } catch (error) {
    // Column might already exist or table doesn't exist yet, ignore error
    if (!error.message.includes('duplicate column') && !error.message.includes('no such table')) {
      console.warn('Warning adding triggered_by to mediation_logs:', error.message);
    }
  }
  
  try {
    const tableInfo = db.prepare(`
      SELECT name FROM pragma_table_info('mediation_logs') WHERE name = 'weekly_report_reference'
    `).get();
    
    if (!tableInfo) {
      db.exec(`ALTER TABLE mediation_logs ADD COLUMN weekly_report_reference VARCHAR(255) DEFAULT NULL;`);
    }
  } catch (error) {
    // Column might already exist or table doesn't exist yet, ignore error
    if (!error.message.includes('duplicate column') && !error.message.includes('no such table')) {
      console.warn('Warning adding weekly_report_reference to mediation_logs:', error.message);
    }
  }

  // Create indexes on integration fields AFTER ensuring the columns exist
  try {
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_mediation_triggered_by ON mediation_logs(triggered_by);
      CREATE INDEX IF NOT EXISTS idx_mediation_weekly_report_ref ON mediation_logs(weekly_report_reference);
    `);
  } catch (error) {
    // Indexes may fail if columns don't exist, but we just added them above
    if (!error.message.includes('no such column')) {
      console.warn('Warning creating mediation_logs integration indexes:', error.message);
    }
  }

  // Also create the tables directly here as a fallback
  // Note: key_name is NOT UNIQUE to allow multiple versions (rotated keys keep same name)
  // We use a partial unique index to ensure only one active key per name
  db.exec(`
    CREATE TABLE IF NOT EXISTS encryption_keys (
      id VARCHAR(255) PRIMARY KEY,
      key_name VARCHAR(100) NOT NULL,
      encrypted_key TEXT NOT NULL,
      key_version INT NOT NULL,
      algorithm VARCHAR(50) DEFAULT 'AES-256-GCM',
      status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'rotated', 'revoked')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      rotated_at TIMESTAMP NULL,
      revoked_at TIMESTAMP NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_encryption_keys_active_name 
      ON encryption_keys(key_name) WHERE status = 'active';
    CREATE INDEX IF NOT EXISTS idx_encryption_keys_status ON encryption_keys(status);
    CREATE INDEX IF NOT EXISTS idx_encryption_keys_key_name ON encryption_keys(key_name);
    
    CREATE TABLE IF NOT EXISTS access_logs (
      id VARCHAR(255) PRIMARY KEY,
      recording_id VARCHAR(255) NOT NULL,
      user_id VARCHAR(255) NOT NULL,
      action VARCHAR(20) NOT NULL CHECK(action IN ('encrypt', 'decrypt', 'view', 'delete')),
      file_type VARCHAR(50) NOT NULL CHECK(file_type IN ('audio', 'transcription', 'emotion_analysis')),
      ip_address VARCHAR(45),
      user_agent TEXT,
      success BOOLEAN DEFAULT TRUE,
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_access_logs_recording_id ON access_logs(recording_id);
    CREATE INDEX IF NOT EXISTS idx_access_logs_user_id ON access_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_access_logs_created_at ON access_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_access_logs_action ON access_logs(action);
  `);

  // Create conversation_states table for managing multi-step conversation flows
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversation_states (
      user_id VARCHAR(255) NOT NULL,
      flow_type VARCHAR(50) NOT NULL,
      current_step INTEGER DEFAULT 0,
      state_data TEXT NOT NULL DEFAULT '{}',
      status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'paused', 'completed', 'cancelled')),
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, flow_type)
    );

    CREATE INDEX IF NOT EXISTS idx_conversation_states_user_id ON conversation_states(user_id);
    CREATE INDEX IF NOT EXISTS idx_conversation_states_flow_type ON conversation_states(flow_type);
    CREATE INDEX IF NOT EXISTS idx_conversation_states_status ON conversation_states(status);
    CREATE INDEX IF NOT EXISTS idx_conversation_states_updated_at ON conversation_states(updated_at);
  `);

  // Create user_sessions table for LINE User ID → Patient ID mapping
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_sessions (
      id VARCHAR(255) PRIMARY KEY,
      line_user_id VARCHAR(255) NOT NULL UNIQUE,
      patient_id VARCHAR(255) NOT NULL,
      fhir_server_url VARCHAR(500),
      last_accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expires_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_user_sessions_line_user_id ON user_sessions(line_user_id);
    CREATE INDEX IF NOT EXISTS idx_user_sessions_patient_id ON user_sessions(patient_id);
    CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);
  `);

  // Create user_identity_mapping table for comprehensive identity mapping
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_identity_mapping (
      id VARCHAR(255) PRIMARY KEY,
      line_user_id VARCHAR(255) NOT NULL UNIQUE,
      fhir_patient_id VARCHAR(255),
      fhir_related_person_id VARCHAR(255),
      relationship_type VARCHAR(50),
      recording_id VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_line_user_id ON user_identity_mapping(line_user_id);
    CREATE INDEX IF NOT EXISTS idx_fhir_patient_id ON user_identity_mapping(fhir_patient_id);
    CREATE INDEX IF NOT EXISTS idx_recording_id ON user_identity_mapping(recording_id);
  `);

  // Create life_memoirs and memoir_questions tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS life_memoirs (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      title VARCHAR(255),
      content TEXT,
      status VARCHAR(50) DEFAULT 'draft' CHECK(status IN ('draft', 'completed', 'archived')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS memoir_questions (
      id VARCHAR(255) PRIMARY KEY,
      memoir_id VARCHAR(255) NOT NULL,
      question_text TEXT NOT NULL,
      answer_text TEXT,
      answer_audio_url VARCHAR(500),
      question_order INTEGER NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (memoir_id) REFERENCES life_memoirs(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_life_memoirs_user_id ON life_memoirs(user_id);
    CREATE INDEX IF NOT EXISTS idx_life_memoirs_status ON life_memoirs(status);
    CREATE INDEX IF NOT EXISTS idx_memoir_questions_memoir_id ON memoir_questions(memoir_id);
    CREATE INDEX IF NOT EXISTS idx_memoir_questions_order ON memoir_questions(memoir_id, question_order);
  `);

  // Create funeral_preferences table
  db.exec(`
    CREATE TABLE IF NOT EXISTS funeral_preferences (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      style VARCHAR(50) CHECK(style IN ('simple', 'traditional', 'eco-friendly', 'custom')),
      preferred_date DATE,
      location VARCHAR(255),
      participant_count INTEGER,
      special_requests TEXT,
      notes TEXT,
      status VARCHAR(50) DEFAULT 'draft' CHECK(status IN ('draft', 'completed', 'archived')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_funeral_preferences_user_id ON funeral_preferences(user_id);
    CREATE INDEX IF NOT EXISTS idx_funeral_preferences_status ON funeral_preferences(status);
  `);

  // Create digital_legacy_accounts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS digital_legacy_accounts (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      platform VARCHAR(50) NOT NULL CHECK(platform IN ('facebook', 'line', 'instagram', 'twitter', 'other')),
      account_identifier VARCHAR(255),
      preferred_action VARCHAR(50) CHECK(preferred_action IN ('memorialize', 'delete', 'transfer')),
      delegate_user_id VARCHAR(255),
      delegate_name VARCHAR(255),
      delegate_contact TEXT,
      notes TEXT,
      status VARCHAR(50) DEFAULT 'pending' CHECK(status IN ('pending', 'completed', 'cancelled')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_digital_legacy_accounts_user_id ON digital_legacy_accounts(user_id);
    CREATE INDEX IF NOT EXISTS idx_digital_legacy_accounts_platform ON digital_legacy_accounts(platform);
    CREATE INDEX IF NOT EXISTS idx_digital_legacy_accounts_status ON digital_legacy_accounts(status);
  `);

  // Create cultural consultation tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS cultural_profiles (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      cultural_background VARCHAR(50) NOT NULL CHECK(cultural_background IN ('indigenous', 'new-immigrant', 'han-chinese')),
      ethnicity VARCHAR(100),
      languages TEXT NOT NULL DEFAULT '[]',
      religious_belief VARCHAR(100),
      cultural_preferences TEXT NOT NULL DEFAULT '{}',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_cultural_profiles_user_id ON cultural_profiles(user_id);
    CREATE INDEX IF NOT EXISTS idx_cultural_profiles_background ON cultural_profiles(cultural_background);

    CREATE TABLE IF NOT EXISTS cultural_resources (
      id VARCHAR(255) PRIMARY KEY,
      resource_type VARCHAR(50) NOT NULL CHECK(resource_type IN ('consultant', 'organization', 'document', 'link')),
      target_culture VARCHAR(100),
      title VARCHAR(255) NOT NULL,
      description TEXT,
      contact_info TEXT DEFAULT '{}',
      resource_url VARCHAR(500),
      language VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_cultural_resources_target_culture ON cultural_resources(target_culture);
    CREATE INDEX IF NOT EXISTS idx_cultural_resources_resource_type ON cultural_resources(resource_type);
    CREATE INDEX IF NOT EXISTS idx_cultural_resources_language ON cultural_resources(language);

    CREATE TABLE IF NOT EXISTS cultural_consultation_logs (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      resource_id VARCHAR(255),
      consultation_type VARCHAR(50) NOT NULL CHECK(consultation_type IN ('info', 'referral', 'custom')),
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (resource_id) REFERENCES cultural_resources(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_cultural_consultation_logs_user_id ON cultural_consultation_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_cultural_consultation_logs_resource_id ON cultural_consultation_logs(resource_id);
    CREATE INDEX IF NOT EXISTS idx_cultural_consultation_logs_created_at ON cultural_consultation_logs(created_at);
  `);

  // Create gatekeepers table for TOTP 2FA
  db.exec(`
    CREATE TABLE IF NOT EXISTS gatekeepers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id VARCHAR(255) NOT NULL UNIQUE,
      totp_secret TEXT NOT NULL,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_gatekeepers_user_id ON gatekeepers(user_id);
    CREATE INDEX IF NOT EXISTS idx_gatekeepers_is_active ON gatekeepers(is_active);
  `);

  // Create gatekeeper_auth_logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS gatekeeper_auth_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gatekeeper_id INTEGER NOT NULL,
      recording_id VARCHAR(255),
      action VARCHAR(50) NOT NULL,
      auth_method VARCHAR(50) DEFAULT 'totp',
      auth_status VARCHAR(20) DEFAULT 'success',
      ip_address VARCHAR(45),
      user_agent TEXT,
      success BOOLEAN NOT NULL,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (gatekeeper_id) REFERENCES gatekeepers(id)
    );

    CREATE INDEX IF NOT EXISTS idx_gatekeeper_auth_logs_gatekeeper_id ON gatekeeper_auth_logs(gatekeeper_id);
    CREATE INDEX IF NOT EXISTS idx_gatekeeper_auth_logs_recording_id ON gatekeeper_auth_logs(recording_id);
    CREATE INDEX IF NOT EXISTS idx_gatekeeper_auth_logs_created_at ON gatekeeper_auth_logs(created_at);
  `);
  
  // Add optional columns and indexes for existing tables
  try {
    const authLogsColumns = db.prepare(`PRAGMA table_info(gatekeeper_auth_logs)`).all();
    const authLogsColumnNames = authLogsColumns.map(col => col.name);
    
    if (!authLogsColumnNames.includes('auth_method')) {
      db.exec(`ALTER TABLE gatekeeper_auth_logs ADD COLUMN auth_method VARCHAR(50) DEFAULT 'totp';`);
    }
    if (!authLogsColumnNames.includes('auth_status')) {
      db.exec(`ALTER TABLE gatekeeper_auth_logs ADD COLUMN auth_status VARCHAR(20) DEFAULT 'success';`);
    }
    if (!authLogsColumnNames.includes('user_agent')) {
      db.exec(`ALTER TABLE gatekeeper_auth_logs ADD COLUMN user_agent TEXT;`);
    }
    
    // Create indexes for new columns
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_gatekeeper_auth_logs_auth_method ON gatekeeper_auth_logs(auth_method);
      CREATE INDEX IF NOT EXISTS idx_gatekeeper_auth_logs_auth_status ON gatekeeper_auth_logs(auth_status);
    `);
  } catch (error) {
    if (!error.message.includes('no such table')) {
      console.warn('Warning adding columns/indexes to gatekeeper_auth_logs:', error.message);
    }
  }

  // Create blockchain_proofs table for storing blockchain proof-of-existence records
  db.exec(`
    CREATE TABLE IF NOT EXISTS blockchain_proofs (
      id VARCHAR(255) PRIMARY KEY,
      recording_id VARCHAR(255) NOT NULL UNIQUE,
      hash_value VARCHAR(64) NOT NULL,
      blockchain_network VARCHAR(50) NOT NULL,
      transaction_id VARCHAR(255) NOT NULL,
      block_number BIGINT,
      block_hash VARCHAR(66),
      timestamp TIMESTAMP NOT NULL,
      verification_status VARCHAR(20) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_blockchain_proofs_recording_id ON blockchain_proofs(recording_id);
    CREATE INDEX IF NOT EXISTS idx_blockchain_proofs_hash_value ON blockchain_proofs(hash_value);
    CREATE INDEX IF NOT EXISTS idx_blockchain_proofs_tx_id ON blockchain_proofs(transaction_id);
    CREATE INDEX IF NOT EXISTS idx_blockchain_proofs_verification_status ON blockchain_proofs(verification_status);
  `);

  // Add hash_value column to encrypted_files table if it doesn't exist
  try {
    db.exec(`
      ALTER TABLE encrypted_files ADD COLUMN hash_value VARCHAR(64);
      CREATE INDEX IF NOT EXISTS idx_encrypted_files_hash_value ON encrypted_files(hash_value);
    `);
  } catch (error) {
    // Column may already exist, ignore error
    if (!error.message.includes('duplicate column')) {
      console.warn('Warning adding hash_value to encrypted_files:', error.message);
    }
  }

  // Run migration scripts to update existing tables
  // Note: These use IF NOT EXISTS where possible to be idempotent
  try {
    // Update gatekeepers table with new columns
    // SQLite doesn't support IF NOT EXISTS in ALTER TABLE, so we check first
    const gatekeepersColumns = db.prepare(`PRAGMA table_info(gatekeepers)`).all();
    const columnNames = gatekeepersColumns.map(col => col.name);
    
    if (!columnNames.includes('patient_id')) {
      db.exec(`ALTER TABLE gatekeepers ADD COLUMN patient_id VARCHAR(255);`);
    }
    if (!columnNames.includes('phone_number_encrypted')) {
      db.exec(`ALTER TABLE gatekeepers ADD COLUMN phone_number_encrypted TEXT;`);
    }
    if (!columnNames.includes('line_user_id')) {
      db.exec(`ALTER TABLE gatekeepers ADD COLUMN line_user_id VARCHAR(255);`);
    }
    
    // Create indexes if they don't exist
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_gatekeepers_patient_id ON gatekeepers(patient_id);
      CREATE INDEX IF NOT EXISTS idx_gatekeepers_line_user_id ON gatekeepers(line_user_id);
    `);
  } catch (error) {
    if (!error.message.includes('duplicate column') && !error.message.includes('no such table')) {
      console.warn('Warning updating gatekeepers table:', error.message);
    }
  }

  // Migration for gatekeeper_auth_logs is now handled above during table creation

  // Create user_states table for tracking user state transitions
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_states (
      user_id TEXT PRIMARY KEY,
      current_state TEXT NOT NULL,
      previous_state TEXT,
      state_data TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_user_states_current_state ON user_states(current_state);
    CREATE INDEX IF NOT EXISTS idx_user_states_updated_at ON user_states(updated_at);
  `);

  // Create user_state_history table for tracking state change history
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_state_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      previous_state TEXT,
      new_state TEXT NOT NULL,
      state_data TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_user_state_history_user_id ON user_state_history(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_state_history_created_at ON user_state_history(created_at);
  `);

  // Create ethnic_prompt_history table for tracking ethnic background prompt history and reminders
  db.exec(`
    CREATE TABLE IF NOT EXISTS ethnic_prompt_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      prompt_type TEXT NOT NULL DEFAULT 'ethnic_background',
      prompt_status TEXT NOT NULL CHECK(prompt_status IN ('shown', 'skipped', 'completed', 'dismissed')),
      skipped_at DATETIME,
      reminder_scheduled_at DATETIME,
      dismissed_permanently BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_ethnic_prompt_history_user_id ON ethnic_prompt_history(user_id);
    CREATE INDEX IF NOT EXISTS idx_ethnic_prompt_history_reminder ON ethnic_prompt_history(reminder_scheduled_at) WHERE reminder_scheduled_at IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_ethnic_prompt_history_dismissed ON ethnic_prompt_history(user_id, dismissed_permanently);
    CREATE INDEX IF NOT EXISTS idx_ethnic_prompt_history_user_status ON ethnic_prompt_history(user_id, prompt_status);
  `);

  // Create conversation_turn_count table for tracking conversation turns per user
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversation_turn_count (
      user_id TEXT PRIMARY KEY,
      turn_count INTEGER DEFAULT 0,
      last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_conversation_turn_count_turn_count ON conversation_turn_count(turn_count);
  `);

  // Create user_events table for analytics tracking (Phase 4.1)
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      event_name TEXT NOT NULL,
      event_properties TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES user_states(user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_user_events_user_id ON user_events(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_events_event_name ON user_events(event_name);
    CREATE INDEX IF NOT EXISTS idx_user_events_created_at ON user_events(created_at);
  `);

  // Create ab_test_assignments table for A/B testing (Phase 4.3)
  db.exec(`
    CREATE TABLE IF NOT EXISTS ab_test_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      test_name TEXT NOT NULL,
      variant TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, test_name),
      FOREIGN KEY (user_id) REFERENCES user_states(user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_ab_test_assignments_user_id ON ab_test_assignments(user_id);
    CREATE INDEX IF NOT EXISTS idx_ab_test_assignments_test_name ON ab_test_assignments(test_name);
  `);
}

/**
 * Close database connection
 */
export function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

