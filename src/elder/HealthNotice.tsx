/* When the wristband notices something (low oxygen, an uneven heartbeat, unsteady walking): a calm full screen, in big
   words, with Aashna saying what happened and what to do now. Not an alarm: she answers "I'm okay" or calls her
   daughter or son; the family's app shows the notice and her answer. */
import { Phone } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { loc, type StringKey, type T } from '../i18n'
import { Aashna } from '../shared/Aashna'
import { actions } from '../state/store'
import type { AppState, Contact, HealthNotice, HealthNoticeKind, Lang } from '../state/types'
import { chime } from '../voice/chime'
import type { Playback } from '../voice/player'
import { voiceOut } from '../voice/useConversation'

const WORDS: Record<HealthNoticeKind, { title: StringKey; body: StringKey }> = {
  spo2_low: { title: 'noticeSpo2Title', body: 'noticeSpo2Body' },
  rhythm_irregular: { title: 'noticeRhythmTitle', body: 'noticeRhythmBody' },
  steadiness_low: { title: 'noticeSteadyTitle', body: 'noticeSteadyBody' },
}

export function HealthNoticeOverlay({
  notice,
  state,
  t,
  lang,
  onCall,
}: {
  notice: HealthNotice
  state: AppState
  t: T
  lang: Lang
  onCall: (c: Contact) => void
}) {
  const level = useRef(0)
  const words = WORDS[notice.kind]
  const family = state.contacts.filter((c) => c.relation === 'daughter' || c.relation === 'son')
  const first = family[0]
  // She is told the family knows only when it is true (she shares the wristband with them).
  const told = state.sharing.wristband && family.length > 0 ? t('noticeToldFamily', { names: family.map((c) => loc(c.name, lang)).join(', ') }) : ''
  const line = [t(words.title), t(words.body), told].filter(Boolean).join(' ')

  useEffect(() => {
    let gone = false
    let pb: Playback | null = null
    void (async () => {
      await chime()
      if (gone) return
      try {
        pb = await voiceOut(line, lang, (l) => (level.current = l))
        if (gone) pb?.stop()
      } catch (e) {
        console.warn('[notice] could not speak:', (e as Error).message)
      }
    })()
    return () => {
      gone = true
      pb?.stop()
    }
    // Said once per notice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice.id])

  return (
    <div className="overlay notice-overlay" role="alertdialog" aria-modal="true" aria-label={t(words.title)}>
      <div className="overlay-inner">
        <Aashna mood="concerned" size={130} level={level} label="" />
        <h2 className="ov-title dark">{t(words.title)}</h2>
        <p className="ov-text">{t(words.body)}</p>
        {told && <p className="notice-told">{told}</p>}
        <button type="button" className="big-btn leaf wide tall" onClick={() => actions.answerNotice(notice.id, 'ok')} autoFocus>
          {t('imOkay')}
        </button>
        {first && (
          <button
            type="button"
            className="big-btn white-ink wide"
            onClick={() => {
              actions.answerNotice(notice.id, 'call')
              onCall(first)
            }}
          >
            <Phone size={24} strokeWidth={2.4} aria-hidden="true" />
            {t('noticeCall', { name: loc(first.name, lang) })}
          </button>
        )}
      </div>
    </div>
  )
}
