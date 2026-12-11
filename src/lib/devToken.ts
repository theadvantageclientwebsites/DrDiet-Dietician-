/**
 * devToken.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for dev-fake-token detection.
 * Import this everywhere instead of duplicating the localStorage read.
 */
import { AUTH_STORE_KEY } from '@/store/authStore'

export const DEV_FAKE_TOKEN = 'dev-fake-token'

export function isDevToken(): boolean {
  // Only active in development builds — always false in production
  if (!import.meta.env.DEV) return false
  try {
    const raw = localStorage.getItem(AUTH_STORE_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { state?: { token?: string } }
    return parsed?.state?.token === DEV_FAKE_TOKEN
  } catch {
    return false
  }
}
