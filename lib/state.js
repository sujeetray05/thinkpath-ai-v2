import crypto from 'node:crypto';

const DEFAULT_SECRET = 'dev-only-secret-change-in-prod';
const sessionStore = new Map();
const MAX_TRACKED_RUNS = 1000;
const runTurnTracker = new Map();

/**
 * Create a fresh session state for a new tutoring run.
 * @returns {object}
 */
export function createInitialState() {
  return {
    runId: crypto.randomUUID(),
    turn: 0,
    hintsUsed: 0,
    clarifyUsed: false,
    status: 'active',
    history: [],
    understandingLabel: null,
  };
}

/**
 * Bounded in-memory replay check: rejects tokens whose turn is behind the
 * highest turn already processed for this runId.
 * @param {string} runId
 * @param {number} turn
 * @returns {boolean} true if fresh/valid, false if replayed
 */
export function isFreshRunTurn(runId, turn) {
  if (!runId) return true;
  const highestSeen = runTurnTracker.get(runId);
  if (highestSeen !== undefined && turn < highestSeen) {
    return false;
  }
  return true;
}

/**
 * Record the latest turn processed for a runId in a bounded FIFO map.
 * @param {string} runId
 * @param {number} turn
 */
export function recordRunTurn(runId, turn) {
  if (!runId) return;
  if (!runTurnTracker.has(runId) && runTurnTracker.size >= MAX_TRACKED_RUNS) {
    const oldestKey = runTurnTracker.keys().next().value;
    runTurnTracker.delete(oldestKey);
  }
  const prev = runTurnTracker.get(runId) ?? -1;
  if (turn > prev) {
    runTurnTracker.set(runId, turn);
  }
}

/**
 * Reset state for Start New Run (both stateless and optional sessionId store).
 * @param {string} [sessionId]
 * @returns {object}
 */
export function resetState(sessionId) {
  const fresh = createInitialState();
  if (sessionId) {
    sessionStore.set(sessionId, fresh);
  }
  return fresh;
}

/**
 * Retrieve state from the in-memory session store, creating one if absent.
 * @param {string} sessionId
 * @returns {object}
 */
export function getSessionState(sessionId) {
  if (!sessionStore.has(sessionId)) {
    sessionStore.set(sessionId, createInitialState());
  }
  return sessionStore.get(sessionId);
}

/**
 * Save state into the in-memory session store.
 * @param {string} sessionId
 * @param {object} state
 */
export function saveSessionState(sessionId, state) {
  sessionStore.set(sessionId, state);
}

function getSigningSecret() {
  return process.env.STATE_SECRET || process.env.GEMINI_API_KEY || DEFAULT_SECRET;
}

function getEncryptionKey() {
  return crypto.createHash('sha256').update(getSigningSecret()).digest();
}

/**
 * Encrypt and authenticate state (AES-256-GCM) so clients cannot read internal
 * assessment data or tamper with counters.
 * @param {object} state
 * @returns {string}
 */
export function signState(state) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(state), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${ciphertext.toString('base64url')}.${authTag.toString('base64url')}`;
}

/**
 * Verify and decrypt a state token. Throws on tampering, wrong key, or invalid format.
 * @param {string} token
 * @returns {object}
 */
export function verifyState(token) {
  if (typeof token !== 'string') {
    throw new Error('Invalid state token format');
  }
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((p) => !p)) {
    throw new Error('Invalid state token format');
  }

  const [ivB64, ctB64, tagB64] = parts;
  const iv = Buffer.from(ivB64, 'base64url');
  const ciphertext = Buffer.from(ctB64, 'base64url');
  const authTag = Buffer.from(tagB64, 'base64url');

  const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  return JSON.parse(plaintext);
}
