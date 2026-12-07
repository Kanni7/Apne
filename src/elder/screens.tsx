import { Check, ChevronRight, Ear, Grid3x3, Images, Phone, Pill, ShieldCheck, ShoppingBasket, Stethoscope } from 'lucide-react'
import { LANG_NAMES, loc, type StringKey, type T } from '../i18n'
import { Aashna } from '../shared/Aashna'
import { portraits } from '../shared/portraits'
import { Avatar } from '../shared/bits'
import { actions } from '../state/store'
import { dosesForDay, type Dose } from '../state/selectors'
import { clockLabel, dayPart, shortDate, timeOfTs, type DayPart } from '../state/time'
import { AASHNA_LOOKS, LANGS, manOf, type AashnaLook, type AppState, type Contact, type Lang } from '../state/types'
import { usePhoneHasVoice, useVoicePreview } from '../voice/voices'
import { Screen, ScreenHeader, Switch } from './ui'
import { WakeSetup } from './WakeSetup'

interface ScreenProps {
  state: AppState
  t: T
  lang: Lang
  back: () => void
}

const PART_KEY: Record<DayPart, StringKey> = { morning: 'partMorning', afternoon: 'partAfternoon', evening: 'partEvening', night: 'partNight' }

/* ------------------------------------------------------------------ medicines */

function DoseCard({ dose, t, lang }: { dose: Dose; t: T; lang: Lang }) {
  const { med, slot, status } = dose
  const label =
    status === 'taken'
      ? t('takenAt', { time: clockLabel(timeOfTs(dose.takenAt!), lang) })
      : status === 'due'
        ? t('dueNow')
        : status === 'missed'
          ? t('notYet')
          : t('later')
  return (
    <article className={`dose dose-${status}`}>
      <div className="dose-main">
        <span className="dose-pill" style={{ color: med.color, background: `color-mix(in srgb, ${med.color} 14%, #fffdf9)` }}>
          <Pill size={28} strokeWidth={2.3} aria-hidden="true" />
        </span>
        <div className="dose-info">
          <h3 className="dose-name">{med.name}</h3>
          <p className="dose-detail">
            {clockLabel(slot.time, lang)} · {loc(med.dose, lang)}, {t(`food_${slot.food}` as StringKey)}
          </p>
          <p className="dose-purpose">{loc(med.purpose, lang)}</p>
        </div>
      </div>
      {status === 'taken' ? (
        <p className="dose-state taken">
          <Check size={24} strokeWidth={3} aria-hidden="true" /> {label}
        </p>
      ) : (
        <div className="dose-act">
          <span className={`dose-state ${status}`}>{label}</span>
          {status !== 'upcoming' && (
            <button type="button" className="big-btn leaf" onClick={() => actions.markDoseTaken(med.id, slot.time)}>
              <Check size={26} strokeWidth={3} aria-hidden="true" />
              {t('iTookIt')}
            </button>
          )}
        </div>
      )}
    </article>
  )
}

export function MedicinesScreen({ state, t, lang, back, now }: ScreenProps & { now: Date }) {
  const doses = dosesForDay(state, now)
  const parts: DayPart[] = ['morning', 'afternoon', 'evening', 'night']
  return (
    <Screen>
      <ScreenHeader title={t('medsTitle')} onBack={back} t={t} />
      <div className="e-body">
        {parts.map((p) => {
          const list = doses.filter((d) => dayPart(d.slot.time) === p)
          if (!list.length) return null
          return (
            <section key={p} className="dose-group">
              <h2 className="e-section">{t(PART_KEY[p])}</h2>
              {list.map((d) => (
                <DoseCard key={d.key} dose={d} t={t} lang={lang} />
              ))}
            </section>
          )
        })}
      </div>
    </Screen>
  )
}

/* ------------------------------------------------------------------ family */

export function FamilyScreen({ state, t, lang, back, onCall }: ScreenProps & { onCall: (c: Contact) => void }) {
  return (
    <Screen>
      <ScreenHeader title={t('familyTitle')} onBack={back} t={t} />
      <div className="e-body">
        {state.contacts.map((c) => (
          <article key={c.id} className="contact">
            <Avatar name={loc(c.name, lang)} color={c.color} size={64} />
            <div className="contact-info">
              <h3 className="contact-name">{loc(c.name, lang)}</h3>
              <p className="contact-rel">
                {t(`rel_${c.relation}` as StringKey)}
                {c.city ? ` · ${c.city}` : ''}
              </p>
            </div>
            <button type="button" className="call-btn" onClick={() => onCall(c)} aria-label={`${t('call')} ${loc(c.name, lang)}`}>
              <Phone size={30} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </Screen>
  )
}

/* ------------------------------------------------------------------ doctor */

export function DoctorScreen({ state, t, lang, back }: ScreenProps) {
  return (
    <Screen>
      <ScreenHeader title={t('doctorTitle')} onBack={back} t={t} />
      <div className="e-body">
        <section className="doc-hero">
          <Aashna mood="idle" size={112} label="" />
          <p className="doc-intro">{t('doctorIntro')}</p>
          <p className="doc-consent">
            <ShieldCheck size={22} strokeWidth={2.4} aria-hidden="true" />
            {t('doctorConsent')}
          </p>
          <button type="button" className="big-btn sky wide" disabled aria-describedby="doc-soon">
            <span className="rec-dot" aria-hidden="true" />
            {t('doctorStart')}
          </button>
          <p className="doc-say">
            {t('doctorSay')} · <span id="doc-soon" className="soon-chip">{t('comingSoon')}</span>
          </p>
        </section>

        <h2 className="e-section">{t('doctorPast')}</h2>
        {state.consultations.map((c) => (
          <article key={c.id} className="visit">
            <span className="visit-icon">
              <Stethoscope size={26} strokeWidth={2.3} aria-hidden="true" />
            </span>
            <div className="visit-info">
              <h3 className="visit-name">{c.doctor.name}</h3>
              <p className="visit-meta">
                {shortDate(c.at, lang)} · {t('minutes', { n: Math.round(c.durationS / 60) })}
              </p>
            </div>
            <ChevronRight size={26} aria-hidden="true" className="visit-chev" />
          </article>
        ))}
      </div>
    </Screen>
  )
}

/* ------------------------------------------------------------------ games */

export function GamesScreen({ t, back }: ScreenProps) {
  const games = [
    { icon: Grid3x3, title: t('gameProverb'), sub: t('gameProverbSub'), cls: 'g-marigold' },
    { icon: ShoppingBasket, title: t('gameMarket'), sub: t('gameMarketSub'), cls: 'g-leaf' },
    { icon: Images, title: t('gamePhotos'), sub: t('gamePhotosSub'), cls: 'g-plum' },
  ]
  return (
    <Screen>
      <ScreenHeader title={t('gamesTitle')} onBack={back} t={t} />
      <div className="e-body">
        {games.map((g) => (
          <article key={g.title} className={`game ${g.cls}`}>
            <span className="game-icon">
              <g.icon size={34} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div>
              <h3 className="game-title">{g.title}</h3>
              <p className="game-sub">{g.sub}</p>
              <span className="soon-chip">{t('comingSoon')}</span>
            </div>
          </article>
        ))}
      </div>
    </Screen>
  )
}

/* ------------------------------------------------------------------ settings */

export function SettingsScreen({ state, t, lang, back, onSwitchToFamily }: ScreenProps & { onSwitchToFamily?: () => void }) {
  const s = state.sharing
  const sw = { onText: t('shared'), offText: t('private') }
  const { playing, preview } = useVoicePreview()
  const look = state.settings.avatar
  // Each character introduces itself: the men by their own names, the women as Aashna.
  const sampleFor = (option: AashnaLook) => {
    const man = manOf(option)
    return t('voiceSample', { name: loc(state.profile.elder.addressAs, lang), self: man ? loc(man.name, lang) : t('aashna') })
  }
  const premium = state.settings.premium
  const phoneHasVoice = usePhoneHasVoice(lang)
  return (
    <Screen>
      <ScreenHeader title={t('settingsTitle')} onBack={back} t={t} />
      <div className="e-body">
        <h2 className="e-section">{t('language')}</h2>
        <div className="lang-pick" role="radiogroup" aria-label={t('language')}>
          {LANGS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={l === lang} className={`lang-opt${l === lang ? ' on' : ''}`} onClick={() => actions.setElderLang(l)} lang={l}>
              <span className="lang-native">{LANG_NAMES[l].native}</span>
              <span className="lang-hello">{LANG_NAMES[l].hello}</span>
            </button>
          ))}
        </div>

        <h2 className="e-section">{t('textSize')}</h2>
        <div className="size-pick" role="radiogroup" aria-label={t('textSize')}>
          {([1, 1.15] as const).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={state.settings.textScale === v} className={`size-opt${state.settings.textScale === v ? ' on' : ''}`} onClick={() => actions.setTextScale(v)}>
              <span style={{ fontSize: v === 1 ? 22 : 28, fontWeight: 700 }}>अ A</span>
              <span>{v === 1 ? t('sizeNormal') : t('sizeLarge')}</span>
            </button>
          ))}
        </div>

        {/* Each picture comes with its own voice: picking a face picks the voice, and she hears it straight away. */}
        <fieldset className="portrait-picker">
          <legend className="e-section">{t('avatarTitle')}</legend>
          <div className="portrait-options">
            {AASHNA_LOOKS.map((option) => (
              <label className={`portrait-option${playing === option ? ' playing' : ''}`} key={option}>
                <input type="radio" name="aashna-look" value={option} checked={look === option}
                  onChange={() => actions.setAvatar(option)} onClick={() => void preview(option, sampleFor(option), lang, premium)} />
                <Aashna mood="idle" size={64} look={option} label="" />
                <span>{loc(portraits[option].name, lang)}</span>
                <Check size={15} className="portrait-selected" aria-hidden="true" />
              </label>
            ))}
          </div>
        </fieldset>
        {!premium && !phoneHasVoice && <p className="voice-warn">{t('phoneVoiceMissing', { lang: LANG_NAMES[lang].native })}</p>}
        <p className="voice-hint">{premium ? t('voiceHear') : `${t('voiceHear')} · ${t('plusLocked')}`}</p>

        <h2 className="e-section">{t('wakeTitle')}</h2>
        <WakeSetup t={t} />

        <article className="setting-card">
          <span className="setting-icon">
            <Ear size={28} strokeWidth={2.3} aria-hidden="true" />
          </span>
          <div>
            <h3 className="setting-title">{t('hearing')}</h3>
            <p className="setting-sub">{t('hearingSub')}</p>
            <span className="soon-chip">{t('comingSoon')}</span>
          </div>
        </article>

        <h2 className="e-section">{t('sharingTitle')}</h2>
        <div className="share-list">
          <Switch on locked label={t('shareAlerts')} sub={t('shareAlertsSub')} {...sw} />
          <Switch on={s.medicines} onChange={(v) => actions.setSharing('medicines', v)} label={t('shareMedicines')} {...sw} />
          <Switch on={s.doctorVisits} onChange={(v) => actions.setSharing('doctorVisits', v)} label={t('shareDoctor')} {...sw} />
          <Switch on={s.wristband} onChange={(v) => actions.setSharing('wristband', v)} label={t('shareWristband')} {...sw} />
          <Switch on={s.chats} onChange={(v) => actions.setSharing('chats', v)} label={t('shareChats')} {...sw} />
        </div>
        <p className="paired">{t('pairedWith', { name: state.profile.familyUser.name })}</p>

        {onSwitchToFamily && (
          <button type="button" className="link-btn" onClick={onSwitchToFamily}>
            {t('switchToFamily')}
          </button>
        )}
      </div>
    </Screen>
  )
}
