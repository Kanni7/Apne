# APNE

A voice companion for parents in India who live alone, and peace of mind for their children who live in another city.

- **Parent's app:** Aashna, an animated companion who speaks all 22 languages of India's Eighth Schedule and English (7 on the free plan), plus four big buttons (Medicines, Call family, Doctor visit, Games) and a Help button that is always on screen.
- **Family app:** one sentence that answers "is Amma okay?", followed by medicines, her clip and watch readings, doctor-visit summaries and alerts.

It is a website that behaves like a phone app. On a laptop it opens the **demo stage**: both phones side by side, live, with a panel that stands in for the APNE Clip (a 3D model with pressable keys: Help, Talk, Yes). On a phone it opens one app full screen.

## Run it

```bash
npm install
cp .env.example .env.local   # then paste your SARVAM_API_KEY and GROQ_API_KEY into .env.local
npm run dev        # http://localhost:5173, with the /api voice functions (the "Network" address opens it on a phone)
npm test           # unit tests: dose logic, time words, translations, voice actions, emergency words
npm run build      # production build into dist/
npm run check:keys # one real call to Sarvam and Groq, to check the keys
npm run voices     # every candidate voice for Aashna, in hi/ta/en: open scripts/out/voices/index.html
```

**Microphone on a phone during development.** Browsers only give the microphone to `https` pages and `localhost`, so
`http://192.168.x.x:5173` on a phone shows Aashna's "open the secure link" message. Either use the Vercel link (https),
or in Chrome on the phone open `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, add the Network address,
and relaunch Chrome.

URL options:

| URL | Shows |
|---|---|
| `/` on a laptop | Demo stage: both phones + APNE Clip panel |
| `/` on a phone | "Who uses this phone?" once, then that app full screen |
| `/?view=elder` | Only the parent's app (framed on a laptop) |
| `/?view=family` | Only the family app (framed on a laptop) |
| `?plan=free` or `?plan=premium` | Opens in that version; combine with the others, e.g. `/?view=elder&plan=premium` |

**Free or Premium**: the **Version** switch on the stage panel, or the family app → Settings → Plan.

**Reset demo** (stage panel, or family app → Settings) restores the sample family.

## Deploy (Vercel)

1. Push this folder to GitHub, then in Vercel choose **Add New → Project** and import it. Vercel detects Vite: build `npm run build`, output `dist`.
2. Add `SARVAM_API_KEY` and `GROQ_API_KEY` under **Settings → Environment Variables**, then redeploy. They are read only by the server functions in `/api` (`stt`, `chat`, `tts`, `spell`) and never reach the browser.

Or from this folder: `npx vercel` (preview) and `npx vercel --prod`.

## What is real and what is simulated

| Feature | Status |
|---|---|
| Parent app in 22 Indian languages and English (7 on Free, all on Premium) | Real; the 20 newest are machine-translated (see Languages) |
| Medicine schedule, "I took it", family sees it at once | Real (across phones with two-phone sync, see below) |
| Medicine reminders: at each dose time a full-screen reminder in big text, a chime, Aashna saying the medicine, dose and meal timing (again every 4 minutes, 3 times), "I took it" or "Remind me in 10 minutes"; after an hour it counts as missed and the family app says so | Real while the app is open on her phone (a web page cannot ring when closed: that needs push notifications). For demos: **Ring it now** on the stage panel |
| Health notices: low blood oxygen (below 92%) or an uneven heart rhythm (from her watch), or unsteady walking (from the clip). Her phone tells her calmly what to do ("sit down and rest…") with "I'm okay" / "Call Priya"; the family app shows an amber notice with her answer and advice, and Seen. The same notice is not raised again for 6 hours. Not an emergency alarm (Help and falls are) | Rules real; readings simulated. For demos: **Low oxygen / Uneven beat / Unsteady** on the stage panel |
| Help button: 5-second cancel, then the family is alerted and can respond | Real (same as above) |
| Fall check: Aashna asks "are you okay?", 30 s, then the family is alerted | Real flow, **simulated fall** |
| Sharing controls: the parent decides what the family sees | Real |
| Doctor Mode: "Doctor mode on" (or Start), Aashna tells the doctor it is recorded, records the visit and writes it down as it goes, "Doctor mode off" (or Stop), then notes for the family in English and for her in her language, read aloud | Real (see below). The first visit in the list is sample data |
| APNE Clip, worn at the waist: steps, falls, walking steadiness, surrounding sound, battery. Her own watch, paired with APNE (the clip has no heart sensor): heart rate, blood oxygen, resting heart rate, HRV, heart rhythm, breathing and wrist temperature in sleep, Move/Exercise/Stand, distance, last night's sleep. The family app says which device noticed what | **Simulated** (`src/wearable/simulator.ts`, `src/wearable/metrics.ts`); shown in the family app under Health, and Aashna can answer "how did I sleep?" |
| Talking to Aashna: tap, speak, she answers aloud with captions | Real (services below) |
| Free (default): Chrome's own speech recognition (live captions) + the phone's own voice; Groq Whisper listens when the browser cannot | Real, costs nothing |
| Premium: always Sarvam, for listening and for the voice; each of the 7 pictures has its own (Aashna Roopa, Shruti Ishita, Hermina Ritu, Ana Shalini, Noor Suman, Beta Shubh, Karan Ratan) | Real, paid per use |
| Hands-free: say "Hi Aashna" instead of tapping her (see below) | Real, works on the phone itself |
| Asking Aashna to act: call someone, open a screen, "I took my tablet", change language, "doctor mode on" | Real |
| Emergency words ("बचाओ", "chest pain", "நெஞ்சு வலி", …) start Help at once, without waiting for the AI | Real |
| Phone calls | **Demo screen**, no real call (sample numbers are fake) |

## Two phones (sync)

With Firebase set up, the parent's phone and the family's phones share one state, live: medicines taken, Help and
fall alerts (and who is handling them), doctor-visit notes and recordings, clip and watch readings (every 15 s), settings.
Without it, everything works on one device as before.

1. [Firebase console](https://console.firebase.google.com) → **Add project** (Analytics not needed). Free Spark plan.
2. **Build → Realtime Database → Create database**, location Singapore (`asia-southeast1`), start in **locked mode**.
   Then **Rules**: paste `database.rules.json` from this folder and **Publish**.
3. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable.**
4. **Project settings → Your apps → Web (`</>`)** → register an app → copy `apiKey`, `authDomain`, `databaseURL`,
   `projectId`, `appId` into `.env.local` as `VITE_FIREBASE_*` (see `.env.example`), and the same into Vercel's
   Environment Variables. Restart `npm run dev`.

Use: the parent's phone (or the laptop stage) creates the family and shows a **6-digit family code** in her Settings
(and on the stage panel). On the son's or daughter's phone: family app → Settings → enter the code. Codes last 7 days;
the parent's phone makes a new one when it runs out. Each phone sends only what changed (`src/sync/`).

Free-tier use: one family is well under the limits (1 GB stored, 10 GB a month downloaded); a 10-minute recording is
about 2 MB. Anyone who has a valid code can join that family, so share it only with family.

## Doctor Mode

Parent's phone → **Doctor visit** → Start, or say "Doctor mode on" to Aashna. She tells the doctor the visit is being
recorded, then:

- **Records the whole visit** as one small file (Opus, about 1.5 MB for 10 minutes), kept in the browser's IndexedDB
  (`src/doctor/audioStore.ts`) and, with two-phone sync, sent to the family's phones, which play it.
- **Writes it down while it goes on**: the audio is cut at pauses into pieces of 6 to 25 seconds
  (`src/doctor/chunker.ts`) and each piece goes to Groq Whisper (Free, no cost) or Sarvam (Premium). Silence is never
  sent. The last lines show on screen.
- **Stops** on the Stop button, on "Doctor mode off" (English, Hindi or Tamil, also when speech-to-text mangles it,
  e.g. "Dr. Modoff"), or after 45 minutes.
- **Writes the notes** with Groq (`/api/visit`): who said each line, a summary for the family, the same in her language
  (read aloud to her), medicines (new / continue / changed / stop, with the doctor's words), what to do, follow-up,
  warning signs. Medicines she already takes are linked to her reminders; new ones wait for the family to check the
  prescription and tap "add to reminders". If the notes fail, the visit and recording are kept and the family can
  write the notes again.
- Visits she keeps private (Sharing) are not shown to the family.

Tested end to end in Chrome with a recorded English visit (Free plan). Not yet tested with a real Hindi or Tamil
visit, nor on Premium (Sarvam is paid per second).

## Hands-free: "Hi Aashna"

Parent's phone → Settings → **Call me by name** → she says "Hi Aashna" three times. From then on, while the app is
open, she can say "Hi Aashna, call Priya" (or "Hi Aashna", wait for the chime, then speak) without touching the phone.
On the laptop stage it can be switched on and off in the panel.

- **On the phone, free, private.** Listening for her name happens on the phone (`src/voice/wakeword.ts`: sound
  fingerprints compared with her three samples by dynamic time warping). Nothing is sent anywhere until she calls.
  After a call, her words go to Groq Whisper (Free) or Sarvam (Premium), as a tapped turn would, and Aashna answers
  only if her name is in what was heard, so a TV that happens to sound like her call does nothing.
- **Tested** (offline, on recorded calls; numbers in the code): every call heard in a quiet room, a noisy one, spoken
  softer or louder than when taught; no false wake from look-alikes ("Hi Asha", "Hi Anna", "Hi Aarna") or four
  minutes of news reading. In Chrome: "Hi Aashna, call Priya" opens the call, said in one breath or with a pause.
- **Limits.** It knows the voice that taught it, best within about a metre of the phone; far across a room with
  echo, or over a loud TV, she may need to tap. It works only while the app is open on screen (the app keeps the
  screen on while hands-free is on; a phone left on charge by her chair is the idea). After the page is reloaded,
  one touch anywhere is needed before Aashna may make sound (a browser rule); the Home screen says so.
- Her voice samples stay on her phone (`localStorage`, key `apne:wake`), never in the family app.

## What the voice costs

| | Listens with | Speaks with | Replies | Cost per parent per day* |
|---|---|---|---|---|
| **Free** | Chrome's speech recognition (Google, free); Groq Whisper free tier if the browser has none | The phone's own voice (on Android: Google's voices, offline) | Groq free tier | ₹0 |
| **Premium** | Sarvam Saaras, ₹30/hour, billed per second | Sarvam Bulbul: Ritu ₹30 per 10,000 characters, the other six voices ₹20 | Groq free tier | about ₹2–2.5 |

\*About 15 exchanges and 5 spoken reminders a day. Premium keeps its bill down by sending only the speech (the silence
before and after her sentence is cut on the phone), keeping replies to 25 words, and saving every sentence it has
spoken on the phone, so the Help line, greetings, voice samples and reminders are paid for once.

**Use Chrome.** The Free plan speaks with the browser's own voices, and browsers differ: Chrome has Google's Hindi
voice (online); Brave and Firefox have only the voices Windows itself has installed (and Brave blocks Chrome's
speech recognition, so listening falls back to Whisper). When a browser has no voice for her language, or its voice makes no sound, Aashna shows her answer
and says why under it, instead of staying silent. Installing Windows' Hindi voice (Settings → Time & language →
Speech → Add voices) gives every browser on the laptop an offline Hindi voice (Microsoft Kalpana, female). Windows'
only Tamil voice is male, so for Tamil on a laptop use Premium.

**Medicine names in the Free voice.** A Hindi or Tamil phone voice garbles English written in Latin letters, so before
it speaks, English names are rewritten in its own letters the way they are said in English, strength included:
"Shelcal 500" is spoken as "शेलकैल फ़ाइव हंड्रेड"; times stay in Hindi. The screen still shows "Shelcal 500". The
sample medicines are built in (`src/voice/sayEnglish.ts`); any other name is spelled once by `/api/spell` (Groq free
tier) and kept on the phone. Premium is unchanged: Sarvam's voices handle mixed Hindi and English themselves.

Free-plan limits: Groq's free tier is shared by everyone using the app (Whisper: about 8 hours of audio a day; the
chat model also has daily caps), so a real launch needs a paid Groq plan or more providers. Chrome's recognition
sends audio to Google. A laptop's Chrome has a Hindi voice but no Tamil one, so for a Tamil demo on a laptop use
Premium; Android phones have Tamil (sometimes as a free download in Settings → Text-to-speech).

## Privacy in the voice loop

- Her voice is written down by Google (free plan, inside Chrome), Groq (free plan fallback) or Sarvam (Premium), and is not stored by APNE. What she said, and Aashna's answer, stay on her phone (the last few exchanges, in memory only, so Aashna can follow the conversation).
- The family's timeline shows only that she chatted with Aashna, and for how long, and only if she turns on "Chats with Aashna" in Settings. Never what was said.
- Each request to `/api` is size-limited and rate-limited per visitor, so a shared demo link cannot be used to run up the API bill.

## Languages

All 22 languages of India's Eighth Schedule, and English. Each has its screen, its companion's manners (the polite
forms of address), its way of saying times, and its own emergency phrases and "doctor mode off".

| Plan | Languages | Listening | Speaking |
|------|-----------|-----------|----------|
| Free and Premium | English, Hindi, Bengali, Marathi, Telugu, Tamil, Kannada | Free: Chrome, or Groq Whisper. Premium: Sarvam | Free: the phone's own voice. Premium: Sarvam, in the character's voice |
| Premium only | Gujarati, Urdu, Odia, Malayalam, Punjabi, Assamese, Maithili, Santali, Kashmiri, Nepali, Sindhi, Dogri, Konkani, Manipuri, Bodo, Sanskrit | Sarvam (it hears all 22) | Sarvam. Its voices speak 11 languages; Malayalam and Odia use its older (v3) voices. The rest are read by a voice that knows their letters: Hindi's for Nepali, Maithili, Dogri, Bodo and Sanskrit, Marathi's for Konkani, Bengali's for Assamese and Manipuri (written in Bengali script). Urdu, Kashmiri, Sindhi and Santali are first rewritten in Devanagari (Groq) for the Hindi voice |

- On the free plan the language picker shows its 7 languages and a line saying Premium has 16 more. When Premium
  ends, a Premium language becomes the free language most of its speakers also know (Gujarati → Hindi, Konkani →
  Marathi, Malayalam and Manipuri → English).
- Every language ships inside the app, so all of them work offline and switching is instant (about 520 KB of text,
  about 110 KB compressed). Fonts are the opposite: one Noto font per script, and a phone downloads only the
  ones whose letters are on its screen.
- Urdu, Kashmiri and Sindhi are written right to left, and the parent's screen turns around for them.
- Dates are in each language's own words (weekday and month names from Unicode CLDR, kept in its entry), because
  Chrome on Android knows no dates for Odia, Santali, Bodo and several others. Digits stay 0–9 everywhere, as in
  doses and times.
- "Hi Aashna" is heard in every script: each language's file lists the characters' names as speech-to-text writes them.
- The Help phrases are checked in her language plus English and Hindi, so a phrase of one language cannot set off an
  alarm in another written in the same letters. Letters that can be stored two ways (ड़, ড়, ଡ଼ as one character or
  with a separate dot) are matched either way.

**Status.** The 20 languages added on 2026-12-08 were translated by Claude, not by native speakers. Each translator
tested its emergency and "doctor mode off" phrases against danger sentences and look-alike ordinary ones, but a
native speaker should still check every language before real use, starting with those phrases and the Help, fall and
medicine lines. The language model's own replies are weaker in the smaller languages too.

| How sure | Languages |
|----------|-----------|
| High | Bengali, Marathi, Urdu |
| Medium to high | Telugu, Nepali, Sanskrit (grammar; how natural it sounds is less sure) |
| Medium | Kannada, Gujarati, Punjabi, Malayalam, Assamese, Maithili, Sindhi |
| Low to medium: a native speaker should read the whole file | Odia, Konkani, Dogri, Kashmiri, Santali, Manipuri, Bodo |

A phone that ran the demo before a language existed keeps its sample family's names from then: **Reset demo** (stage
panel) gives them in every language.

### Adding a language

Each language has two files:

1. `api/_lib/languages/<code>.ts`, its entry in the list `api/_lib/languages.ts` (read by the app and the server):
   locale and Sarvam code, script, plan, how Sarvam speaks it, how times are said, the companion's manners, the hints
   that keep speech-to-text in the right script, and its emergency phrases and "doctor mode off".
2. `src/i18n/lang/<code>.ts`: every word on the screen, the companion's lines as a man where the language needs them,
   the characters' names in its script, "hi" and "hello", the sample family's words, and (free languages) the English
   number and medicine words in its letters for the phone voice. What each part is: `src/i18n/pack.ts`.

Then add it to `LANGUAGES` in `api/_lib/languages.ts` and `PACKS` in `src/i18n/strings.ts`, its script's Noto font
to `src/main.tsx` and `src/styles/tokens.css`, and its dates with `node scripts/calendar.mjs <code>` (after adding its
CLDR locale to the list at the top of that script). TypeScript and the tests (`src/i18n/languages.test.ts`,
`api/_lib/voices.test.ts`) refuse a language with anything missing.

## Code map

```
api/            server functions (Vercel; also served by `npm run dev`): stt, chat, tts, spell, visit. Keys stay here.
  _lib/         Sarvam and Groq calls, Aashna's instructions, the checks on her actions, doctor's-visit notes,
                languages.ts: every language APNE speaks, in one list (shared with the app), one file each in languages/
src/
  voice/        microphone + end-of-speech detection, "Hi Aashna" (wakeword, wake), player, conversation,
                emergency words
  state/        types, sample family, store (localStorage + BroadcastChannel), dose logic, time words
  i18n/         every word the parent sees, one file per language (lang/<code>.ts)
  shared/       Aashna (canvas companion), hooks, small UI bits
  elder/        parent's app: home, screens, Help / fall / call overlays, Doctor Mode screen,
                medicine reminders (alarm.ts, DoseAlarm.tsx), health notices (HealthNotice.tsx)
  family/       child's app: Today (with Health and health notices), Visits, Alerts, Settings
  doctor/       Doctor Mode: recording, cutting at pauses, transcription queue, "doctor mode off", notes
  sync/         two-phone sync over Firebase: family codes, sending only what changed, shared recordings
  wearable/     WearableSource contract + simulator (the real band will implement the same contract),
                Apple Watch-style readings (metrics.ts), when readings need attention (health.ts)
  stage/        laptop demo stage, phone frame, APNE Clip panel
```

## Build plan

1. ✅ Skeleton: phone frame and stage, design system, both apps on sample data
2. ✅ Voice loop: mic → Sarvam speech-to-text → Groq → Sarvam Bulbul voice, with captions and actions
3. ✅ Doctor Mode: records the visit, writes it down as it goes, notes for the family and for her, recording shared
4. ✅ Family sync across devices (Firebase) and pairing with a 6-digit code
5. Safety: ✅ spoken fall check, ✅ medicine reminders that ring, ✅ health notices (oxygen, rhythm, steadiness);
   still to do: daily check-in, push notifications so reminders ring with the app closed, real phone calls
6. Hearing check, and a voice adjusted to the result
7. Games: sayings, market maths, family photos
8. Polish, accessibility pass, PPT screenshots, deploy guide
