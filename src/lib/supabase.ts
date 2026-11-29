/**
 * Supabase project config + client.
 *
 * A static build cannot keep a secret, so the project URL and the *anon* key
 * are both public by design; what protects the data is row-level security in
 * the database (see `supabase/schema.sql`). Two ways to supply them:
 *
 *  1. Build-time: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (a `.env`
 *     file next to package.json, or the CI environment).
 *  2. At runtime: a `supabase.json` next to `index.html`
 *     (`{"url": "https://…supabase.co", "anonKey": "eyJ…"}`) — so the site
 *     already deployed on GitHub Pages can be pointed at a project without a
 *     rebuild. This file is fetched fresh, never cached.
 *
 * With neither present the app stays local-only and the Account panel says so
 * instead of failing at sign-in time.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export interface SupabaseConfig {
  url: string
  anonKey: string
}

/** Value that is still the template placeholder, not a real project. */
const PLACEHOLDER = /YOUR-|your-project|xxxxxxxx|REPLACE_ME/i

function clean(url: unknown, key: unknown): SupabaseConfig | null {
  const u = String(url ?? '').trim().replace(/\/+$/, '')
  const k = String(key ?? '').trim()
  if (!u || !k) return null
  if (PLACEHOLDER.test(u) || PLACEHOLDER.test(k)) return null
  if (!/^https?:\/\//i.test(u)) return null
  return { url: u, anonKey: k }
}

function fromEnv(): SupabaseConfig | null {
  const env = import.meta.env as Record<string, string | undefined>
  return clean(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
}

let config: SupabaseConfig | null = fromEnv()
let loading: Promise<SupabaseConfig | null> | null = null

export function supabaseConfig() {
  return config
}

export function supabaseReady() {
  return config !== null
}

/** Fetch `supabase.json` once. Resolves to the config, or null if there is none. */
export function loadSupabaseConfig(): Promise<SupabaseConfig | null> {
  if (config) return Promise.resolve(config)
  if (loading) return loading
  loading = (async () => {
    try {
      const href = new URL('supabase.json', document.baseURI).href
      const res = await fetch(href, { cache: 'no-store' })
      if (!res.ok) return null
      const json = (await res.json()) as { url?: string; anonKey?: string; anon_key?: string }
      config = clean(json.url, json.anonKey ?? json.anon_key)
      return config
    } catch {
      return null
    } finally {
      loading = null
    }
  })()
  return loading
}

let client: SupabaseClient | null = null

export function supabase(): SupabaseClient | null {
  if (!config) return null
  if (!client) {
    client = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Email-confirmation and password-reset links come back to this page
        // with the session in the URL fragment; supabase-js picks it up.
        detectSessionInUrl: true,
        storageKey: 'discipline-os-auth',
      },
    })
  }
  return client
}
