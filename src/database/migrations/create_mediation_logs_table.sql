-- Create mediation_logs table for tracking mediation sessions
CREATE TABLE IF NOT EXISTS mediation_logs (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL, -- De-identified user ID
  patient_id VARCHAR(255), -- De-identified FHIR Patient ID
  trigger_context TEXT, -- Trigger context (keywords, emotion analysis result) - JSON string
  fhir_observations JSON, -- Queried FHIR Observation data (de-identified)
  options_presented JSON, -- Options comparison presented to user
  user_selection VARCHAR(100), -- User selection (optional)
  contacted_social_worker BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at),
  INDEX idx_patient_id (patient_id)
);

