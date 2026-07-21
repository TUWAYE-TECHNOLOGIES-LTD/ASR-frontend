import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { languageStore } from "../store/language.store";

export type Lang = "EN" | "LG";

const translations = {
  EN: {
    // Welcome
    welcome_get_started: "Get Started",
    welcome_mission: "Easing communication through voice technology.",
    welcome_sub: "Start your journey to clear communication today.",
    welcome_trust: "TRUSTED BY SPEECH SPECIALISTS",
    welcome_voice: "Voice Analysis",
    welcome_progress: "Daily Progress",
    welcome_safe: "Safe & Private",
    welcome_badge: "Smart Assistant",
    // Home
    home_title: "Speech Without\nBarriers",
    home_tip: "Tip: Practice just 5 minutes today for big results!",
    home_lets_talk: "Let's Talk",
    home_therapy: "Therapy Services",
    home_therapy_sub: "Personalized speech practice",
    home_breathing: "Calm Breathing\nExercise",
    // Communication
    comm_header: "Let's Talk",
    comm_tap_mic: "Tap the mic to speak",
    comm_listening: "Listening... tap to stop",
    comm_transcribing: "Transcribing...",
    comm_review: "REVIEW YOUR MESSAGE",
    comm_type: "Type your message",
    comm_placeholder:
      "The transcribed message will appear here for you to check if it's correct.",
    comm_type_placeholder: "Type your message...",
    comm_correct: "Is this message correct?",
    comm_rate_speech: "Rate your speech clarity:",
    comm_rate_sub: "How clearly did you speak?",
    comm_rate_done: "Done",
    comm_confirm: "Confirm",
    comm_preparing: "Preparing...",
    comm_preparing_audio: "Preparing audio in background...",
    comm_respeak: "Re-Speak",
    comm_play: "PLAY AUDIO",
    comm_pause: "PAUSE",
    comm_tap_record: "tap to record",
    comm_tap_stop: "tap to stop",
    comm_quick_phrases: "Quick Phrases",
    comm_no_phrases: "No saved phrases yet.",
    comm_no_phrases_sub: "Record a message and confirm it to save it here.",
    comm_play_btn: "Play",
    // Therapy
    therapy_header: "Therapy Dashboard",
    therapy_start: "Start Therapy",
    therapy_journey: "Your Therapy Journey",
    therapy_progress: "My Progress",
    therapy_assigned: "Assigned Exercises",
    therapy_past: "Past Sessions",
    therapy_review: "Review",
    therapy_no_ratings:
      "No speech ratings yet. Rate your speech on the Let's Talk page.",
    therapy_sessions: "sessions",
    therapy_no_sessions:
      "No practice sessions yet. Complete a practice exercise to see your progress here.",
    // Exercise
    exercise_header: "Exercise Categories",
    exercise_sub: "Select an exercise to begin your therapy session",
    exercise_mouth: "Mouth Exercises",
    exercise_mouth_desc: "Strengthen your speech muscles",
    exercise_music: "Music Therapy",
    exercise_music_desc: "Melodic and rhythmic exercises",
    exercise_sound: "Sound Practice",
    exercise_sound_desc: "Master individual sounds",
    exercise_word: "Word Practice",
    exercise_word_desc: "Build vocabulary skills",
    exercise_sentence: "Sentence Practice",
    exercise_sentence_desc: "Practice complete phrases",
    exercise_breathing: "Breathing Exercise",
    exercise_breathing_desc: "Control your breath",
    exercise_voice: "Voice Recording",
    exercise_voice_desc: "Record and analyze",
    // Settings
    settings_header: "Settings",
    settings_personal: "Personal Details",
    settings_emergency: "Emergency Support",
    settings_preferences: "App Preferences",
    settings_security: "Security",
    settings_save: "Save All Changes",
    settings_signout: "Sign Out",
    settings_large_text: "Large Text Size",
    settings_large_text_sub: "Optimize app for better legibility",
    settings_contrast: "High Contrast Mode",
    settings_contrast_sub: "Enhance visual accessibility",
    settings_voice: "Voice Output",
    settings_voice_sub: "Enable text-to-speech synthesis",
    settings_guardian: "Guardian / Caretaker",
    settings_emergency_badge: "emergency",
    settings_primary_contact: "Primary emergency contact",
    // Music Therapy
    music_info_title: "How to Practice",
    music_info_1: "1. Select a category (e.g. Rhythmic, Pitch).",
    music_info_2: "2. Follow the instruction on the track card.",
    music_info_3: "3. Use the loop button to repeat the track until you are comfortable.",
    music_info_close: "Close",
    music_filter_all: "All",
    music_filter_rhythmic: "Rhythmic",
    music_filter_pitch: "Pitch",
    music_filter_singalong: "Sing-Along",
    music_filter_ambient: "Ambient",
    music_speed: "Speed",
    music_loop_on: "Loop: ON",
    music_loop_off: "Loop: OFF",
    music_instr_rhythmic: "Tap your hand & speak each word to the beat.",
    music_instr_pitch: "Hum with the low tone, sing on the high tone.",
    music_instr_singalong: "Listen to the phrase, then repeat.",
    music_instr_ambient: "Relax your breathing and speak softly.",
    music_instr_default: "Listen to the track and follow along.",
    // Practice screens (shared)
    practice_your_performance: "Your Performance",
    practice_pronunciation: "Pronunciation",
    practice_fluency: "Fluency",
    practice_clarity: "Clarity",
    practice_tap_record: "Tap to record",
    practice_recording: "Recording...",
    practice_feedback_btn: "View Detailed Feedback",
    practice_complete_btn: "Complete Session",
    practice_excellent: "Excellent!",
    practice_good: "Good",
    practice_keep: "Keep practicing",
    practice_hear_sound: "Hear Sound",
    practice_hear_word: "Hear Word",
    practice_hear_sentence: "Hear Sentence",
    practice_rate_attempt: "Rate this attempt:",
    // Mouth
    mouth_header: "Mouth Exercises",
    mouth_instruction_title: "Strengthen Your Speech Muscles",
    mouth_instruction_text:
      "Complete these exercises daily to improve your speech clarity and control.",
    mouth_progress_title: "Today's Progress",
    mouth_progress_of: "of",
    mouth_progress_completed: "completed",
    mouth_ex1_title: "Lip Stretches",
    mouth_ex1_desc: "Smile wide, then pucker your lips. Repeat 10 times.",
    mouth_ex2_title: "Tongue Stretches",
    mouth_ex2_desc:
      "Stick your tongue out and move it side to side. Repeat 10 times.",
    mouth_ex3_title: "Jaw Exercises",
    mouth_ex3_desc: "Open your mouth wide, then close slowly. Repeat 10 times.",
    mouth_ex4_title: "Cheek Puffs",
    mouth_ex4_desc:
      "Puff out your cheeks with air, hold for 5 seconds. Repeat 5 times.",
    mouth_ex5_title: "Lip Trills",
    mouth_ex5_desc:
      "Blow air through closed lips to make them vibrate. Hold for 10 seconds.",
    // Sound
    sound_header: "Sound Practice",
    sound_instruction_title: "Practice this sound:",
    sound_instruction_text:
      "Listen carefully and repeat the sound as clearly as you can.",
    // Word
    word_header: "Word Practice",
    // Sentence
    sentence_header: "Sentence Practice",
    sentence_instruction_title: "Practice this sentence:",
    sentence_instruction_text:
      "Read the sentence clearly and at a natural pace.",
    sentence_prompt: "The quick brown fox jumps over the lazy dog.",
    // Breathing
    breathing_header: "Breathing Exercise",
    breathing_instruction_title: "Box Breathing Technique",
    breathing_instruction_text:
      "Follow the circle and breathe: Inhale for 4 seconds, hold for 4 seconds, exhale for 4 seconds.",
    breathing_inhale: "Breathe In",
    breathing_hold: "Hold",
    breathing_exhale: "Breathe Out",
    breathing_benefits_title: "Benefits",
    breathing_benefit1: "Reduces stress and anxiety",
    breathing_benefit2: "Improves speech control",
    breathing_benefit3: "Enhances focus and clarity",
    // Voice
    voice_header: "Voice Recording",
    voice_instruction_title: "Record Your Voice",
    voice_instruction_text:
      "Practice speaking freely and listen back to analyze your speech patterns.",
    voice_recording_in_progress: "Recording in progress...",
    voice_tap_start: "Tap to start recording",
    voice_recordings_title: "Your Recordings",
    voice_no_recordings: "No recordings yet",
    voice_no_recordings_sub: "Tap the button above to start",
    voice_analyze_btn: "Analyze Recordings",
    // Nav tabs
    nav_home: "Home",
    nav_talk: "Let's Talk",
    nav_therapy: "Therapy",
    nav_settings: "Settings",
    nav_logout: "Logout",
    // Login
    login_tagline: "Empowering communication\nthrough voice technology.",
    login_email_label: "Email or Phone Number",
    login_email_placeholder: "Enter your contact info",
    login_password_label: "Password",
    login_password_placeholder: "Enter your password",
    login_forgot: "Forgot Password?",
    login_btn: "Log In",
    login_or: "OR",
    login_signup_btn: "Sign Up",
    login_footer: "SAFE • PRIVATE • ACCESSIBLE",
    // Signup
    signup_header: "Create Account",
    signup_title: "Join Tuwaye AI",
    signup_sub:
      "Setting up your communication profile is the first step to clarity.",
    signup_personal: "PERSONAL DETAILS",
    signup_fullname: "Full Name",
    signup_fullname_placeholder: "e.g. John Doe",
    signup_email: "Email Address",
    signup_contact: "Contact Number",
    signup_guardian_section: "GUARDIAN INFORMATION",
    signup_guardian_name: "Guardian Name",
    signup_guardian_name_placeholder: "Full name of guardian",
    signup_guardian_contact: "Guardian Contact",
    signup_guardian_contact_placeholder: "Guardian's phone number",
    signup_relationship: "Relationship",
    signup_relationship_placeholder: "e.g. Spouse, Parent, Caregiver",
    signup_security: "SECURITY",
    signup_password: "Password",
    signup_password_placeholder: "Create a strong password",
    signup_btn: "Sign Up",
    signup_terms: "By signing up, you agree to our ",
    signup_terms_link1: "Terms of Service",
    signup_terms_and: " and ",
    signup_terms_link2: "Privacy Policy",
    signup_have_account: "Already have an account? ",
    signup_login_link: "Log In",
  },
  LG: {
    // Welcome
    welcome_get_started: "Tandika",
    welcome_mission:
      "Okunyanguyiza empuliziganya nga tukozesa tekinologiya w'edoboozi.",
    welcome_sub: "Tandika olugendo lwo okutuuka ku kwogera obulungi.",
    welcome_trust: "BAKIKIRIZA ABASAWO B'OKWOGERA",
    welcome_voice: "Okukebera Eddoboozi",
    welcome_progress: "Enkukulana ya Buli Lunaku",
    welcome_safe: "Saava era Kyama",
    welcome_badge: "Omuyambi Omutali Muntu",
    // Home
    home_title: "Kwogera Nga\nWabula Kibuyaga",
    home_tip: "Amakubo: Kozesa dakiika 5 leero okutuuka ku nsobi nene!",
    home_lets_talk: "Tuyogere",
    home_therapy: "Obujjanjabi",
    home_therapy_sub: "Okuyiga okwogera okukyusiddwa",
    home_breathing: "Okusaasira\nOkweteeka",
    // Communication
    comm_header: "Tuyogere",
    comm_tap_mic: "Nyiga ku mayikorofooni okwogera",
    comm_listening: "Nkuwulira... nyiga okukomya",
    comm_transcribing: "Nkandika...",
    comm_review: "KEBERA OBUBAKA BWO",
    comm_type: "Wandiika obubaka bwo",
    comm_placeholder:
      "Ebigambo ebyawandiikibwa bijja kulagirira wano okukebera nga bituufu.",
    comm_type_placeholder: "Wandiika obubaka bwo...",
    comm_correct: "Obubaka buno butuufu?",
    comm_rate_speech: "Thamya okwogera kwo:",
    comm_rate_sub: "Wogera bulungi butya?",
    comm_rate_done: "Waakiri",
    comm_confirm: "Kakasa",
    comm_preparing: "Nategeka...",
    comm_preparing_audio: "Nategeka eddoboozi mu nnyuma...",
    comm_respeak: "Yogera Nate",
    comm_play: "KUBA EDDOBOOZI",
    comm_pause: "YIMIRIZA",
    comm_tap_record: "nyiga okukola ekirekebwa",
    comm_tap_stop: "nyiga okukomya",
    comm_quick_phrases: "Ebigambo Ebyanguwa",
    comm_no_phrases: "Tewali bigambo bikuumiddwa.",
    comm_no_phrases_sub: "Kola ekirekebwa era kakasa okukisunga wano.",
    comm_play_btn: "Kuba",
    // Therapy
    therapy_header: "Pulezidenti w'Obujjanjabi",
    therapy_start: "Tandika Obujjanjabi",
    therapy_journey: "Olugendo lwo Obujjanjabi",
    therapy_progress: "Enkukulana Yange",
    therapy_assigned: "Emirimu Eyaweebwa",
    therapy_past: "Emisomo Eyayita",
    therapy_review: "Kebera",
    therapy_no_ratings:
      "Tewali thamya ya kwogera. Thamya okwogera kwo ku lupapula lwa Tuyogere.",
    therapy_sessions: "emisomo",
    therapy_no_sessions:
      "Tewali misomo ya kuyiga. Maliriza omukolo gw'okuyiga okulaba enkukulana yo wano.",
    // Exercise
    exercise_header: "Emitindo gy'Emirimu",
    exercise_sub: "Londa omukolo okuddamu omusomo gwo",
    exercise_mouth: "Emirimu gy'Akamwa",
    exercise_mouth_desc: "Malirizya amasinzi g'okwogera",
    exercise_music: "Okujjanjaba n'Ennyimba",
    exercise_music_desc: "Okwenyigira mu nnyimba",
    exercise_sound: "Okuyiga Emikutu",
    exercise_sound_desc: "Noonya emikutu egyogerwa",
    exercise_word: "Okuyiga Ebigambo",
    exercise_word_desc: "Zimba obukugu bw'olulimi",
    exercise_sentence: "Okuyiga Ennyukuta",
    exercise_sentence_desc: "Kozesa ennyukuta enzimba",
    exercise_breathing: "Omukolo gw'Okusaasira",
    exercise_breathing_desc: "Labirira okusaasira kwo",
    exercise_voice: "Okukola Ekirekebwa",
    exercise_voice_desc: "Kola era kebera",
    // Settings
    settings_header: "Enteekateeka",
    settings_personal: "Ebikwata Ku Muntu",
    settings_emergency: "Okuyamba mu Biseera by'Akabenje",
    settings_preferences: "Ebikwata Ku Pulogulamu",
    settings_security: "Ebyokwerinda",
    settings_save: "Kuuma Enkyukakyuka Zonna",
    settings_signout: "Vaamu",
    settings_large_text: "Ennukuta Ennene",
    settings_large_text_sub: "Longoosa app osobole okusoma obulungi",
    settings_contrast: "Longoosa Okutangaala",
    settings_contrast_sub: "Nyongera ku bulungi bw'okulaba",
    settings_voice: "Eddoboozi Eritondebwa",
    settings_voice_sub: "Lekawo okuwandiika okutuuka ku kwogera",
    settings_guardian: "Omukuza / Omulabirizi",
    settings_emergency_badge: "akabenje",
    settings_primary_contact: "Omuntu asooka okukubirwa amasimu",
    // Music Therapy
    music_info_title: "Engeri y'okwenyigiramu",
    music_info_1: "1. Londa omutendera (eky'okulabirako: Rhythmic, Pitch).",
    music_info_2: "2. Goberera ekiragiro ku kadi y'oluyimba.",
    music_info_3: "3. Kozesa eppesa lya loop okuddamu oluyimba okutuusa lw'owulira obulungi.",
    music_info_close: "Ggalawo",
    music_filter_all: "Zonna",
    music_filter_rhythmic: "Ez'okukuba",
    music_filter_pitch: "Eddoboozi",
    music_filter_singalong: "Kuyimba",
    music_filter_ambient: "Ez'emirembe",
    music_speed: "Emisinde",
    music_loop_on: "Okuddamu: YEE",
    music_loop_off: "Okuddamu: NEDDA",
    music_instr_rhythmic: "Kuba engalo zo era oyogere buli kigambo ku kigero.",
    music_instr_pitch: "Weeweeta n'eddoboozi wansi, yimba ku ddoboozi waggulu.",
    music_instr_singalong: "Wuliriza ebigambo, olyoke oddemu.",
    music_instr_ambient: "Wummuza okussa kwo era oyogere mpolampola.",
    music_instr_default: "Wuliriza oluyimba n'ogoberera.",
    // Practice screens (shared)
    practice_your_performance: "Enkola Yo",
    practice_pronunciation: "Okutuakula",
    practice_fluency: "Okuteeka",
    practice_clarity: "Obulungi",
    practice_tap_record: "Nyiga okukola ekirekebwa",
    practice_recording: "Nkola ekirekebwa...",
    practice_feedback_btn: "Laba Ebikubuulirwa Ebimu",
    practice_complete_btn: "Maliriza Omusomo",
    practice_excellent: "Bulungi Nnyo!",
    practice_good: "Kigenze Bulungi",
    practice_keep: "Yongera Okuyiga",
    practice_hear_sound: "Wakira Omukutu",
    practice_hear_word: "Wakira Igambo",
    practice_hear_sentence: "Wakira Ennyukuta",
    practice_rate_attempt: "Thamya okukozesa kuno:",
    // Mouth
    mouth_header: "Emirimu gy'Akamwa",
    mouth_instruction_title: "Malirizya Amasinzi g'Okwogera",
    mouth_instruction_text:
      "Kola emirimu gino buli lunaku okwongera obulungi bw'okwogera.",
    mouth_progress_title: "Enkukulana ya Leero",
    mouth_progress_of: "ku",
    mouth_progress_completed: "ebyamaliziddwa",
    mouth_ex1_title: "Okunaba Emimwa",
    mouth_ex1_desc: "Seka obukuumi, olwo nyiga emimwa. Powtawo emirundi 10.",
    mouth_ex2_title: "Okunaba Olulimi",
    mouth_ex2_desc:
      "Fuluma olulimi era lugenze ddyo ne kkono. Powtawo emirundi 10.",
    mouth_ex3_title: "Emirimu gy'Olubatu",
    mouth_ex3_desc:
      "Ggulawo akamwa ko obukuumi, olwo ggalawo mpola. Powtawo emirundi 10.",
    mouth_ex4_title: "Okuzimba Amatama",
    mouth_ex4_desc:
      "Zimba amatama go n'omukka, kuuma obanga 5. Powtawo emirundi 5.",
    mouth_ex5_title: "Okuzuukuma Emimwa",
    mouth_ex5_desc: "Fuuwa omukka nga emimwa eggyaggana. Kuuma obanga 10.",
    // Sound
    sound_header: "Okuyiga Emikutu",
    sound_instruction_title: "Yiga omukutu guno:",
    sound_instruction_text: "Wulira bulungi era powtawo omukutu nga bwegera.",
    // Word
    word_header: "Okuyiga Ebigambo",
    // Sentence
    sentence_header: "Okuyiga Ennyukuta",
    sentence_instruction_title: "Yiga ennyukuta eno:",
    sentence_instruction_text:
      "Soma ennyukuta nga bwegera era mu ngendo ya mazima.",
    sentence_prompt: "Embwa ennungi eyanguwa edduka mu kibira.",
    // Breathing
    breathing_header: "Omukolo gw'Okusaasira",
    breathing_instruction_title: "Enkola y'Okusaasira mu Sanduku",
    breathing_instruction_text:
      "Goberera ekizinga era saasira: Yingiza omukka obanga 4, kuuma obanga 4, fuluma omukka obanga 4.",
    breathing_inhale: "Yingiza Omukka",
    breathing_hold: "Kuuma",
    breathing_exhale: "Fuluma Omukka",
    breathing_benefits_title: "Ennugi",
    breathing_benefit1: "Kendeeza okutiisa n'okweraliikirira",
    breathing_benefit2: "Yongera okulabirira okwogera",
    breathing_benefit3: "Yongera okuteeka n'obulungi",
    // Voice
    voice_header: "Okukola Ekirekebwa",
    voice_instruction_title: "Kola Ekirekebwa ky'Eddoboozi Lyo",
    voice_instruction_text:
      "Yiga okwogera obwereere era wulira nate okukebera enkola yo y'okwogera.",
    voice_recording_in_progress: "Nkola ekirekebwa...",
    voice_tap_start: "Nyiga okuddamu okukola",
    voice_recordings_title: "Ebirekebwa Byo",
    voice_no_recordings: "Tewali birekebwa",
    voice_no_recordings_sub: "Nyiga ekitone waggulu okuddamu",
    voice_analyze_btn: "Kebera Ebirekebwa",
    // Nav tabs
    nav_home: "Awaka",
    nav_talk: "Tuyogere",
    nav_therapy: "Obujjanjabi",
    nav_settings: "Entegeka",
    nav_logout: "Fuluma",
    // Login
    login_tagline: "Okuyamba okwogera\nokutuukira ku bantu bonna.",
    login_email_label: "Imeyili oba Enamba ya Simu",
    login_email_placeholder: "Yingiza ebikuhuusa",
    login_password_label: "Ekigambo ky'Okulinda",
    login_password_placeholder: "Yingiza ekigambo ky'okulinda",
    login_forgot: "Owerebye Ekigambo ky'Okulinda?",
    login_btn: "Yingira",
    login_or: "OBA",
    login_signup_btn: "Wandiika Erinnya",
    login_footer: "SAAVA • KYAMA • BULI OMU",
    // Signup
    signup_header: "Tondawo Akawunti",
    signup_title: "Yingira mu Tuwaye AI",
    signup_sub:
      "Okutegeka profayiro yo y'okwogera kwe kutandika okutuuka ku bulungi.",
    signup_personal: "EBIMU KU MUNTU",
    signup_fullname: "Erinnya Lyonna",
    signup_fullname_placeholder: "Eg. Ssemakula Yozefu",
    signup_email: "Imeyili",
    signup_contact: "Enamba ya Simu",
    signup_guardian_section: "EBIKUHUUSA OMUKUUMI",
    signup_guardian_name: "Erinnya ly'Omukuumi",
    signup_guardian_name_placeholder: "Erinnya lyonna ly'omukuumi",
    signup_guardian_contact: "Simu y'Omukuumi",
    signup_guardian_contact_placeholder: "Enamba ya simu y'omukuumi",
    signup_relationship: "Enkolagana",
    signup_relationship_placeholder: "Eg. Mukyala, Mukyeyo, Omujagala",
    signup_security: "OBUKUUMI",
    signup_password: "Ekigambo ky'Okulinda",
    signup_password_placeholder: "Tondawo ekigambo ky'okulinda",
    signup_btn: "Wandiika Erinnya",
    signup_terms: "Nga owandika erinnya, okkiriza ",
    signup_terms_link1: "Amateeka g'Okukozesa",
    signup_terms_and: " ne ",
    signup_terms_link2: "Politiki y'Obukuumi",
    signup_have_account: "Olina akawunti? ",
    signup_login_link: "Yingira",
  },
} as const;

export type TranslationKey = keyof typeof translations.EN;

type LanguageContextType = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextType>({
  lang: "EN",
  setLang: () => {},
  t: (key) => translations.EN[key],
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("EN");

  useEffect(() => {
    // Load persisted language first
    AsyncStorage.getItem("app_language").then((saved) => {
      if (saved === "EN" || saved === "LG") {
        setLangState(saved);
        languageStore.getState().setLanguage(saved === "EN" ? "en" : "lug");
        return;
      }
      // Fall back to languageStore
      const currentLang = languageStore.getState().language;
      setLangState(currentLang === "lug" ? "LG" : "EN");
    });

    const unsubscribe = languageStore.subscribe(
      (state) => state.language,
      (storeLang) => {
        setLangState(storeLang === "lug" ? "LG" : "EN");
      },
    );
    return unsubscribe;
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    languageStore.getState().setLanguage(l === "EN" ? "en" : "lug");
    AsyncStorage.setItem("app_language", l);
  };

  const t = (key: TranslationKey): string => translations[lang][key];
  const contextValue = { lang, setLang, t };

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLang must be used within a LanguageProvider");
  }
  return context;
}
