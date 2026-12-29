'use client'
import { useActionState, useState } from 'react'
import { enterDev, type EnterState } from './actions'

export function EnterForm() {
  const [state, action, pending] = useActionState<EnterState, FormData>(enterDev, null)
  const [token, setToken] = useState('') // kept for the second step; React clears uncontrolled fields after an action
  const users = state && 'users' in state ? state.users : null
  return (
    <form action={action} id="dev-enter-form">
      <p>
        <label htmlFor="token">Developer access token</label>
        <input id="token" name="token" type="password" autoComplete="off" required value={token} onChange={(e) => setToken(e.target.value)} />
      </p>
      {users && (
        <p>
          <label htmlFor="userId">Act as</label>
          <select id="userId" name="userId" required>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </p>
      )}
      {state && 'error' in state && (
        <p role="alert" id="dev-enter-error">
          {state.error}
        </p>
      )}
      <button type="submit" id="dev-enter-submit" disabled={pending}>
        {pending ? 'Checking…' : users ? 'Enter' : 'Continue'}
      </button>
    </form>
  )
}
