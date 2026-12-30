'use client'
import { SignOutButton } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'

/** Signed in with Clerk, but no Passage user has that email. Sending them to /sign-in would loop. */
export function NoAccount() {
  return (
    <main className="mx-auto flex min-h-screen max-w-[520px] flex-col items-start justify-center gap-4 px-6">
      <h1 className="m-0 font-serif text-[clamp(26px,3vw,36px)] font-semibold tracking-[-0.02em]">Your account has not been set up</h1>
      <p className="m-0 text-muted-foreground">
        You are signed in, but this email is not linked to a Passage account. Ask your organisation&apos;s admin to add it, or sign out and use another email.
      </p>
      <SignOutButton redirectUrl="/sign-in">
        <Button variant="outline" className="min-h-11">
          Sign out
        </Button>
      </SignOutButton>
    </main>
  )
}
