// Developer entry with an access token (for automated agents that cannot do SSO). Available in every
// environment; a 404 when DEV_ACCESS_TOKEN is unset or short. Users are listed only after a correct token.
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { devEntryEnabled } from '@/server/devSession'
import { EnterForm } from './EnterForm'

export default function DevEnterPage() {
  return (
    <Suspense fallback={null}>
      <Entry />
    </Suspense>
  )
}

async function Entry() {
  await connection() // read the token setting at request time
  if (!devEntryEnabled()) notFound()
  return (
    <main>
      <h1>Developer entry</h1>
      <p>Enter the developer access token, then pick a seeded user. Every failed attempt and sign-in is written to the audit log.</p>
      <EnterForm />
    </main>
  )
}
