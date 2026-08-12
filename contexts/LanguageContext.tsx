import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { languageStore, BackendLanguage } from "../store/language.store";

export type Lang = "EN" | "LG" | "SW";

/** Maps UI lang code to the backend language code used by ASR / TTS / scoring */
export function langToBackend(lang: Lang): BackendLanguage {
  if (lang === "LG") return "lug";
  if (lang === "SW") return "sw";
  return "en";
}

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

// Kiswahili translations (SW)
const translationsSW: Record<keyof typeof translations.EN, string> = {
  // Welcome
  welcome_get_started: "Anza",
  welcome_mission: "Kurahisisha mawasiliano kupitia teknolojia ya sauti.",
  welcome_sub: "Anza safari yako ya mawasiliano wazi leo.",
  welcome_trust: "IMAMINIKA NA WATAALAMU WA USEMI",
  welcome_voice: "Uchambuzi wa Sauti",
  welcome_progress: "Maendeleo ya Kila Siku",
  welcome_safe: "Salama na Faragha",
  welcome_badge: "Msaidizi Mahiri",
  // Home
  home_title: "Usemi Bila\nVizuizi",
  home_tip: "Kidokezo: Fanya mazoezi dakika 5 leo kwa matokeo makubwa!",
  home_lets_talk: "Tuongee",
  home_therapy: "Huduma za Tiba",
  home_therapy_sub: "Mazoezi ya usemi yaliyobinafsishwa",
  home_breathing: "Mazoezi ya\nKupumua",
  // Communication
  comm_header: "Tuongee",
  comm_tap_mic: "Gonga maikrofoni kusema",
  comm_listening: "Sikiliza... gonga kusimamisha",
  comm_transcribing: "Inaandika...",
  comm_review: "KAGUA UJUMBE WAKO",
  comm_type: "Andika ujumbe wako",
  comm_placeholder: "Maneno yaliyoandikwa yataonekana hapa ukague kama ni sahihi.",
  comm_type_placeholder: "Andika ujumbe wako...",
  comm_correct: "Je, ujumbe huu ni sahihi?",
  comm_rate_speech: "Kadiria uwazi wa usemi wako:",
  comm_rate_sub: "Ulisema wazi kiasi gani?",
  comm_rate_done: "Imekamilika",
  comm_confirm: "Thibitisha",
  comm_preparing: "Inatayarisha...",
  comm_preparing_audio: "Inatayarisha sauti nyuma...",
  comm_respeak: "Sema Tena",
  comm_play: "CHEZA SAUTI",
  comm_pause: "SITISHA",
  comm_tap_record: "gonga kurekodi",
  comm_tap_stop: "gonga kusimamisha",
  comm_quick_phrases: "Maneno ya Haraka",
  comm_no_phrases: "Hakuna maneno yaliyohifadhiwa bado.",
  comm_no_phrases_sub: "Rekodi ujumbe na uithibitishe kuihifadhi hapa.",
  comm_play_btn: "Cheza",
  // Therapy
  therapy_header: "Dashibodi ya Tiba",
  therapy_start: "Anza Tiba",
  therapy_journey: "Safari Yako ya Tiba",
  therapy_progress: "Maendeleo Yangu",
  therapy_assigned: "Mazoezi Yaliyopewa",
  therapy_past: "Vikao Vilivyopita",
  therapy_review: "Kagua",
  therapy_no_ratings: "Hakuna makadirio ya usemi bado. Kadiria usemi wako kwenye ukurasa wa Tuongee.",
  therapy_sessions: "vikao",
  therapy_no_sessions: "Hakuna vikao vya mazoezi bado. Kamilisha zoezi kuona maendeleo yako hapa.",
  // Exercise
  exercise_header: "Aina za Mazoezi",
  exercise_sub: "Chagua zoezi kuanza kikao chako cha tiba",
  exercise_mouth: "Mazoezi ya Mdomo",
  exercise_mouth_desc: "Imarisha misuli ya usemi",
  exercise_music: "Tiba ya Muziki",
  exercise_music_desc: "Mazoezi ya melodia na midundo",
  exercise_sound: "Mazoezi ya Sauti",
  exercise_sound_desc: "Jifunza sauti moja moja",
  exercise_word: "Mazoezi ya Maneno",
  exercise_word_desc: "Jenga ujuzi wa msamiati",
  exercise_sentence: "Mazoezi ya Sentensi",
  exercise_sentence_desc: "Fanya mazoezi ya misemo kamili",
  exercise_breathing: "Mazoezi ya Kupumua",
  exercise_breathing_desc: "Dhibiti pumzi yako",
  exercise_voice: "Kurekodi Sauti",
  exercise_voice_desc: "Rekodi na uchanganue",
  // Settings
  settings_header: "Mipangilio",
  settings_personal: "Maelezo Binafsi",
  settings_emergency: "Msaada wa Dharura",
  settings_preferences: "Mapendeleo ya Programu",
  settings_security: "Usalama",
  settings_save: "Hifadhi Mabadiliko Yote",
  settings_signout: "Toka",
  settings_large_text: "Maandishi Makubwa",
  settings_large_text_sub: "Boresha programu kwa usomaji bora",
  settings_contrast: "Hali ya Mwanga Mkubwa",
  settings_contrast_sub: "Boresha upatikanaji wa kuona",
  settings_voice: "Matokeo ya Sauti",
  settings_voice_sub: "Wezesha usanisi wa maandishi-kwa-usemi",
  settings_guardian: "Mlezi / Mtunzaji",
  settings_emergency_badge: "dharura",
  settings_primary_contact: "Mwasiliano wa kwanza wa dharura",
  // Music Therapy
  music_info_title: "Jinsi ya Kufanya Mazoezi",
  music_info_1: "1. Chagua aina (mfano: Rhythmic, Pitch).",
  music_info_2: "2. Fuata maelekezo kwenye kadi ya wimbo.",
  music_info_3: "3. Tumia kitufe cha loop kurudia wimbo hadi ujisikie vizuri.",
  music_info_close: "Funga",
  music_filter_all: "Zote",
  music_filter_rhythmic: "Midundo",
  music_filter_pitch: "Sauti",
  music_filter_singalong: "Imba Pamoja",
  music_filter_ambient: "Utulivu",
  music_speed: "Kasi",
  music_loop_on: "Rudia: NDIO",
  music_loop_off: "Rudia: HAPANA",
  music_instr_rhythmic: "Piga mkono wako na useme kila neno kwa mdundo.",
  music_instr_pitch: "Vuma kwa sauti ya chini, imba kwa sauti ya juu.",
  music_instr_singalong: "Sikiliza msemo, kisha urudie.",
  music_instr_ambient: "Pumzisha pumzi yako na useme kwa upole.",
  music_instr_default: "Sikiliza wimbo na ufuate.",
  // Practice screens (shared)
  practice_your_performance: "Utendaji Wako",
  practice_pronunciation: "Matamshi",
  practice_fluency: "Ufasaha",
  practice_clarity: "Uwazi",
  practice_tap_record: "Gonga kurekodi",
  practice_recording: "Inarekordi...",
  practice_feedback_btn: "Ona Maoni ya Kina",
  practice_complete_btn: "Kamilisha Kikao",
  practice_excellent: "Bora Sana!",
  practice_good: "Vizuri",
  practice_keep: "Endelea Kufanya Mazoezi",
  practice_hear_sound: "Sikia Sauti",
  practice_hear_word: "Sikia Neno",
  practice_hear_sentence: "Sikia Sentensi",
  practice_rate_attempt: "Kadiria jaribio hili:",
  // Mouth
  mouth_header: "Mazoezi ya Mdomo",
  mouth_instruction_title: "Imarisha Misuli ya Usemi",
  mouth_instruction_text: "Kamilisha mazoezi haya kila siku kuboresha uwazi wa usemi.",
  mouth_progress_title: "Maendeleo ya Leo",
  mouth_progress_of: "ya",
  mouth_progress_completed: "imekamilika",
  mouth_ex1_title: "Kunyoosha Midomo",
  mouth_ex1_desc: "Tabasamu pana, kisha finya midomo. Rudia mara 10.",
  mouth_ex2_title: "Kunyoosha Ulimi",
  mouth_ex2_desc: "Toa ulimi na uhamishie pande zote. Rudia mara 10.",
  mouth_ex3_title: "Mazoezi ya Taya",
  mouth_ex3_desc: "Fungua mdomo wako pana, kisha funga polepole. Rudia mara 10.",
  mouth_ex4_title: "Kuvimba Mashavu",
  mouth_ex4_desc: "Vimba mashavu yako na hewa, shikilia sekunde 5. Rudia mara 5.",
  mouth_ex5_title: "Kutetemeka kwa Midomo",
  mouth_ex5_desc: "Piga hewa kupitia midomo iliyofungwa ili itetemeke. Shikilia sekunde 10.",
  // Sound
  sound_header: "Mazoezi ya Sauti",
  sound_instruction_title: "Fanya mazoezi ya sauti hii:",
  sound_instruction_text: "Sikiliza kwa makini na urudie sauti kwa uwazi.",
  // Word
  word_header: "Mazoezi ya Maneno",
  // Sentence
  sentence_header: "Mazoezi ya Sentensi",
  sentence_instruction_title: "Fanya mazoezi ya sentensi hii:",
  sentence_instruction_text: "Soma sentensi kwa uwazi na kwa kasi ya kawaida.",
  sentence_prompt: "Mbwa mwepesi anaruka juu ya simba mvivu.",
  // Breathing
  breathing_header: "Mazoezi ya Kupumua",
  breathing_instruction_title: "Mbinu ya Kupumua kwa Sanduku",
  breathing_instruction_text: "Fuata mduara na upumue: Vuta pumzi sekunde 4, shikilia sekunde 4, toa pumzi sekunde 4.",
  breathing_inhale: "Vuta Pumzi",
  breathing_hold: "Shikilia",
  breathing_exhale: "Toa Pumzi",
  breathing_benefits_title: "Faida",
  breathing_benefit1: "Inapunguza msongo na wasiwasi",
  breathing_benefit2: "Inaboresha udhibiti wa usemi",
  breathing_benefit3: "Inaimarisha umakini na uwazi",
  // Voice
  voice_header: "Kurekodi Sauti",
  voice_instruction_title: "Rekodi Sauti Yako",
  voice_instruction_text: "Fanya mazoezi ya kusema kwa uhuru na usikilize tena kuchunguza mifumo ya usemi wako.",
  voice_recording_in_progress: "Inarekordi...",
  voice_tap_start: "Gonga kuanza kurekodi",
  voice_recordings_title: "Rekodi Zako",
  voice_no_recordings: "Hakuna rekodi bado",
  voice_no_recordings_sub: "Gonga kitufe hapo juu kuanza",
  voice_analyze_btn: "Changanua Rekodi",
  // Nav tabs
  nav_home: "Nyumbani",
  nav_talk: "Tuongee",
  nav_therapy: "Tiba",
  nav_settings: "Mipangilio",
  nav_logout: "Toka",
  // Login
  login_tagline: "Kuwezesha mawasiliano\nkupitia teknolojia ya sauti.",
  login_email_label: "Barua pepe au Nambari ya Simu",
  login_email_placeholder: "Ingiza mawasiliano yako",
  login_password_label: "Nenosiri",
  login_password_placeholder: "Ingiza nenosiri lako",
  login_forgot: "Umesahau Nenosiri?",
  login_btn: "Ingia",
  login_or: "AU",
  login_signup_btn: "Jiandikishe",
  login_footer: "SALAMA • FARAGHA • KWA WOTE",
  // Signup
  signup_header: "Unda Akaunti",
  signup_title: "Jiunge na Tuwaye AI",
  signup_sub: "Kuunda wasifu wako wa mawasiliano ni hatua ya kwanza ya uwazi.",
  signup_personal: "MAELEZO BINAFSI",
  signup_fullname: "Jina Kamili",
  signup_fullname_placeholder: "mfano: John Doe",
  signup_email: "Anwani ya Barua Pepe",
  signup_contact: "Nambari ya Mawasiliano",
  signup_guardian_section: "MAELEZO YA MLEZI",
  signup_guardian_name: "Jina la Mlezi",
  signup_guardian_name_placeholder: "Jina kamili la mlezi",
  signup_guardian_contact: "Mawasiliano ya Mlezi",
  signup_guardian_contact_placeholder: "Nambari ya simu ya mlezi",
  signup_relationship: "Uhusiano",
  signup_relationship_placeholder: "mfano: Mwenzi, Mzazi, Mtunzaji",
  signup_security: "USALAMA",
  signup_password: "Nenosiri",
  signup_password_placeholder: "Unda nenosiri imara",
  signup_btn: "Jiandikishe",
  signup_terms: "Kwa kujiandikisha, unakubali ",
  signup_terms_link1: "Masharti ya Huduma",
  signup_terms_and: " na ",
  signup_terms_link2: "Sera ya Faragha",
  signup_have_account: "Una akaunti tayari? ",
  signup_login_link: "Ingia",
};

export type TranslationKey = keyof typeof translations.EN;

type LanguageContextType = {
  lang: Lang;
  language: string; // alias used by some screens
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextType>({
  lang: "EN",
  language: "EN",
  setLang: () => {},
  t: (key) => translations.EN[key],
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("EN");

  useEffect(() => {
    AsyncStorage.getItem("app_language").then((saved) => {
      if (saved === "EN" || saved === "LG" || saved === "SW") {
        setLangState(saved);
        languageStore.getState().setLanguage(
          saved === "LG" ? "lug" : saved === "SW" ? "sw" : "en"
        );
        return;
      }
      // Fall back to languageStore
      const currentLang = languageStore.getState().language;
      if (currentLang === "lug") setLangState("LG");
      else if (currentLang === "sw") setLangState("SW");
      else setLangState("EN");
    });

    const unsubscribe = languageStore.subscribe((state) => {
      if (state.language === "lug") setLangState("LG");
      else if (state.language === "sw") setLangState("SW");
      else setLangState("EN");
    });
    return unsubscribe;
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    languageStore.getState().setLanguage(
      l === "LG" ? "lug" : l === "SW" ? "sw" : "en"
    );
    AsyncStorage.setItem("app_language", l);
  };

  const t = (key: TranslationKey): string => {
    if (lang === "LG") return translations.LG[key];
    if (lang === "SW") return translationsSW[key] ?? translations.EN[key];
    return translations.EN[key];
  };

  const contextValue = { lang, language: lang, setLang, t };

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
