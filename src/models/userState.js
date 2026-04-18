/**
 * User State Model
 * Defines user states and state transition rules for the LINE bot
 * @module models/userState
 */

/**
 * User State Enumeration
 * Represents all possible states a user can be in
 */
export const UserState = {
  NEW_USER: 'NEW_USER',
  ROLE_SELECTED: 'ROLE_SELECTED',
  FHIR_AUTH_PENDING: 'FHIR_AUTH_PENDING',
  FHIR_AUTH_COMPLETED: 'FHIR_AUTH_COMPLETED',
  ETHNIC_PROMPT_PENDING: 'ETHNIC_PROMPT_PENDING',
  ETHNIC_PROMPT_COMPLETED: 'ETHNIC_PROMPT_COMPLETED',
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

/**
 * State Transition Rules
 * Defines valid state transitions: each state can only transition to states in its array
 */
export const stateTransitions = {
  [UserState.NEW_USER]: [UserState.ROLE_SELECTED],
  [UserState.ROLE_SELECTED]: [UserState.FHIR_AUTH_PENDING, UserState.ACTIVE],
  [UserState.FHIR_AUTH_PENDING]: [UserState.FHIR_AUTH_COMPLETED, UserState.ACTIVE],
  [UserState.FHIR_AUTH_COMPLETED]: [UserState.ACTIVE],
  [UserState.ETHNIC_PROMPT_PENDING]: [UserState.ETHNIC_PROMPT_COMPLETED, UserState.ACTIVE],
  [UserState.ETHNIC_PROMPT_COMPLETED]: [UserState.ACTIVE],
  [UserState.ACTIVE]: [UserState.INACTIVE, UserState.FHIR_AUTH_PENDING, UserState.ETHNIC_PROMPT_PENDING],
  [UserState.INACTIVE]: [UserState.ACTIVE],
};

/**
 * Validate if a state transition is allowed
 * @param {string} currentState - Current user state
 * @param {string} newState - Target state
 * @returns {boolean} Whether the transition is valid
 */
export function canTransition(currentState, newState) {
  // If no current state (new user), allow transition to NEW_USER or first states
  if (!currentState) {
    return newState === UserState.NEW_USER || 
           newState === UserState.ROLE_SELECTED || 
           newState === UserState.ACTIVE;
  }

  // Check if transition is defined in stateTransitions
  const allowedTransitions = stateTransitions[currentState];
  if (!allowedTransitions) {
    return false;
  }

  return allowedTransitions.includes(newState);
}

/**
 * Get pending actions based on current state
 * @param {string} state - Current user state
 * @returns {string[]} Array of pending action identifiers
 */
export function getPendingActionsForState(state) {
  const pendingActions = [];

  switch (state) {
    case UserState.NEW_USER:
      pendingActions.push('select_role');
      break;
    
    case UserState.ROLE_SELECTED:
      pendingActions.push('fhir_auth');
      break;
    
    case UserState.FHIR_AUTH_PENDING:
      pendingActions.push('complete_fhir_auth');
      break;
    
    case UserState.ETHNIC_PROMPT_PENDING:
      pendingActions.push('provide_ethnic_background');
      break;
    
    case UserState.INACTIVE:
      pendingActions.push('reactivate');
      break;
    
    case UserState.ACTIVE:
    case UserState.FHIR_AUTH_COMPLETED:
    case UserState.ETHNIC_PROMPT_COMPLETED:
      // No pending actions for these states
      break;
    
    default:
      // Unknown state
      break;
  }

  return pendingActions;
}

/**
 * Validate if a state string is a valid UserState
 * @param {string} state - State string to validate
 * @returns {boolean} Whether the state is valid
 */
export function isValidState(state) {
  return Object.values(UserState).includes(state);
}

