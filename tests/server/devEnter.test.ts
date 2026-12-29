// The developer entry page must not reveal who the users are before a correct token.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeDb } from './fakeDb'

const h = vi.hoisted(() => ({ db: null as unknown as import('./fakeDb').FakeDb, set: vi.fn(), log: vi.fn() }))
vi.mock('@/server/db', () => ({ db: () => h.db }))
vi.mock('@/server/audit', () => ({ logEvent: h.log }))
vi.mock('next/headers', () => ({ cookies: async () => ({ set: h.set }) }))
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`) } }))
vi.mock('@/server/session', () => ({ userById: async (id: string) => h.db.rows('users').find((u) => u.id === id) ?? null }))
const { enterDev } = await import('@/app/dev/enter/actions')
const { devEntryEnabled } = await import('@/server/devSession')

const TOKEN = 'a-very-long-dev-access-token-0123456789'
const form = (v: Record<string, string>) => {
  const f = new FormData()
  for (const [k, x] of Object.entries(v)) f.set(k, x)
  return f
}

beforeEach(() => {
  vi.stubEnv('DEV_ACCESS_TOKEN', TOKEN)
  h.set.mockClear()
  h.log.mockClear()
  h.db = new FakeDb({ users: [{ id: 'u1', name: 'Owen Officer', role: 'officer', org_id: null }], organisations: [] })
})

describe('enterDev', () => {
  it('a wrong or missing token reveals no users and is logged', async () => {
    for (const v of [{ token: 'wrong' }, {}, { token: 'wrong', userId: 'u1' }] as Record<string, string>[]) {
      const r = await enterDev(null, form(v))
      expect(r).toEqual({ error: expect.any(String) })
      expect(JSON.stringify(r)).not.toContain('Owen')
    }
    expect(h.log).toHaveBeenCalledTimes(3)
    expect(h.set).not.toHaveBeenCalled()
  })
  it('a correct token lists users first, then signs in as the chosen one', async () => {
    expect(await enterDev(null, form({ token: TOKEN }))).toEqual({ users: [{ id: 'u1', label: 'Owen Officer (officer, no client organisation)' }] })
    expect(h.set).not.toHaveBeenCalled()
    await expect(enterDev(null, form({ token: TOKEN, userId: 'u1' }))).rejects.toThrow('redirect /desk')
    expect(h.set).toHaveBeenCalledOnce()
  })
  it('is switched off without a long enough token', async () => {
    vi.stubEnv('DEV_ACCESS_TOKEN', 'short')
    expect(devEntryEnabled()).toBe(false)
    expect(await enterDev(null, form({ token: 'short' }))).toEqual({ error: expect.any(String) })
  })
})
