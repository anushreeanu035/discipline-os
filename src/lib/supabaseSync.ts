/**
 * Email accounts + record storage on Supabase.
 *
 * Same adapter surface the GitHub gist adapter uses (whoami / pull / push), so
 * the store does not care which one is signed in. Auth is Supabase Auth
 * (email + password, with confirmation and reset mail); the record is one row
 * per account in `public.records`, readable and writable only by its owner
 * through row-level security.
 */
import { supabase, supabaseReady } from './supabase'
import type { Snapshot } from './sync'

export type SupabaseErrorCode = 'auth' | 'network' | 'config' | 'rate' | 'unknown'

export class SupabaseError extends Error {
  code: SupabaseErrorCode
  constructor(message: string, code: SupabaseErrorCode = 'unknown') {
    super(message)
    this.code = code
  }
}

export interface Account {
  userId: string
  email: string
}

/** Turn a Supabase error into one sentence a person can act on. */
export function friendlyError(e: unknown): SupabaseError {
  if (e instanceof SupabaseError) return e
  const raw = e as { message?: string; status?: number; code?: string; name?: string } | null
  const msg = (raw?.message ?? '').toLowerCase()
  const status = raw?.status
  const code = (raw?.code ?? '').toLowerCase()

  if (raw?.name === 'AuthRetryableFetchError' || msg.includes('failed to fetch') || msg.includes('network')) {
    return new SupabaseError('Could not reach the server. Check your connection and try again.', 'network')
  }
  if (msg.includes('invalid login credentials')) {
    return new SupabaseError('That email and password do not match an account.', 'auth')
  }
  if (msg.includes('email not confirmed')) {
    return new SupabaseError('That email is not confirmed yet — open the link we emailed you first.', 'auth')
  }
  if (msg.includes('already registered') || code === 'user_already_exists') {
    return new SupabaseError('An account with that email already exists. Sign in instead.', 'auth')
  }
  if (msg.includes('password should be') || msg.includes('password is too short') || code === 'weak_password') {
    return new SupabaseError('Use a password of at least 6 characters.', 'auth')
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid email') || msg.includes('email address') ) {
    return new SupabaseError('That email address does not look right.', 'auth')
  }
  if (msg.includes('for security purposes') || status === 429) {
    return new SupabaseError('Too many attempts just now. Wait a minute and try again.', 'rate')
  }
  if (msg.includes('row-level security') || code === '42501') {
    return new SupabaseError('The database refused that request. Check the row-level security policies.', 'auth')
  }
  if (msg.includes('relation') && msg.includes('does not exist')) {
    return new SupabaseError('The records table does not exist yet — run supabase/schema.sql in the project.', 'config')
  }
  if (raw?.message) return new SupabaseError(raw.message, 'unknown')
  return new SupabaseError('Something went wrong. Try again.', 'unknown')
}

function require() {
  const sb = supabase()
  if (!sb || !supabaseReady()) throw new SupabaseError('Email accounts are not configured on this build yet.', 'config')
  return sb
}

/** Where Supabase sends people back to after a confirmation or reset email. */
function here() {
  return new URL('.', document.baseURI).href
}

export async function signUpWithEmail(email: string, password: string): Promise<{ needsConfirm: boolean }> {
  const sb = require()
  const { data, error } = await sb.auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: here() },
  })
  if (error) throw friendlyError(error)
  // With "Confirm email" switched on, Supabase returns a user but no session.
  const needsConfirm = !data.session && !!data.user
  return { needsConfirm }
}

export async function signInWithEmail(email: string, password: string): Promise<Account> {
  const sb = require()
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw friendlyError(error)
  if (!data.user) throw new SupabaseError('Sign in did not return an account.', 'auth')
  return { userId: data.user.id, email: data.user.email ?? email.trim() }
}

export async function sendPasswordReset(email: string): Promise<void> {
  const sb = require()
  const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: here() })
  if (error) throw friendlyError(error)
}

export async function signOutAccount(): Promise<void> {
  const sb = supabase()
  if (!sb) return
  const { error } = await sb.auth.signOut()
  if (error) throw friendlyError(error)
}

/** The session already sitting in this browser, if any. */
export async function currentAccount(): Promise<Account | null> {
  const sb = supabase()
  if (!sb) return null
  const { data, error } = await sb.auth.getSession()
  if (error) return null
  const user = data.session?.user
  if (!user) return null
  return { userId: user.id, email: user.email ?? '' }
}

/** Fires when a confirmation/reset link lands, or the token refreshes. */
export function onAuthChange(cb: (account: Account | null, event: string) => void) {
  const sb = supabase()
  if (!sb) return () => {}
  const { data } = sb.auth.onAuthStateChange((event, session) => {
    cb(session?.user ? { userId: session.user.id, email: session.user.email ?? '' } : null, event)
  })
  return () => data.subscription.unsubscribe()
}

/** Used after a reset link has signed the person in. */
export async function setNewPassword(password: string): Promise<void> {
  const sb = require()
  const { error } = await sb.auth.updateUser({ password })
  if (error) throw friendlyError(error)
}

export async function pullRecord(userId: string): Promise<Snapshot | null> {
  const sb = require()
  const { data, error } = await sb
    .from('records')
    .select('snapshot')
    .eq('user_id', userId)
    .limit(1)
  if (error) throw friendlyError(error)
  const snapshot = (data?.[0] as { snapshot?: Snapshot } | undefined)?.snapshot
  if (!snapshot || snapshot.brand !== 'discipline-os' || !snapshot.data) return null
  return snapshot
}

export async function pushRecord(userId: string, snapshot: Snapshot): Promise<void> {
  const sb = require()
  const { error } = await sb
    .from('records')
    .upsert(
      { user_id: userId, snapshot, saved_at: snapshot.savedAt, device: snapshot.device, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    )
  if (error) throw friendlyError(error)
}
