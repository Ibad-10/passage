import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { NoAccount } from '@/components/passage/no-account'
import { getCurrentUser, hasClerkSession } from '@/server/session'
import { isClientUser } from '@/server/core'

// Home: send each user to their workspace.
export default function Home() {
  return (
    <Suspense>
      <Go />
    </Suspense>
  )
}

async function Go() {
  await connection()
  const user = await getCurrentUser()
  if (!user) {
    if (await hasClerkSession()) return <NoAccount />
    redirect('/sign-in')
  }
  redirect(isClientUser(user) ? '/cases' : '/desk')
}
