'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { NewShipmentWizard, WIZARD_FIELDS, type WizardFileType } from '@/components/passage/new-shipment-wizard'
import { createCase, prepareUploads } from '@/server/cases'

const TYPES: WizardFileType[] = ['spec', 'bom', 'order']

// The wizard names files per type (file_spec, sensitivity_spec…). Files go straight to the private
// bucket (a server action body is capped at 1 MB) and the form carries their paths in the generic
// repeated contract (file / file_name / file_type / file_sensitivity).
async function toIntake(fd: FormData): Promise<FormData | { errors: string[] }> {
  const out = new FormData()
  for (const [k, v] of fd.entries()) {
    if (TYPES.some((t) => k === WIZARD_FIELDS.file(t) || k === WIZARD_FIELDS.sensitivity(t))) continue
    out.append(k, v)
  }
  const files = TYPES.flatMap((type) => {
    const file = fd.get(WIZARD_FIELDS.file(type))
    return file instanceof File && file.name ? [{ file, type, sensitivity: String(fd.get(WIZARD_FIELDS.sensitivity(type)) ?? 'unclassified') }] : []
  })
  const prepared = await prepareUploads(files.map(({ file, sensitivity }) => ({ name: file.name, size: file.size, sensitivity })))
  if ('errors' in prepared) return prepared
  await Promise.all(
    files.map(async ({ file }, i) => {
      const res = await fetch(prepared.uploads[i].url, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
      })
      if (!res.ok) throw new Error(`upload failed for ${file.name}: ${res.status}`)
    }),
  )
  files.forEach(({ file, type, sensitivity }, i) => {
    out.append('file', prepared.uploads[i].path)
    out.append('file_name', file.name)
    out.append('file_type', type)
    out.append('file_sensitivity', sensitivity)
  })
  return out
}

export function NewCaseForm() {
  const router = useRouter()
  const [errors, setErrors] = useState<string[]>([])

  return (
    <>
      {errors.length > 0 && (
        <div role="alert" className="mb-6 rounded-lg border border-bad-border bg-bad-bg px-5 py-4 text-bad">
          <p className="m-0 font-semibold">We couldn&apos;t submit this shipment:</p>
          <ul className="mt-2 mb-0 pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      <NewShipmentWizard
        onSubmit={async (fd) => {
          setErrors([])
          const fail = (messages: string[]) => {
            setErrors(messages)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }
          let res: Awaited<ReturnType<typeof createCase>>
          try {
            const intake = await toIntake(fd)
            if ('errors' in intake) return fail(intake.errors)
            res = await createCase(intake)
          } catch (e) {
            console.error(e)
            return fail(['Something went wrong while sending it. Your details are still here: check Shipments in case it arrived, then try again.'])
          }
          if ('errors' in res) return fail(res.errors)
          if (res.missing.length) toast.warning('Saved, but some items are missing', { description: res.missing.join(' · ') })
          else toast.success('Submitted for screening')
          if (res.warning) toast.warning(res.warning)
          router.push(`/cases/${res.caseId}`)
        }}
      />
    </>
  )
}
