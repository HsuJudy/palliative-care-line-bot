-- Create user_identity_mapping table
-- Maps LINE User ID to FHIR Patient ID and RelatedPerson ID
-- Also tracks recording_id for linking legacy recordings to patients

CREATE TABLE IF NOT EXISTS user_identity_mapping (
  id VARCHAR(255) PRIMARY KEY,
  line_user_id VARCHAR(255) NOT NULL UNIQUE,
  fhir_patient_id VARCHAR(255),
  fhir_related_person_id VARCHAR(255),
  relationship_type VARCHAR(50), -- 'self', 'family_member', 'caregiver'
  recording_id VARCHAR(255), -- Links to legacy recordings
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_line_user_id ON user_identity_mapping(line_user_id);
CREATE INDEX IF NOT EXISTS idx_fhir_patient_id ON user_identity_mapping(fhir_patient_id);
CREATE INDEX IF NOT EXISTS idx_recording_id ON user_identity_mapping(recording_id);

