/* When the wristband's readings need someone's attention. Not emergencies (Help and falls are), but not to be left
   for days: low blood oxygen, an irregular heart rhythm, unsteady walking (a fall-risk sign). Pure, for tests. */
import type { HealthNotice, HealthNoticeKind, WatchMetrics } from '../state/types'

/** Blood oxygen below this is low for her (normal is 95 to 100). */
export const SPO2_LOW = 92
/** The same notice is not raised again within this time, so a reading that stays low does not nag. */
export const QUIET_MS = 6 * 3_600_000
/** How long a notice stays on the family's Today screen if nobody marks it seen. */
export const NOTICE_SHOWN_MS = 12 * 3_600_000

export function troubleIn(m: WatchMetrics): { kind: HealthNoticeKind; value: string }[] {
  const out: { kind: HealthNoticeKind; value: string }[] = []
  if (m.spo2 < SPO2_LOW) out.push({ kind: 'spo2_low', value: `${m.spo2}%` })
  if (!m.rhythmRegular) out.push({ kind: 'rhythm_irregular', value: 'irregular' })
  if (m.steadiness !== 'ok') out.push({ kind: 'steadiness_low', value: m.steadiness === 'very_low' ? 'very low' : 'low' })
  return out
}

/** New notices to raise for these readings: a problem that was not already noticed in the last few hours. */
export function newNotices(m: WatchMetrics, notices: HealthNotice[], now: number): { kind: HealthNoticeKind; value: string }[] {
  return troubleIn(m).filter((t) => !notices.some((n) => n.kind === t.kind && now - n.at < QUIET_MS))
}

/** The notices still worth showing on Today: recent, and not yet seen by the family. */
export function openNotices(notices: HealthNotice[], now: number): HealthNotice[] {
  return notices.filter((n) => !n.seenBy && now - n.at < NOTICE_SHOWN_MS)
}

/** The notices she has not answered yet on her phone (only the last hour: an old one is not brought up again). */
export function unansweredNotices(notices: HealthNotice[], now: number): HealthNotice[] {
  return notices.filter((n) => !n.her && now - n.at < 3_600_000)
}
