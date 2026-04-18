/**
 * Anonymous FHIR Service
 * Provides basic FHIR operations without OAuth authentication
 * For development and testing in sandbox environments
 * 
 * Note: This is for sandbox/testing only. Production should use SMART on FHIR with Client ID.
 */

/**
 * Fetch FHIR resource anonymously (no authentication)
 * @param {string} resourceType - FHIR resource type (e.g., 'Patient', 'Observation')
 * @param {string} [resourceId] - Optional resource ID
 * @param {Object} [searchParams] - Optional search parameters
 * @returns {Promise<Object>} FHIR resource or bundle
 */
export async function fetchFhirResource(resourceType, resourceId = null, searchParams = {}) {
  const fhirServerUrl = process.env.FHIR_SERVER_URL;
  
  if (!fhirServerUrl) {
    throw new Error('FHIR_SERVER_URL not configured');
  }
  
  // Build URL
  let url = `${fhirServerUrl}/${resourceType}`;
  if (resourceId) {
    url += `/${resourceId}`;
  }
  
  // Add search parameters
  if (Object.keys(searchParams).length > 0) {
    const params = new URLSearchParams();
    Object.entries(searchParams).forEach(([key, value]) => {
      params.append(key, value);
    });
    url += `?${params.toString()}`;
  }
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/fhir+json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error fetching ${resourceType}:`, error);
    throw error;
  }
}

/**
 * Create FHIR resource anonymously
 * @param {string} resourceType - FHIR resource type
 * @param {Object} resource - FHIR resource object
 * @returns {Promise<Object>} Created resource
 */
export async function createFhirResource(resourceType, resource) {
  const fhirServerUrl = process.env.FHIR_SERVER_URL;
  
  if (!fhirServerUrl) {
    throw new Error('FHIR_SERVER_URL not configured');
  }
  
  const url = `${fhirServerUrl}/${resourceType}`;
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/fhir+json',
        'Accept': 'application/fhir+json',
      },
      body: JSON.stringify(resource),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${response.statusText}\n${errorText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error creating ${resourceType}:`, error);
    throw error;
  }
}

/**
 * Get Patient by ID (anonymous)
 * @param {string} patientId - Patient ID
 * @returns {Promise<Object>} Patient resource
 */
export async function getPatientById(patientId) {
  return await fetchFhirResource('Patient', patientId);
}

/**
 * Search Patients (anonymous)
 * @param {Object} searchParams - Search parameters
 * @returns {Promise<Object>} Patient bundle
 */
export async function searchPatients(searchParams = {}) {
  return await fetchFhirResource('Patient', null, searchParams);
}

/**
 * Get Observations (anonymous)
 * @param {Object} searchParams - Search parameters (e.g., { patient: 'patient-id' })
 * @returns {Promise<Object>} Observation bundle
 */
export async function getObservations(searchParams = {}) {
  return await fetchFhirResource('Observation', null, searchParams);
}

/**
 * Get Conditions (anonymous)
 * @param {Object} searchParams - Search parameters
 * @returns {Promise<Object>} Condition bundle
 */
export async function getConditions(searchParams = {}) {
  return await fetchFhirResource('Condition', null, searchParams);
}

/**
 * Create Observation (anonymous)
 * @param {Object} observation - Observation resource
 * @returns {Promise<Object>} Created observation
 */
export async function createObservation(observation) {
  return await createFhirResource('Observation', observation);
}

