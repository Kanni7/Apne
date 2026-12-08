import { AlertTriangle, Check, PhoneOff } from 'lucide-react'
import { loc, type T } from '../i18n'
import { Aashna } from '../shared/Aashna'
import { Avatar, CountdownRing } from '../shared/bits'
import { useCountdown } from '../shared/hooks'
import { actions } from '../state/store'
import type { Alert, AppState, Contact, FallCheck, Lang } from '../state/types'

/** Help button pressed: 5 seconds to cancel an accidental press, then the family is alerted. */
export function SosCountdown({ startedAt, t, onClose }: { startedAt: number; t: T; onClose: () => void }) {
  const left = useCountdown(startedAt, 5, () => {
    actions.raiseAlert('sos')
    onClose()
  })
  return (
    <div className="overlay sos-overlay" role="alertdialog" aria-modal="true" aria-label={t('sosCountdown')}>
      <div className="overlay-inner">
        <p className="ov-title">{t('sosCountdown')}</p>
        <CountdownRing left={left} total={5} size={168} color="#fffaf2">
          <span className="ov-count">{left}</span>
        </CountdownRing>
        <p className="ov-sub">{t('sosIn', { n: left })}</p>
        <button type="button" className="big-btn white wide" onClick={onClose} autoFocus>
          {t('cancel')}
        </button>
      </div>
    </div>
  )
}

/** The family has been alerted; stays until she says she is okay (or the family resolves it). */
export function AlertActive({ alert, t }: { alert: Alert; t: T }) {
  const seen = alert.status === 'acknowledged'
  return (
    <div className="overlay calm-overlay" role="alertdialog" aria-modal="true" aria-label={t('helpComing')}>
      <div className="overlay-inner">
        <Aashna mood={seen ? 'happy' : 'idle'} size={150} label="" />
        <h2 className="ov-title dark">{t('helpComing')}</h2>
        <p className="ov-text">{seen ? t('familySeen', { name: alert.ackBy ?? '' }) : t('familyTold')}</p>
        {!seen && (
          <div className="pulse-row" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        )}
        <button type="button" className="big-btn leaf wide" onClick={() => actions.resolveAlert(alert.id)}>
          <Check size={26} strokeWidth={3} aria-hidden="true" />
          {t('imOkayNow')}
        </button>
      </div>
    </div>
  )
}

/** A possible fall: Aashna asks first, so a dropped phone or a sudden sit-down does not alarm the family. */
export function FallCheckOverlay({ check, state, t, lang }: { check: FallCheck; state: AppState; t: T; lang: Lang }) {
  const left = useCountdown(check.startedAt, check.seconds, () => actions.fallCheckEscalate())
  return (
    <div className="overlay fall-overlay" role="alertdialog" aria-modal="true" aria-label={t('fallAsk', { name: '' })}>
      <div className="overlay-inner">
        <Aashna mood="concerned" size={150} label="" />
        <h2 className="ov-title dark">{t('fallAsk', { name: loc(state.profile.elder.addressAs, lang) })}</h2>
        <div className="fall-actions">
          <button type="button" className="big-btn leaf wide tall" onClick={() => actions.fallCheckOk()} autoFocus>
            {t('imOkay')}
          </button>
          <button type="button" className="big-btn alert wide tall" onClick={() => actions.raiseAlert('fall')}>
            <AlertTriangle size={24} strokeWidth={2.5} aria-hidden="true" />
            {t('needHelp')}
          </button>
        </div>
        <div className="fall-timer">
          <CountdownRing left={left} total={check.seconds} size={56} color="var(--terracotta)">
            <span className="fall-count">{left}</span>
          </CountdownRing>
          <p>{t('fallWillTell', { n: left })}</p>
        </div>
      </div>
    </div>
  )
}

export function CallingOverlay({ contact, t, lang, onEnd }: { contact: Contact; t: T; lang: Lang; onEnd: () => void }) {
  const name = loc(contact.name, lang)
  return (
    <div className="overlay call-overlay" role="dialog" aria-modal="true" aria-label={`${t('calling')} ${name}`}>
      <div className="overlay-inner">
        <div className="call-avatar">
          <Avatar name={name} color={contact.color} size={128} />
        </div>
        <h2 className="call-name">{name}</h2>
        <p className="call-status">{t('calling')}</p>
        <button type="button" className="end-call" onClick={onEnd} aria-label={t('endCall')} autoFocus>
          <PhoneOff size={34} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <span className="end-label">{t('endCall')}</span>
      </div>
    </div>
  )
}
