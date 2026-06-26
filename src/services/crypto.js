/**
 * Frontend AES-256-GCM Encryption / Decryption
 * Uses the browser's built-in Web Crypto API (window.crypto.subtle).
 * No external libraries needed.
 *
 * Compatible with the backend Node.js crypto utility.
 *
 * Payload format (in transit):
 *   { iv: base64(12 bytes), data: base64(ciphertext + 16-byte auth tag) }
 */

const KEY_HEX = import.meta.env.VITE_ENCRYPTION_KEY;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes;
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes) {
  let binary = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary);
}

// ─── Key Import ───────────────────────────────────────────────────────────────

let _cachedKey = null;

async function importKey() {
  if (_cachedKey) return _cachedKey;
  if (!KEY_HEX || KEY_HEX.length !== 64) {
    throw new Error(
      'VITE_ENCRYPTION_KEY must be a 64-character hex string. ' +
        'Set it in frontend/.env matching the backend ENCRYPTION_KEY.'
    );
  }
  const keyBytes = hexToBytes(KEY_HEX);
  _cachedKey = await window.crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'AES-GCM' },
    false,           // not extractable
    ['encrypt', 'decrypt']
  );
  return _cachedKey;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Encrypt any JS value (string / object / array / number).
 * Objects are JSON-stringified before encryption.
 *
 * @param {*} data
 * @returns {Promise<{ iv: string, data: string }>}
 */
export async function encryptPayload(data) {
  const key = await importKey();
  const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV
  const plaintext = typeof data === 'string' ? data : JSON.stringify(data);
  const encoded = new TextEncoder().encode(plaintext);

  // AES-GCM result = ciphertext + auth tag (tag is automatically appended)
  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, tagLength: 128 },
    key,
    encoded
  );

  return {
    iv: bytesToBase64(iv),
    data: bytesToBase64(encrypted), // ciphertext + 16-byte tag combined
  };
}

/**
 * Decrypt an AES-256-GCM payload produced by the backend or `encryptPayload()`.
 *
 * @param {{ iv: string, data: string }} payload
 * @returns {Promise<*>} Parsed JSON value (or raw string if not valid JSON)
 */
export async function decryptPayload(payload) {
  const key = await importKey();
  const iv = base64ToBytes(payload.iv);
  const data = base64ToBytes(payload.data);

  // Web Crypto handles tag verification internally from the combined buffer
  const decrypted = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, tagLength: 128 },
    key,
    data
  );

  const text = new TextDecoder().decode(decrypted);
  try {
    return JSON.parse(text);
  } catch {
    return text; // fallback for plain-string encrypted values
  }
}

/**
 * Returns true if the encryption key is configured.
 * Used by the Axios interceptor to skip encryption gracefully in dev without a key.
 */
export function isEncryptionEnabled() {
  return Boolean(KEY_HEX && KEY_HEX.length === 64);
}
