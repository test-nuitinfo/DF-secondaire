/**
 * Configuration API (variables Vite, cf. .env.example).
 *  VITE_API_MODE     : "mock" (par défaut, tant que le backend n'est pas prêt) | "real"
 *  VITE_API_BASE_URL : préfixe des routes (défaut "/api", proxy Vite → Spring Boot)
 *  VITE_API_TIMEOUT  : délai max d'une requête en ms (défaut 2000)
 */
const env = import.meta.env ?? {};
export const API_CONFIG = {
  mode: env.VITE_API_MODE === 'real' ? 'real' : 'mock',
  baseUrl: (env.VITE_API_BASE_URL || '/api').replace(/\/$/, ''),
  timeoutMs: Number(env.VITE_API_TIMEOUT) || 2000,
};
