# Tuwaye AI — Production Improvement Report

**Date:** August 2026  
**Scope:** Full app audit benchmarked against Stamurai, Constant Therapy, Tactus Therapy, Lingraphica, Proloquo2Go, and iTalkBetter  
**App Name:** Tuwaye AI (Expo/React Native, Supabase + Modal ASR/TTS)

---

## Completed — Kiswahili (SW) Trilingual Implementation

The following was fully implemented and all TypeScript diagnostics are clean:

| Layer | Change |
|---|---|
| `store/language.store.ts` | Added `"sw"` to `BackendLanguage` type |
| `contexts/LanguageContext.tsx` | Added `Lang = "EN" \| "LG" \| "SW"`, full Kiswahili translation strings, `langToBackend()` helper exported |
| `components/LanguageToggle.tsx` | Rebuilt as clean 3-way toggle (EN / LUG / SW) with accessibility labels |
| `app/(auth)/index.tsx` | Replaced custom 2-button picker with shared `LanguageToggle` component |
| `app/(onboarding)/language.tsx` | Full redesign — 3 vertical language cards (English, Luganda, Kiswahili) with BETA badge on SW, radio selection, accessible |
| `services/tts.service.ts` | Added `"sw"` to language type, correct lang routing |
| `services/scoring.service.ts` | Added `"sw"` mapping through `mapUiLanguageToBackend()` |
| `services/translation.service.ts` | Added `"sw"` to `TranslationLanguage` type |
| `services/realtime-transcription.service.ts` | Added `"sw"` to `RealtimeLanguage` type |
| `types/recordings.types.ts` | Added `"sw"` to `language` field on `SpeechRecording` and `SaveRecordingInput` |
| `app/(app)/communication/index.tsx` | All `lang === "EN" ? "en" : "lug"` patterns replaced with `langToBackend(lang)`, SW beta badge shown when Kiswahili active, translation disabled for SW with clear explanation |
| `app/(app)/practice/music.tsx` | Language-aware DB query and recording save |
| `app/(app)/practice/breathing.tsx` | Language-aware Supabase exercise query |
| `app/(app)/practice/mouth.tsx` | Language-aware Supabase exercise query |
| `whisper_endpoint.py` (Modal backend) | Added `"sw"` to `ASR_MODEL_REGISTRY` (`openchs/asr-whisper-largev3-finetuned`), `APP_TO_SALT_LANGUAGE`, `APP_TO_WHISPER_LANGUAGE_MAP`, `SALT_TTS_SPEAKER_IDS` (speaker 100), `SALT_TTS_SPEAKER_SW` env override, Rhubarb phonetic mode for Swahili |

**Swahili speaker ID note:** `SALT_TTS_SPEAKER_IDS["sw"] = 100` is a placeholder. Set the `SALT_TTS_SPEAKER_SW` Modal secret to the correct speaker ID once confirmed from the Sunbird SALT model card. This requires no code change — just the Modal env variable.

**Model swap path:** When the CDLI impaired-speech Swahili model becomes available, update `ASR_MODEL_REGISTRY["sw"].model_id` in `whisper_endpoint.py` and redeploy. No frontend changes needed.

---

---

## Executive Summary

Tuwaye AI has a strong technical foundation with genuinely rare capabilities — a fine-tuned Ugandan speech ASR model, real-time streaming transcription, Luganda/English bilingual support, and a therapist portal. These are differentiators that none of the benchmarked apps offer.

However, the app is not yet production-ready. The gaps fall into four areas: **critical missing therapy features** (no AAC symbol board, no adaptive difficulty, no structured therapy protocol), **UI/UX polish** (inconsistent design language, poor visual hierarchy, developer-facing text showing), **incomplete screens** (session review is hardcoded, community is a stub), and **therapy framework gaps** (no onboarding assessment, no guided daily plan, no CBT/emotional layer).

This report details every improvement, prioritised, with rationale from the benchmark analysis.

---

## Part 1 — Critical Gaps (Must Fix Before Production)

### 1.1 Symbol & Picture-Based AAC Communication Board

**Current state:** Zero. The communication screen is 100% voice/text-based.  
**Gap vs. benchmarks:** Proloquo2Go and Lingraphica are built entirely around symbol grids. Even Stamurai has visual exercise guides. For users with severe speech impairment, a voice-only AAC tool excludes a large portion of the target audience — especially non-verbal patients and those with motor speech disorders (dysarthria, apraxia).

**What to build:**

Add a new mode to the communication screen: a **Symbol Board**.

- Grid of pictographic symbols (categories: Needs, Feelings, Food, People, Places, Actions, Emergency)
- Tapping a symbol appends it to the message output area — with word/phrase label
- Output bar at the bottom: tap "Speak" to TTS the composed message
- Support saving symbol sequences as Quick Phrases
- Symbol categories should be scrollable (horizontal tabs: Needs | Feelings | Food | Places | Actions | Body | Emergency)
- High-contrast, large symbols (minimum 72×72px tap targets) for accessibility
- Allow the admin/therapist to customize which symbols are shown per patient (use Supabase `patient_settings`)

**UI placement:** Add a tab inside the communication screen bottombar — currently there is a keyboard icon (type mode) and mic icon. Add a 3rd icon: a grid/symbol icon that toggles the symbol board overlay.

**Symbol asset approach:** Use open-licensed AAC symbol sets (e.g. ARASAAC symbols) or commission a custom Ugandan-context set with culturally appropriate imagery.

---

### 1.2 Onboarding Assessment

**Current state:** Onboarding collects name and language only. No speech profile.  
**Gap vs. benchmarks:** Stamurai, Constant Therapy, and Lingraphica all start with a clinical assessment. Stamurai asks about stuttering severity, situations that trigger it, emotional impact. Constant Therapy uses an initial test to calibrate difficulty.

**What to build:**

A 4–5 screen onboarding assessment after the current name/language step:

1. **Condition selector** — What describes you? (Stuttering / Aphasia (post-stroke) / Dysarthria / Apraxia / General speech practice / Other). Use illustrated cards, not a text dropdown.
2. **Severity self-rating** — How does speech difficulty affect daily life? (1–5 scale with illustrated faces/scenarios, not just numbers)
3. **Situation triggers** — Where is it hardest? (Phone calls / Strangers / Groups / Reading aloud / Always / Varies). Multi-select chips.
4. **Goals** — What do you want to achieve? (Speak more clearly / Reduce stuttering / Build confidence / Communicate with people around me / Follow therapist plan)
5. **Daily practice commitment** — How many minutes per day? (5 / 10 / 15 / 20+) with visual time indicator

Store this in Supabase user profile. Use it to:
- Pre-select relevant exercise types on the therapy dashboard
- Show a personalized welcome message
- Feed into the adaptive daily plan (see 1.3)

---

### 1.3 Adaptive Daily Training Plan (15-Minute Sessions)

**Current state:** Therapy dashboard shows a "Start Practice" button that dumps the user into an undifferentiated exercise grid. There is no guided daily plan, no session structure.  
**Gap vs. benchmarks:** This is Stamurai's #1 differentiator — a guided 15-minute plan that adapts as you train. Constant Therapy does the same with 91+ exercise categories.

**What to build:**

Replace the generic "Start Practice" button with a **Today's Plan** card on the therapy dashboard:

```
┌─────────────────────────────────┐
│ Today's Plan  ·  ~15 min        │
│  ✓ Warm-up: Box Breathing  3min │
│  → Sound Practice /r/ /th/  5min│
│  → Sentence Practice  5min     │
│  → Let's Talk (free speak) 2min │
│                      [Start →]  │
└─────────────────────────────────┘
```

Plan generation logic:
- Start with warm-up (breathing or mouth exercise — always)
- Include the most-failed exercise type from recent sessions (weak_sounds → sound practice)
- Mix exercise difficulty: if last 3 sessions all scored >80% on a type, promote difficulty
- End with a free-speak session (communication screen) to generalize gains
- 5-day rotating plan with weekend "light mode" (breathing + music only)

Store plan state in AsyncStorage so users can pause and resume.

---

### 1.4 Session Review — Wire It Up

**Current state:** `session-review.tsx` has completely hardcoded data (Dec 25, 2023). It is a dead screen that shows fake data.  
**Impact:** Any user navigating to this screen sees a broken experience.

**Fix:** Either delete it and route the therapy dashboard's session taps to a modal, or wire it to the real sessions data. This is a critical production bug.

---

## Part 2 — Therapy Protocol & Content Improvements

### 2.1 Add a CBT / Emotional Layer

**Current state:** Pure motor/speech exercises. No emotional or psychological component.  
**Gap vs. benchmarks:** Stamurai treats the emotional side of stuttering (fear, shame, avoidance) as core therapy — not an add-on. They include CBT exercises, voluntary stuttering challenges, guided meditation, and role-play scenarios. Research confirms this is necessary for long-term improvement.

**What to build:**

Add a new exercise category: **Confidence & Mindset** (alongside the existing 7 types).

Content:
- **Anxiety scale** — daily check-in (1–5) stored to Supabase. Shown as a mini mood tracker on the therapy dashboard.
- **Fear hierarchy** — a graduated list of speaking situations (from easiest: speaking alone → hardest: public speaking). Users check off situations they've practiced.
- **Positive affirmations** — short daily affirmation cards read aloud (records audio, scores fluency/clarity). In Luganda and English.
- **Voluntary speaking challenges** — structured real-world task prompts ("Call a shop and ask about their hours", "Introduce yourself to one new person today"). User marks complete, can add notes.
- **Guided relaxation** — existing breathing exercises already present; promote them as part of this emotional module

---

### 2.2 Generalization Practice (Real-World Transfer)

**Current state:** All practice happens within the safe in-app environment.  
**Gap vs. benchmarks:** Stamurai's biggest differentiator over traditional therapy is their **group video calls** — forcing users to practice in real social situations. They explicitly say "patients are fluent in the therapy room but fail to generalize." iTalkBetter also focuses on commonly used words, not just clinical exercises.

**What to build:**

**Phase 1 (short-term):**
- **Situation role-play prompts** in the sentence practice screen: tag sentences by real-world situation (At the doctor / Ordering food / Phone call / Meeting someone new / At work). Let users filter by situation.
- **Daily speaking challenge** card on the home screen — one real-world prompt per day ("Today: Buy something at a shop. Come back and tell us how it went.")

**Phase 2 (medium-term):**
- **Community practice sessions** — the current community screen is a stub. Build moderated group voice chat sessions (5–10 users, optional video). This directly replicates Stamurai's highest-value feature.

---

### 2.3 Cueing Hierarchy in Practice Screens

**Current state:** Practice screens show the target word/sentence, record, score. No graduated support.  
**Gap vs. benchmarks:** Tactus Therapy's core methodology is **fading cues** — you start with full support (model + cue) and gradually reduce it as the patient improves. This mirrors real SLP techniques.

**What to build:**

Add a cue level system to sound/word/sentence practice:

- **Level 1 (Full cue):** Show the word + phonetic breakdown + play TTS model
- **Level 2 (Partial cue):** Show word, show first letter only as hint, play TTS once
- **Level 3 (Minimal cue):** Show word only, no phonetic help
- **Level 4 (No cue):** See word for 2 seconds, then it disappears — practice from memory

Automatically advance level when the user scores ≥80% on 3 consecutive attempts at the current level. This is the adaptive difficulty system benchmarked from Constant Therapy.

---

### 2.4 Improve Music Therapy Screen

**Current state:** A good implementation — karaoke lyrics, speed control, record mode. But no therapy guidance.  
**Gap vs. benchmarks:** The therapy benefit of music is underexplained. Users don't know *why* they're singing along or what technique it targets.

**Improvements:**
- Add a visual **technique explanation card** above each track: "This track uses rhythmic pacing — tap your finger to the beat while speaking each word."
- Show **rhythm visualization**: a pulsing bar that beats with the music tempo to guide the patient's speech rate
- After recording + saving, show a quick feedback: "Your speech matched the rhythm X% of the time" (simple energy-based comparison, not full ASR)
- Group tracks into clinical goals: **Fluency** | **Articulation** | **Voice Strength** | **Relaxation** — not just musical categories

---

## Part 3 — UI/UX Improvements

### 3.1 Unified Design System

**Current state:** The app uses a `colors.ts`, `typography.ts`, and `spacing.ts` constants file, but screens use raw hex values inline extensively (e.g., `#F5F9FF`, `#F8FAFC`, `#F0F7FF` — three different off-white backgrounds across three screens). StyleSheet objects are 200–400 lines long, duplicated across files.

**What to fix:**

Audit and enforce the design tokens:

```
Background:   #F8FAFC (single neutral background, everywhere)
Surface:      #FFFFFF (cards, panels)
Primary:      #00A8E8 (actions, CTAs)
Secondary:    #3DC896 (confirm, success)
Accent:       #9333EA (music therapy)
Danger:       #EF4444 (errors, delete, stop)
Warning:      #F59E0B (caution, rating)
Text Primary: #1E293B
Text Secondary: #64748B
Text Muted:   #94A3B8
Border:       #E2E8F0
```

Create a shared `components/ui/` component for every repeated pattern — especially `Card`, `SectionHeader`, `ActionButton`, `StatBox`, and `ExerciseTile`. Currently these are copy-pasted across screens.

---

### 3.2 Communication Screen — Layout & Hierarchy Issues

**Specific problems observed in the current code:**

1. **"Realtime mode" toggle at the top** — this is a developer/power-user feature. It should be hidden behind a settings menu or collapsed under an "Advanced" chevron. First-time users will be confused by it. Move it to Settings.

2. **State label is uppercase small text** (`LISTENING`, `TRANSCRIBING`) — difficult to read. Make it a larger, friendlier status pill with color coding (green = listening, blue = processing, neutral = idle).

3. **Microphone button area** — the `width * 0.72` outer ring area is very large, pushing all other content down. Users with smaller phones will need to scroll to see the text card and action buttons. Reduce the outer ring area to `width * 0.55`.

4. **Text card has "Translate to Luganda" toggle inside** — this is not discoverable. Move it to the header (next to language toggle) or to the bottom bar. The card should primarily display the transcribed text.

5. **Bottom bar layout** — the keyboard icon, Play Audio button, and call button are not visually balanced. The call button (green circle) doesn't communicate its purpose without a label. Add a small "SOS" or "Call" label below it.

6. **Add AAC symbol board toggle** to the bottom bar (see 1.1 above) — 3 modes: Mic (voice), Keyboard (type), Grid (symbols).

**Proposed communication screen layout:**

```
┌─── Header ─────────────────────────────┐
│  ☰  Let's Talk    [EN/LG]  [Settings]  │
├─────────────────────────────────────────┤
│  [● LISTENING] status pill              │
│                                         │
│     ╭──────────────────╮                │
│     │    MIC BUTTON    │   ~55% width   │
│     ╰──────────────────╯                │
│                                         │
│  ┌─────────────────────────────────┐    │
│  │  Transcribed / Typed text here  │    │
│  │  ✎ edit    ▶ play recording     │    │
│  └─────────────────────────────────┘    │
│  [✓ Confirm]  [↩ Re-speak]              │
├─────────────────────────────────────────┤
│  [🎹 Type]  [▶ Play Audio]  [📞 SOS]   │
│  [🗣 Mic ]  [⬛ Symbols  ]              │
└─────────────────────────────────────────┘
```

---

### 3.3 Exercise Screen — Improve Visual Hierarchy

**Current problems:**
- 2-column grid of 7 cards with lock badges — the locked state makes free users feel constrained immediately
- Cards have no difficulty indicator, no "last practiced" recency, no streak indicator
- No visual separation between motor exercises (mouth, breathing) and speech exercises (sound, word, sentence) and creative exercises (music)

**Improvements:**
- Group cards into 3 visual sections with headers: **Warm-Up** | **Speech Practice** | **Music & Creative**
- Add a small colored progress ring on each card showing recent completion (e.g. "3/5 completed this week")
- Replace lock badges with a softer "Premium" chip that doesn't feel punishing — show a brief "Unlock with premium" tooltip instead of silently blocking
- Show a "Recommended for you" tag on 1–2 cards based on weak sounds data from therapy dashboard

---

### 3.4 Therapy Dashboard — Reduce Visual Noise

**Current problems:**
- Too many cards stacked vertically with no clear visual priority
- "Start Practice" button is huge and blue but the Today's Plan (to be built) should be more prominent
- Stats row (streak, sessions, phrases) uses `fontSize: 24` numbers that are large but the label is only `fontSize: 11` — hard to read
- Weekly trend chart is tiny (height 90) making the bars almost unreadable on small screens

**Improvements:**
- Increase trend chart height to 140px
- Stats row labels: increase to `fontSize: 13`, bold
- Add a "Good morning, [name]" personalized greeting at the top
- Move the guardian FAB to a less prominent position (it's currently the same visual weight as the start practice button)
- Add micro-animations: number counters that tick up when the dashboard loads (streak, sessions)

---

### 3.5 Empty States Need Work

**Current state:** Empty states use `Ionicons` placeholder icons with grey text. The phrases drawer says "No saved phrases yet — Record your speech above to get started" but the actual instruction for saving a phrase (tap Confirm after recording) is not obvious.

**Improvements:**
- Every empty state should include a direct action button: "Start Your First Recording →"
- Use illustrated empty states (simple SVG illustrations, not just icons)
- The phrases drawer empty state should show 3 example phrases with a "Try saying these" hint

---

### 3.6 Onboarding UX

**Current state:** Walkthrough → Name → Language → app. No medical context, no purpose explanation.

**Improvements:**
- Add 1 onboarding slide that explains what Tuwaye AI does in plain language: "Practice speaking at your own pace. Your progress is private and secure."
- The language selection screen should include a short audio sample of each language option so users know what the TTS will sound like
- After onboarding assessment (see 1.2), show a "Your plan is ready" confirmation screen with a summary of what was detected and what exercises are recommended

---

## Part 4 — Technical & Production Readiness

### 4.1 Session Review Screen

As noted in 1.4 — this screen must be fixed or removed before production. It currently shows hardcoded December 2023 data.

**Fix:** Wire it to `getSessions()` and display the most recent session's data with the `ScoreDisplay` component.

---

### 4.2 Community Screen

The community screen is a `<Text>Coming soon</Text>` stub. Two options:

- **Option A (short-term):** Replace stub with a useful intermediate feature: a **Motivation Board** — show anonymized user milestones ("Someone in Uganda completed 7 days in a row today!"), tips, and a link to a WhatsApp/Telegram group.
- **Option B (medium-term):** Build moderated group voice sessions (most valuable, aligns with Stamurai's highest-differentiating feature).

---

### 4.3 `talk.tsx` — Hidden Tab Cleanup

The `talk.tsx` file is hidden from the tab bar (`href: null`). Its content and purpose are unclear. Audit and either delete it or formalize it. Dead routes in the router create confusion.

---

### 4.4 Scoring Service Stub

`asr.service.ts` has `getScore()` returning `{ score: 0 }` always. This is called nowhere currently, but leaving stubs in production code is a maintenance hazard. Either implement it or remove the method.

---

### 4.5 Error Handling Consistency

The communication screen shows raw error strings to the user:
- `"Cannot reach ASR server after 3 attempts. Please check: 1. Device has internet..."`
- `"Transcription failed (503): ..."`

These are developer messages. Replace with user-friendly messages with suggested actions:
- `"Couldn't hear that clearly. Try speaking closer to the microphone and try again."`
- `"No internet connection. Check your connection and try again."`
- `"The server is busy. Please wait a few seconds and try again."` (for 5xx errors)

---

### 4.6 Accessibility

The app currently uses hardcoded font sizes and no `accessibilityLabel` props on interactive elements.

**Minimum requirements for production:**
- Add `accessibilityLabel` to all `TouchableOpacity` buttons
- Add `accessibilityRole="button"` to tappable elements
- Ensure all icon-only buttons have visible labels or `accessibilityHint`
- Support Dynamic Type / font scaling (use `allowFontScaling` and avoid fixed heights that clip scaled text)
- Color contrast: check all grey text on white backgrounds against WCAG AA (4.5:1 ratio)

---

### 4.7 Offline Support

**Current state:** The app requires internet for ASR, TTS, and content. No offline fallback UI.

**Minimum production requirement:**
- Detect network state on launch using `@react-native-community/netinfo`
- Show a clear offline banner when no connection
- Quick phrases and saved recordings should be fully accessible offline
- Static practice content (sounds, words, sentences) should be cached locally on first load (the `usePractice` hook already has AsyncStorage cache — just ensure it's always populated)

---

## Part 5 — Feature Roadmap Summary

### Phase 1 — Launch Blockers (fix before any public release)

| # | Task | Priority |
|---|---|---|
| 1 | Fix session-review.tsx (wire real data or remove) | 🔴 Critical |
| 2 | User-friendly error messages (no raw server errors to users) | 🔴 Critical |
| 3 | Add `accessibilityLabel` to all buttons | 🔴 Critical |
| 4 | Offline detection + banner + graceful degradation | 🔴 Critical |
| 5 | Move "Realtime mode" toggle out of main communication screen | 🔴 Critical |

### Phase 2 — Core Therapy Features (first production milestone)

| # | Task | Priority |
|---|---|---|
| 6 | Symbol/picture AAC board on communication screen | 🟠 High |
| 7 | Onboarding speech assessment (condition, severity, goals) | 🟠 High |
| 8 | Adaptive daily training plan on therapy dashboard | 🟠 High |
| 9 | Cue hierarchy levels in sound/word/sentence practice | 🟠 High |
| 10 | CBT/confidence module (anxiety check-in, fear hierarchy, affirmations) | 🟠 High |

### Phase 3 — UI Polish & UX (second milestone)

| # | Task | Priority |
|---|---|---|
| 11 | Unified design token enforcement (remove inline hex values) | 🟡 Medium |
| 12 | Communication screen layout redesign (status pill, smaller mic, better hierarchy) | 🟡 Medium |
| 13 | Exercise screen grouping + progress rings on tiles | 🟡 Medium |
| 14 | Therapy dashboard personalized greeting + improved charts | 🟡 Medium |
| 15 | Illustrated empty states + better onboarding tooltips | 🟡 Medium |

### Phase 4 — Growth Features (post-launch)

| # | Task | Priority |
|---|---|---|
| 16 | Community group voice sessions | 🟢 Future |
| 17 | Real-world situation speaking challenges (daily prompts) | 🟢 Future |
| 18 | Music therapy rhythm visualization + clinical goal grouping | 🟢 Future |
| 19 | Push notification reminders (daily practice) | 🟢 Future |
| 20 | Multilingual symbol board (Luganda labels on AAC symbols) | 🟢 Future |

---

## Part 6 — Competitive Positioning After Improvements

Once Phase 1 and Phase 2 are complete, Tuwaye AI will have a unique combination no competitor currently offers:

| Feature | Tuwaye AI | Stamurai | Constant Therapy | Proloquo2Go |
|---|---|---|---|---|
| Ugandan English ASR | ✅ | ❌ | ❌ | ❌ |
| Luganda language support | ✅ | ❌ | ❌ | ❌ |
| Real-time streaming ASR | ✅ | ❌ | ❌ | ❌ |
| Symbol/AAC board | Phase 2 | ❌ | ❌ | ✅ |
| Adaptive daily plan | Phase 2 | ✅ | ✅ | ❌ |
| Therapist assignment portal | ✅ | ❌ | Partial | ❌ |
| Music therapy with karaoke | ✅ | ❌ | ❌ | ❌ |
| CBT/emotional module | Phase 2 | ✅ | Partial | ❌ |
| Community sessions | Phase 4 | ✅ | ❌ | ❌ |
| Bilingual (EN + local language) | ✅ | ❌ | ❌ | Partial |

The ASR fine-tuning for Ugandan English and Luganda is a genuine moat. No benchmarked competitor has this. The symbol board + adaptive plan in Phase 2 will round out the therapy completeness. The long-term differentiator is the combination of local language support + clinical therapy depth + community features.

---

*Report generated August 2026. Review with clinical team before finalizing the CBT module content and AAC symbol selection.*
