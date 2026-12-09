import type { AppState, Contribution, MealRequest, Role } from './types.ts'
import { fmtDate, fmtTime } from './format.ts'

export interface NextStep {
  who: 'you' | 'them' | 'none'
  title: string
  detail: string
}

/** Plain-language "what happens next" for every contribution state, from each side's point of view. */
export function nextStep(state: AppState, c: Contribution, req: MealRequest, role: Role, today: string): NextStep {
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const task = state.tasks.find((t) => t.contributionId === c.id && t.status !== 'cancelled')
  const when = `${fmtDate(req.date, today, { short: true })} at ${fmtTime(c.arrivalTime)}`
  const overdue = c.status === 'accepted' && req.date < today
  const donorSide = role === 'donor'
  if (overdue && donorSide && state.issues.some((i) => i.contributionId === c.id && i.raisedBy === 'donor' && !i.resolved))
    return { who: 'them', title: 'The Sufra team is checking your report', detail: 'They’ll confirm the handover with the organization.' }
  switch (c.status) {
    case 'pending':
      return donorSide
        ? { who: 'them', title: `Waiting for ${org.name} to review`, detail: 'They’ll accept, decline or ask a question. Your meals are held for this request until then.' }
        : { who: 'you', title: 'Review this pledge', detail: `Accept, decline with a reason, or ask ${donor.name} a question.` }
    case 'clarification':
      return donorSide
        ? { who: 'you', title: 'Answer the organization’s question', detail: 'They can’t accept until you reply. Your meals stay held meanwhile.' }
        : { who: 'them', title: `Waiting for ${donor.name} to reply`, detail: 'You can still accept or decline now if you’ve decided.' }
    case 'accepted':
      if (overdue)
        return donorSide
          ? { who: 'them', title: 'Waiting for the organization to confirm receipt', detail: 'The handover time has passed. If you delivered and it isn’t confirmed, report a problem.' }
          : { who: 'you', title: 'Handover time has passed — confirm what arrived', detail: 'Enter the donor’s code if food arrived, record a partial amount, or mark it not received.' }
      if (task && task.status === 'open')
        return donorSide
          ? { who: 'them', title: 'A volunteer is being arranged to collect', detail: `Have the food ready for collection ${when}.` }
          : { who: 'you', title: 'Volunteer needed', detail: 'Your collection task is open for volunteers. Release or reassign if nobody takes it.' }
      if (task && (task.status === 'assigned' || task.status === 'picked_up'))
        return donorSide
          ? { who: 'you', title: `Hand the food to the volunteer ${when}`, detail: 'Show them your handover code so the organization can confirm receipt.' }
          : { who: 'them', title: task.status === 'picked_up' ? 'Volunteer is on the way with the food' : `Volunteer collecting ${when}`, detail: 'Confirm receipt with the donor’s code when it arrives.' }
      return donorSide
        ? { who: 'you', title: c.handover === 'Organization collects' ? `Have the food ready for collection ${when}` : `Drop off the food ${when}`, detail: 'Show your handover code. Running late? Update your time so they can plan.' }
        : { who: 'you', title: `Handover scheduled ${when}`, detail: 'When the food arrives, enter the donor’s 4-digit code to confirm receipt.' }
    case 'completed': {
      const partial = (c.receivedQuantity ?? c.quantity) < c.quantity
      return { who: 'none', title: partial ? `Received ${c.receivedQuantity} of ${c.quantity}` : 'Received — counted as delivered impact', detail: partial ? 'Only the received meals count as delivered; the rest went back to the request.' : `${org.name} confirmed receipt with the handover code.` }
    }
    case 'not_received':
      if (donorSide && state.issues.some((i) => i.contributionId === c.id && i.raisedBy === 'donor' && !i.resolved))
        return { who: 'them', title: 'The Sufra team is checking your report', detail: 'They’ll confirm with the organization. If the food was received, it will be counted.' }
      return donorSide
        ? { who: 'you', title: 'Marked as not received', detail: 'If you did deliver, report a problem so the Sufra team can check with the organization.' }
        : { who: 'none', title: 'Marked as not received', detail: 'These meals were not counted and went back to the request.' }
    case 'declined':
      return { who: 'none', title: 'Declined', detail: donorSide ? 'Your meals weren’t needed here. Other organizations may need them.' : 'The donor was told why.' }
    case 'cancelled':
      return { who: 'none', title: 'Cancelled', detail: 'The meals were released back to the request.' }
  }
}
