'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { CLIENT_ROLES } from '@/domain/types'
import { logEvent } from '@/server/audit'
import { db } from '@/server/db'
import { DEV_SESSION_COOKIE, devSessionCookieOptions, signDevSession, tokenMatches } from '@/server/devSession'
import { userById } from '@/server/session'

export type DevUser = { id: string; label: string }
export type EnterState = { error: string } | { users: DevUser[] } | null

const GENERIC = 'Access denied. Check the token and try again.'

async function listUsers(): Promise<DevUser[]> {
  const [users, orgs] = await Promise.all([
    db().from('users').select('id, name, role, org_id').order('role').order('name'),
    db().from('organisations').select('id, name'),
  ])
  if (users.error) throw new Error(`load users: ${users.error.message}`)
  const orgName = (id: string | null) => orgs.data?.find((o) => o.id === id)?.name ?? 'no client organisation'
  return (users.data ?? []).map((u) => ({ id: u.id, label: `${u.name} (${u.role}, ${orgName(u.org_id)})` }))
}

// Two steps: a correct token alone returns the users to pick from, a correct token with a user signs in.
// Token entry for bots that cannot do Google SSO. The token only ever arrives in the POST body.
export async function enterDev(_prev: EnterState, form: FormData): Promise<EnterState> {
  const token = form.get('token')
  const userId = String(form.get('userId') ?? '')
  const allowed = typeof token === 'string' && tokenMatches(token)
  if (allowed && !userId) return { users: await listUsers() }
  const user = allowed ? await userById(userId) : null
  const cookie = user ? signDevSession(user.id) : null
  if (!user || !cookie) {
    await logEvent({ actorId: null, action: 'dev_enter_failed', object: 'user', objectId: userId.slice(0, 64) || 'unknown' })
    await new Promise((r) => setTimeout(r, 1000)) // slow down guessing
    return { error: GENERIC }
  }
  ;(await cookies()).set(DEV_SESSION_COOKIE, cookie, devSessionCookieOptions)
  await logEvent({ actorId: user.id, action: 'dev_enter', object: 'user', objectId: user.id, location: user.location })
  redirect(CLIENT_ROLES.includes(user.role) ? '/cases' : '/desk')
}
