// What people read on the case screens: server-rendered markup, server actions stubbed out.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('@/server/cases', () => ({ answerQuestion: vi.fn() }))
vi.mock('@/server/desk', () => ({}))
vi.mock('@/server/quotes', () => ({ approveQuote: vi.fn(), askAboutQuote: vi.fn() }))

const { DeskWorkspace } = await import('@/app/(app)/desk/[id]/workspace')
const { QuoteSection } = await import('@/app/(app)/cases/[id]/client')
const { noFlagsText } = await import('@/app/(app)/steps')

describe('desk workspace', () => {
  const props: Parameters<typeof DeskWorkspace>[0] = {
    caseId: 'c1', state: 'SanctionsReview', flagged: [], noFlagsText: '', questions: [], ai: null, aiStatus: null, classification: null, route: null, files: [],
    viewer: { role: 'analyst', canProposeClear: true, canDecideMatch: false, canClassify: true, canSign: false, canAskClient: true },
  }
  it('says "clear" only when there are results the viewer may see', () => {
    expect(noFlagsText(true, 4)).toContain('screened clear')
    expect(noFlagsText(true, 0)).toBe('Not screened yet.')
    expect(noFlagsText(false, 0)).toBe('You cannot view sanctions results.')
    expect(renderToStaticMarkup(createElement(DeskWorkspace, { ...props, noFlagsText: 'Not screened yet.' }))).not.toContain('screened clear')
  })
  it('shows client answers, and a reply box for open client questions', () => {
    const html = renderToStaticMarkup(
      createElement(DeskWorkspace, {
        ...props,
        questions: [
          { id: 'q1', text: 'Registration number?', answer: 'KRS 0000781245', fromClient: false },
          { id: 'q2', text: 'Why this fee?', answer: null, fromClient: true },
        ],
      }),
    )
    expect(html).toContain('KRS 0000781245')
    expect(html).toContain('Why this fee?')
    expect(html).toContain('id="reply-q2"')
    expect(html).not.toContain('id="reply-q1"')
  })
})

it('the route B approval button carries both prices', () => {
  const html = renderToStaticMarkup(
    createElement(QuoteSection, {
      quotes: [{ id: 'a', item: 'general_shipment', amount: 2500 }, { id: 'b', item: 'general_setup', amount: 25000 }],
      canApprove: true, caseRef: 'CTS-1', route: 'B', title: 't', orgName: 'o', buyer: 'b', deadline: '—', caseHref: '/cases/1',
    }),
  )
  expect(html).toContain('Approve £250 + £25 per shipment')
})
