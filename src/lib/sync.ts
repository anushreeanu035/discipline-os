/**
 * Cross-device sync.
 *
 * The app is a static site, so identity and storage both live in a GitHub
 * account the person already owns: the token is scoped to `gist`, and the
 * record is a private gist only that account can read. Nothing passes through
 * a server of ours, and the token never leaves the browser except to
 * api.github.com.
 *
 * The adapter surface is deliberately small (whoami / pull / push) so an
 * email-password backend can replace it without touching the store.
 */

const API = 'https://api.github.com'
export const GIST_DESC = 'Discipline OS · synced study record (do not rename this gist)'
export const GIST_FILE = 'discipline-os.json'

export interface Identity {
  login: string
  name: string
  avatar: string
}

export interface Snapshot {
  brand: 'discipline-os'
  version: number
  savedAt: string
  device: string
  data: Record<string, unknown>
}

export class SyncError extends Error {
  code: 'auth' | 'network' | 'rate' | 'unknown'
  constructor(message: string, code: SyncError['code'] = 'unknown') {
    super(message)
    this.code = code
  }
}

async function call(path: string, token: string, init: RequestInit = {}, api = API) {
  let res: Response
  try {
    res = await fetch(`${api}${path}`, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
    })
  } catch {
    throw new SyncError('Could not reach GitHub. Check the connection and try again.', 'network')
  }
  if (res.status === 401 || res.status === 403) {
    const remaining = res.headers.get('x-ratelimit-remaining')
    if (res.status === 403 && remaining === '0') throw new SyncError('GitHub rate limit reached. Try again in a few minutes.', 'rate')
    throw new SyncError(res.status === 401 ? 'That token was rejected. It may have expired or been revoked.' : 'GitHub refused the request for that token.', 'auth')
  }
  if (!res.ok) throw new SyncError(`GitHub returned ${res.status}.`, 'unknown')
  return res
}

export async function whoami(token: string, api = API): Promise<Identity> {
  const res = await call('/user', token, {}, api)
  const u = await res.json()
  return { login: u.login, name: u.name || u.login, avatar: u.avatar_url }
}

/** Find the person's sync gist, creating it on first use. */
export async function findGist(token: string, api = API): Promise<string> {
  const res = await call('/gists?per_page=100', token, {}, api)
  const list: { id: string; description: string | null }[] = await res.json()
  const hit = list.find((g) => (g.description ?? '').startsWith('Discipline OS'))
  if (hit) return hit.id
  const created = await call(
    '/gists',
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        description: GIST_DESC,
        public: false,
        files: { [GIST_FILE]: { content: JSON.stringify({ brand: 'discipline-os', version: 1, savedAt: new Date(0).toISOString(), empty: true }) } },
      }),
    },
    api,
  )
  const g = await created.json()
  return g.id
}

export async function pull(token: string, gistId: string, api = API): Promise<Snapshot | null> {
  const res = await call(`/gists/${gistId}`, token, {}, api)
  const g = await res.json()
  const file = g.files?.[GIST_FILE]
  if (!file) return null
  let content = file.content
  if (file.truncated && file.raw_url) {
    const raw = await fetch(file.raw_url, { headers: { Authorization: `Bearer ${token}` } })
    content = await raw.text()
  }
  try {
    const parsed = JSON.parse(content) as Snapshot
    if (parsed.brand !== 'discipline-os' || !parsed.data) return null
    return parsed
  } catch {
    return null
  }
}

export async function push(token: string, gistId: string, snapshot: Snapshot, api = API): Promise<void> {
  await call(
    `/gists/${gistId}`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify({
        description: GIST_DESC,
        files: { [GIST_FILE]: { content: JSON.stringify(snapshot) } },
      }),
    },
    api,
  )
}

export function deviceLabel() {
  const ua = navigator.userAgent
  if (/android/i.test(ua)) return 'Android'
  if (/iphone|ipad/i.test(ua)) return 'iOS'
  if (/mac/i.test(ua)) return 'Mac'
  if (/win/i.test(ua)) return 'Windows'
  return 'Browser'
}

/** Which snapshot wins. Last write wins, but never let an empty device wipe a real record. */
export function newer(a: Snapshot | null, b: Snapshot | null): 'local' | 'remote' | 'same' {
  if (!a && !b) return 'same'
  if (!a) return 'remote'
  if (!b) return 'local'
  const am = countRecords(a)
  const bm = countRecords(b)
  if (am === 0 && bm > 0) return 'remote'
  if (bm === 0 && am > 0) return 'local'
  const at = Date.parse(a.savedAt) || 0
  const bt = Date.parse(b.savedAt) || 0
  return at >= bt ? 'local' : 'remote'
}

export function countRecords(s: Snapshot) {
  const d = s.data as Record<string, unknown[]>
  return ['missions', 'proofs', 'sessions', 'journal'].reduce((n, k) => n + (Array.isArray(d[k]) ? (d[k] as unknown[]).length : 0), 0)
}
