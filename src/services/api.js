/**
 * Axios API Instance with AES-256-GCM Encryption Layer
 *
 * Request interceptor:
 *   - For POST / PUT / PATCH requests with a body: encrypts the payload
 *     and wraps it as { __enc: true, payload: { iv, data } }
 *
 * Response interceptor:
 *   - If response contains { __enc: true, payload: { iv, data } }: decrypts it
 *   - Otherwise passes through as-is (e.g. health check)
 */
import axios from 'axios';
import { encryptPayload, decryptPayload, isEncryptionEnabled } from './crypto';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Request Interceptor ──────────────────────────────────────────────────────
// Attach auth token + encrypt body (for mutating methods that carry a payload)
api.interceptors.request.use(
  async (config) => {
    // 1. Attach Authorization header
    const token = localStorage.getItem('garkoti_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // 2. Encrypt body for POST / PUT / PATCH (skip if no body or encryption not configured)
    const methodsWithBody = ['post', 'put', 'patch'];
    if (
      isEncryptionEnabled() &&
      methodsWithBody.includes(config.method?.toLowerCase()) &&
      config.data &&
      // Skip multipart/form-data (file uploads) — can't encrypt FormData
      !(config.data instanceof FormData)
    ) {
      try {
        const payload = await encryptPayload(config.data);
        config.data = { __enc: true, payload };
      } catch (err) {
        console.warn('[api] Request encryption failed — sending plain:', err.message);
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor ─────────────────────────────────────────────────────
// Decrypt any encrypted response from the backend
api.interceptors.response.use(
  async (response) => {
    if (
      isEncryptionEnabled() &&
      response.data?.__enc === true &&
      response.data?.payload
    ) {
      try {
        response.data = await decryptPayload(response.data.payload);
      } catch (err) {
        console.warn('[api] Response decryption failed — returning raw:', err.message);
      }
    }
    return response;
  },
  async (error) => {
    // Also decrypt error responses (e.g. 4xx / 5xx with encrypted body)
    if (
      isEncryptionEnabled() &&
      error.response?.data?.__enc === true &&
      error.response?.data?.payload
    ) {
      try {
        error.response.data = await decryptPayload(error.response.data.payload);
      } catch {
        // ignore — leave raw on decrypt failure
      }
    }
    return Promise.reject(error);
  }
);

export default api;
