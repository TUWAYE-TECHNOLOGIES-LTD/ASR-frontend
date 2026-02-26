# ASR App — Frontend Folder Structure

> React Native (Expo) + TypeScript  
> Hackathon MVP — modular, collaboration-friendly layout

---

## Overview

```
ASR-FRONTEND/
├── app/                        # Expo Router — screens & navigation
│   ├── (auth)/                 # Auth flow (unauthenticated users)
│   │   ├── _layout.tsx
│   │   ├── index.tsx           # Welcome / Landing screen
│   │   ├── login.tsx
│   │   └── signup.tsx
│   │
│   ├── (app)/                  # Main app (authenticated users)
│   │   ├── _layout.tsx         # Tab navigator
│   │   ├── home.tsx            # Home / Dashboard
│   │   │
│   │   ├── practice/           # All speech practice screens
│   │   │   ├── _layout.tsx
│   │   │   ├── index.tsx       # Practice hub (Sound / Word / Sentence)
│   │   │   ├── sound.tsx       # Sound Practice screen
│   │   │   ├── word.tsx        # Word Practice screen
│   │   │   ├── sentence.tsx    # Sentence Practice screen
│   │   │   ├── breathing.tsx   # Breathing Exercise screen
│   │   │   └── voice.tsx       # Voice Recording screen
│   │   │
│   │   ├── exercise/
│   │   │   ├── _layout.tsx
│   │   │   └── index.tsx       # Exercise screen
│   │   │
│   │   ├── feedback/
│   │   │   └── index.tsx       # Feedback / Results screen
│   │   │
│   │   ├── community/
│   │   │   └── index.tsx       # Community screen
│   │   │
│   │   ├── therapy/
│   │   │   ├── index.tsx       # Therapist dashboard view
│   │   │   └── guardian.tsx    # Guardian / Emergency view
│   │   │
│   │   └── profile/
│   │       └── index.tsx       # User profile & settings
│   │
│   └── _layout.tsx             # Root layout (auth gate logic)
│
├── components/                 # Reusable UI components
│   ├── ui/                     # Generic building blocks
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Avatar.tsx
│   │   ├── Badge.tsx
│   │   ├── ProgressBar.tsx
│   │   ├── CircularProgress.tsx
│   │   └── Modal.tsx
│   │
│   ├── audio/                  # Audio-specific components
│   │   ├── RecordButton.tsx    # Mic button with press states
│   │   ├── AudioWaveform.tsx   # Visual waveform display
│   │   ├── PlaybackControls.tsx
│   │   └── ScoreDisplay.tsx    # ASR accuracy score (e.g. 90%)
│   │
│   ├── practice/               # Practice-screen components
│   │   ├── PracticeCard.tsx
│   │   ├── PromptText.tsx      # Text to be spoken by user
│   │   ├── FeedbackBanner.tsx  # Good / Try Again feedback
│   │   └── ExerciseTimer.tsx
│   │
│   ├── therapy/
│   │   ├── PatientCard.tsx
│   │   ├── SessionReport.tsx
│   │   └── GuardianAlert.tsx   # Emergency / Guardian alert card
│   │
│   └── layout/
│       ├── Header.tsx
│       ├── TabBar.tsx
│       └── ScreenWrapper.tsx   # Common screen padding/safe area
│
├── hooks/                      # Custom React hooks
│   ├── useAudioRecorder.ts     # Recording start/stop/save logic
│   ├── useASR.ts               # Send audio → backend → get result
│   ├── useAuth.ts              # Auth state & helpers
│   ├── usePracticeSession.ts   # Track session progress & score
│   └── useBreathing.ts         # Breathing exercise timer logic
│
├── services/                   # API & external service calls
│   ├── api.ts                  # Base axios/fetch config (base URL, headers)
│   ├── asr.service.ts          # Upload audio, receive transcription
│   ├── auth.service.ts         # Login, signup, token refresh
│   └── session.service.ts      # Save/load session data
│
├── store/                      # Global state (Zustand or Context)
│   ├── auth.store.ts           # User auth & profile state
│   ├── session.store.ts        # Current practice session state
│   └── index.ts                # Export all stores
│
├── constants/                  # App-wide constants
│   ├── colors.ts               # Brand color palette
│   ├── typography.ts           # Font sizes, weights
│   ├── spacing.ts              # Margin/padding scale
│   └── config.ts               # API base URL, feature flags
│
├── utils/                      # Pure utility functions
│   ├── audio.utils.ts          # Format conversion, file helpers
│   ├── score.utils.ts          # Score calculation helpers
│   └── format.utils.ts         # Date, string formatting
│
├── types/                      # Shared TypeScript types
│   ├── user.types.ts
│   ├── session.types.ts
│   ├── asr.types.ts
│   └── index.ts
│
├── assets/
│   ├── fonts/
│   ├── icons/
│   └── images/
│
├── .env.example                # Environment variable template
├── app.json
├── tsconfig.json
├── package.json
└── README.md
```

---

## Key Design Decisions

### Routing
Using **Expo Router** (file-based routing). Auth and app screens are separated into route groups `(auth)` and `(app)` so the root layout can handle authentication gating cleanly.

### State Management
Use **Zustand** for global state — lightweight, no boilerplate, works great for hackathon pace. Avoid Redux for MVP.

### Audio → ASR Flow
```
useAudioRecorder  →  asr.service.ts  →  Python Backend  →  useASR hook  →  UI
```


## Git Workflow & Collaboration Guide

This project follows a **feature-branch workflow**. No one works directly on `main` or `sub-main`. Every team member works on their own branch and opens a Pull Request to merge into `main` or `sub-main`.

---

### Branch Naming Convention

Use this format so branches are easy to identify:

```
feature/<your-name>-<what-you-are-building>
```

Examples:
```
feature/alice-auth-screens
feature/bob-audio-recorder
feature/carol-practice-screens
feature/david-therapy-dashboard
```

---

### Step 1 — Clone the Repository (do this once)

```bash
git clone <repo-url>
cd ASR-FRONTEND
```

---

### Step 2 — Install Dependencies

```bash
npm install
```

---

### Step 3 — Set Up Environment Variables(optional for now)

```bash
cp .env.example .env
```

Open `.env` and fill in the backend URL and any other required values.

---

### Step 4 — Create Your Branch

Always branch off from the latest `main` or `submain`. Before creating your branch, make sure your local `main` or `submain` is up to date:

```bash
git checkout main
git pull origin main
```

Now create your own branch:

```bash
git checkout -b feature/<your-name>-<what-you-are-building>

# Example:
git checkout -b feature/alice-auth-screens
```

---

### Step 5 — Verify You Are on Your Branch

```bash
git branch
```

The branch with a `*` next to it is the one you are currently on. Make sure it shows your branch, not `main`.

---

### Step 6 — Run the App

```bash
npx expo start
```

> Scan the QR code with **Expo Go** on your phone to run the app instantly.

---

### Step 7 — Do Your Work, Then Stage & Commit

As you build your feature, commit your progress regularly. Small, frequent commits are better than one giant commit at the end.

```bash
# Check what files you have changed
git status

# Stage all changed files
git add .

# Or stage a specific file
git add components/audio/RecordButton.tsx

# Commit with a clear message describing what you did
git commit -m "feat: add RecordButton component with press states"
```

**Commit message tips:**
- `feat:` — new feature or screen
- `fix:` — bug fix
- `style:` — styling/UI changes only
- `refactor:` — code cleanup, no behavior change
- `chore:` — config, dependencies, setup

---

### Step 8 — Push Your Branch to GitHub

```bash
git push origin feature/<your-branch-name>

# Example:
git push origin feature/alice-auth-screens
```


---

### ⚠️ Rules for the Team

- **Never push directly to `main` or `submain`** — always use a branch and a Pull Request
- **Pull from `main` regularly** to reduce merge conflicts
- **Do not commit your `.env` file** — it is in `.gitignore` for a reason
- **One feature per branch** — keep branches focused and small
- **Write clear commit messages** — your teammates will thank you
