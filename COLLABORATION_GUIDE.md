# Collaboration Guide & Structure Review

## ✅ Folder Structure Implementation Status

The folder structure from FOLDER_STRUCTURE.md has been fully implemented with:

- ✅ All route groups: `(auth)` and `(app)`
- ✅ All screens: auth, practice, exercise, feedback, community, therapy, profile
- ✅ All component categories: ui, audio, practice, therapy, layout
- ✅ All hooks: useAuth, useASR, useAudioRecorder, usePracticeSession, useBreathing
- ✅ All services: api, auth, asr, session
- ✅ All stores: auth, session
- ✅ All constants: colors, typography, spacing, config
- ✅ All utils: audio, score, format
- ✅ All types: user, session, asr

## 📋 Recommendations for Smooth Collaboration

### 1. File Ownership & Assignment

**Suggested Team Division:**

**Person A - Authentication & User Management**
- `app/(auth)/*` - All auth screens
- `services/auth.service.ts`
- `store/auth.store.ts`
- `hooks/useAuth.ts`
- `types/user.types.ts`

**Person B - Audio & ASR Integration**
- `components/audio/*` - All audio components
- `services/asr.service.ts`
- `hooks/useAudioRecorder.ts`
- `hooks/useASR.ts`
- `utils/audio.utils.ts`
- `types/asr.types.ts`

**Person C - Practice Screens**
- `app/(app)/practice/*` - All practice screens
- `components/practice/*` - Practice components
- `hooks/usePracticeSession.ts`
- `hooks/useBreathing.ts`

**Person D - Therapy & Community Features**
- `app/(app)/therapy/*`
- `app/(app)/community/*`
- `components/therapy/*`
- `app/(app)/feedback/*`

**Person E - UI Components & Design System**
- `components/ui/*` - All UI components
- `components/layout/*` - Layout components
- `constants/*` - All design constants
- Global styling

### 2. Critical Collaboration Points

**Shared Files (Require Coordination):**
- `app/_layout.tsx` - Root navigation (coordinate auth flow)
- `app/(app)/_layout.tsx` - Tab navigation (coordinate tabs)
- `services/api.ts` - Base API config (establish early)
- `types/index.ts` - Type exports (coordinate interfaces)


### 4. Potential Conflict Zones

**High Risk (Coordinate Carefully):**
1. `app/_layout.tsx` - Authentication routing logic
2. `services/api.ts` - API configuration
3. `constants/colors.ts` - Design tokens
4. `types/index.ts` - Type exports

**Medium Risk:**
1. Navigation structures in `_layout.tsx` files
2. Store implementations (if switching to Zustand)
3. Shared component props interfaces

**Low Risk:**
1. Individual screen implementations
2. Utility functions
3. Individual component files







