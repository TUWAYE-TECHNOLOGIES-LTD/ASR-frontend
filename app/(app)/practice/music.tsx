import { useAuthStore } from '../../../store/auth.store';
import React, { useCallback, useEffect, useState, useMemo, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Modal, RefreshControl, Alert, TextInput, AppState } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { Audio } from "expo-av";
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing, withSpring } from "react-native-reanimated";
import { supabase } from "../../../services/supabase";
import { useLang, langToBackend } from "../../../contexts/LanguageContext";
import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import { recordingsRepository } from "../../../services/recordings.repository";
import { newAttemptId } from '../../../services/practice-attempts.repository';

type Track = {
  id: string;
  title: string;
  category: string;
  audio_url: string;
  lyrics?: string;
};

type Category = "all" | "rhythmic" | "pitch" | "sing-along" | "ambient";

export default function MusicTherapyScreen() {
  const recordingOwnerId = useAuthStore(s => s.user?.id);
  const router = useRouter();
  const { lang, t } = useLang();
  
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTrack, setActiveTrack] = useState<Track | null>(null);
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);

  // UX states
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<Category>("all");
  const [isLooping, setIsLooping] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [showInfoModal, setShowInfoModal] = useState(false);

  // Recording states
  const [recordMode, setRecordMode] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const recordingAttempt = useRef({ id: newAttemptId(), startedAt: 0, duration: 0 });
  
  const [completedRecordingUri, setCompletedRecordingUri] = useState<string | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [playbackRecordingSound, setPlaybackRecordingSound] = useState<Audio.Sound | null>(null);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const nativeAudio = useRef({ sound,playbackRecordingSound });
  nativeAudio.current={sound,playbackRecordingSound};
  const playbackRevision = useRef(0);
  const activeScreen = useRef(true);
  const interruptAudio = useCallback(() => {
    playbackRevision.current++;
    void nativeAudio.current.sound?.pauseAsync().catch(() => undefined);
    void nativeAudio.current.playbackRecordingSound?.pauseAsync().catch(() => undefined);
    const current=recordingRef.current; recordingRef.current=null;
    if (current) void current.stopAndUnloadAsync().catch(() => undefined);
    setRecording(null); setRecordMode(false); setIsPlaying(false); setIsPlayingRecording(false);
  },[]);
  useFocusEffect(useCallback(() => {
    activeScreen.current=true;
    return () => { activeScreen.current=false; interruptAudio(); };
  },[interruptAudio]));
  useEffect(() => {
    const listener=AppState.addEventListener('change',state => { if (state !== 'active') interruptAudio(); });
    return () => listener.remove();
  },[interruptAudio]);
  useEffect(() => () => { void sound?.unloadAsync().catch(() => undefined); },[sound]);
  useEffect(() => () => { void playbackRecordingSound?.unloadAsync().catch(() => undefined); },[playbackRecordingSound]);

  // Lyrics states
  type ParsedLyric = { time: number; text: string };
  const [parsedLyrics, setParsedLyrics] = useState<ParsedLyric[]>([]);
  const lyricsScrollRef = useRef<ScrollView>(null);
  const mainScrollRef = useRef<ScrollView>(null);
  const lineLayouts = useRef<{y: number, height: number}[]>([]);

  // Reanimated values for pulse effect
  const pulseScale = useSharedValue(1);

  const categories: Category[] = ["all", "rhythmic", "pitch", "sing-along", "ambient"];

  useEffect(() => {
    fetchTracks();
    return () => {
      const current=recordingRef.current; recordingRef.current=null;
      if (current) void current.stopAndUnloadAsync().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (isPlaying) {
      pulseScale.value = withRepeat(
        withTiming(1.2, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      pulseScale.value = withSpring(1);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (sound) {
      sound.setIsLoopingAsync(isLooping);
    }
  }, [isLooping, sound]);

  useEffect(() => {
    if (sound) {
      sound.setRateAsync(playbackRate, true, Audio.PitchCorrectionQuality.High);
    }
  }, [playbackRate, sound]);

  const animatedPulseStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pulseScale.value }],
      opacity: 1 - (pulseScale.value - 1) * 2, 
    };
  });

  // Find active line index for auto-scrolling
  const activeLineIndex = useMemo(() => {
    if (parsedLyrics.length === 0) return -1;
    for (let i = 0; i < parsedLyrics.length; i++) {
      const line = parsedLyrics[i];
      const nextTime = i < parsedLyrics.length - 1 ? parsedLyrics[i+1].time : durationMillis;
      if (positionMillis >= line.time && (positionMillis < nextTime || nextTime === 0) && line.time >= 0) {
        return i;
      }
    }
    return -1;
  }, [positionMillis, parsedLyrics, durationMillis]);

  useEffect(() => {
    if (activeLineIndex >= 0 && lyricsScrollRef.current) {
      const layout = lineLayouts.current[activeLineIndex];
      if (layout) {
        const containerHeight = 220; // Updated to match new immersive stage height
        
        // Calculate exact center using the real rendered height and Y position of the text
        const scrollY = layout.y - (containerHeight / 2) + (layout.height / 2);
        
        lyricsScrollRef.current.scrollTo({
          y: Math.max(0, scrollY), 
          animated: true
        });
      }
    }
  }, [activeLineIndex, positionMillis]);

  const fetchTracks = async () => {
    setLoading(true);
    const dbLang = lang === "SW" ? "sw" : lang === "EN" ? "en" : "lug";
    
    try {
      const { data, error } = await supabase
        .from("music_tracks")
        .select("*")
        .in("language", ["all", dbLang])
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTracks(data || []);
    } catch (err) {
      console.error("Error fetching tracks", err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTracks();
    setRefreshing(false);
  };

  const filteredTracks = useMemo(() => {
    let result = tracks;
    if (selectedCategory !== "all") {
      result = result.filter(t => t.category.toLowerCase() === selectedCategory);
    }
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      result = result.filter(t => t.title.toLowerCase().includes(q));
    }
    return result;
  }, [tracks, selectedCategory, searchQuery]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery]);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(filteredTracks.length / ITEMS_PER_PAGE);

  const paginatedTracks = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredTracks.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredTracks, currentPage]);

  const handleTrackSelect = async (track: Track) => {
    if (sound) {
      await sound.unloadAsync();
      setSound(null);
      setIsPlaying(false);
    }
    if (recordingRef.current) {
      await recordingRef.current.stopAndUnloadAsync();
      setRecording(null);
      recordingRef.current = null;
    }

    if (activeTrack?.id === track.id) {
      setActiveTrack(null);
      setRecordMode(false);
      return;
    }

    // Scroll to top to show the player
    mainScrollRef.current?.scrollTo({ y: 0, animated: true });

    Alert.alert(
      "Record Practice?",
      "Would you like to record your voice while practicing so you can review it later?",
      [
        {
          text: "No",
          style: "cancel",
          onPress: () => startPlaying(track, false)
        },
        {
          text: "Yes, Record",
          onPress: async () => {
            const perm = await Audio.requestPermissionsAsync();
            if (perm.status === 'granted') {
               startPlaying(track, true);
            } else {
               Alert.alert("Permission Denied", "Cannot record without microphone access.");
               startPlaying(track, false);
            }
          }
        }
      ]
    );
  };

  const startPlaying = async (track: Track, shouldRecord: boolean) => {
    if (!activeScreen.current || AppState.currentState !== 'active') return;
    const ticket=++playbackRevision.current;
    try {
      setActiveTrack(track);
      setRecordMode(shouldRecord);
      
      if (track.lyrics) {
        setParsedLyrics(parseLRC(track.lyrics));
      } else {
        setParsedLyrics([]);
      }

      if (shouldRecord) {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
        const { recording: newRec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
        if (!activeScreen.current || ticket !== playbackRevision.current || AppState.currentState !== 'active') { await newRec.stopAndUnloadAsync(); return; }
        setRecording(newRec);
        recordingRef.current = newRec;
        recordingAttempt.current = { id: newAttemptId(), startedAt: Date.now(), duration: 0 };
      } else {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
        });
      }
      
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: track.audio_url },
        { 
          shouldPlay: false,
          isLooping: isLooping, 
          rate: playbackRate, 
          shouldCorrectPitch: true 
        },
        (status) => {
          if (ticket !== playbackRevision.current) return;
          if (status.isLoaded) {
            setPositionMillis(status.positionMillis);
            setDurationMillis(status.durationMillis || 0);
            setIsPlaying(status.isPlaying);
            if (status.didJustFinish && !status.isLooping) {
               handlePracticeComplete();
            }
          }
        }
      );
      if (!activeScreen.current || ticket !== playbackRevision.current || AppState.currentState !== 'active') { await newSound.unloadAsync(); return; }
      setSound(newSound);
      await newSound.playAsync();
    } catch (err) {
      console.error("Error playing sound", err);
      setActiveTrack(null);
    }
  };

  const togglePlayback = async () => {
    if (!sound) return;
    if (isPlaying) {
      await sound.pauseAsync();
    } else {
      await sound.playAsync();
    }
  };

  const seekBackward = async () => {
    if (!sound) return;
    const newPosition = Math.max(0, positionMillis - 10000);
    await sound.setPositionAsync(newPosition);
  };

  const seekForward = async () => {
    if (!sound) return;
    const newPosition = Math.min(durationMillis, positionMillis + 10000);
    await sound.setPositionAsync(newPosition);
  };

  const handlePracticeComplete = async () => {
    if (sound) {
      await sound.pauseAsync();
      setIsPlaying(false);
    }
    if (recordingRef.current) {
      try {
        await recordingRef.current.stopAndUnloadAsync();
        recordingAttempt.current.duration = Math.max(0, (Date.now()-recordingAttempt.current.startedAt)/1000);
        const uri = recordingRef.current.getURI();
        setCompletedRecordingUri(uri);
        setShowCompleteModal(true);
      } catch(err) {
        console.error("Failed to stop recording", err);
      } finally {
        setRecording(null);
        recordingRef.current = null;
        setRecordMode(false);
      }
    }
  };

  const cycleSpeed = () => {
    setPlaybackRate(prev => {
      if (prev === 0.75) return 1.0;
      if (prev === 1.0) return 1.25;
      return 0.75;
    });
  };

  const formatTime = (millis: number) => {
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const parseLRC = (lrc: string) => {
    if (!lrc) return [];
    const lines = lrc.split('\n');
    const parsed: ParsedLyric[] = [];
    // Matches [00:15.50] or [00:15.500]
    const timeRegEx = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;
    
    for (const line of lines) {
      const match = timeRegEx.exec(line);
      if (match) {
        const min = parseInt(match[1]);
        const sec = parseInt(match[2]);
        const msStr = match[3];
        const ms = parseInt(msStr) * (msStr.length === 2 ? 10 : 1);
        const timeInMillis = (min * 60 * 1000) + (sec * 1000) + ms;
        const text = line.replace(timeRegEx, '').trim();
        parsed.push({ time: timeInMillis, text });
      } else if (line.trim().length > 0) {
        // Plain text fallback
        parsed.push({ time: 0, text: line.trim() });
      }
    }
    return parsed;
  };

  const getInstructionForCategory = (cat: string) => {
    const c = cat.toLowerCase();
    if (c === "rhythmic") return t("music_instr_rhythmic") || "Tap your hand & speak each word to the beat.";
    if (c === "pitch") return t("music_instr_pitch") || "Hum with the low tone, sing on the high tone.";
    if (c === "sing-along") return t("music_instr_singalong") || "Listen to the phrase, then repeat.";
    if (c === "ambient") return t("music_instr_ambient") || "Relax your breathing and speak softly.";
    return t("music_instr_default") || "Listen to the track and follow along.";
  };

  const getCategoryTranslation = (cat: string) => {
    const c = cat.toLowerCase();
    if (c === "all") return t("music_filter_all") || "All";
    if (c === "rhythmic") return t("music_filter_rhythmic") || "Rhythmic";
    if (c === "pitch") return t("music_filter_pitch") || "Pitch";
    if (c === "sing-along") return t("music_filter_singalong") || "Sing-Along";
    if (c === "ambient") return t("music_filter_ambient") || "Ambient";
    return cat;
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton} hitSlop={10}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>{t("exercise_music") || "Music Therapy"}</Text>
          <Text style={styles.headerSub}>Melodic Intonation & Pitch Pacing</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      {/* Category Filters */}
      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryChip, selectedCategory === cat && styles.categoryChipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.categoryText, selectedCategory === cat && styles.categoryTextActive]}>
                {getCategoryTranslation(cat)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView 
        ref={mainScrollRef}
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00A8E8" />}
      >
        
        {/* Active Player Area */}
        <View style={styles.playerContainer}>
          <Text style={styles.nowPlayingTitle}>
            {activeTrack ? activeTrack.title : "Select a track below"}
          </Text>

          {activeTrack && recordMode && (
             <View style={styles.recordingBadge}>
                <MaterialCommunityIcons name="microphone" size={16} color="#EF4444" />
                <Text style={styles.recordingBadgeText}>Record My Voice: ON</Text>
             </View>
          )}

          {/* Immersive Stage for Lyrics and Logo */}
          <View style={styles.immersiveStage}>
            <View style={styles.visualizerAreaAbsolute}>
              <View style={[styles.centerDisc, { width: 120, height: 120, borderRadius: 60, opacity: 0.15 }]}>
                <MaterialCommunityIcons 
                  name={activeTrack ? (activeTrack.category === 'rhythmic' ? 'metronome' : 'music-note') : 'headphones'} 
                  size={64} 
                  color="#00A8E8" 
                />
              </View>
            </View>

            {/* Karaoke Lyrics Area Overlay */}
            {parsedLyrics.length > 0 ? (
              <View style={styles.lyricsContainerImmersive}>
                <ScrollView 
                  ref={lyricsScrollRef}
                  style={styles.lyricsScroll}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingVertical: 80 }} 
                >
                  {parsedLyrics.map((line, idx) => {
                     const nextTime = idx < parsedLyrics.length - 1 ? parsedLyrics[idx+1].time : durationMillis;
                     const isPast = positionMillis >= line.time && line.time >= 0;
                     const isActive = positionMillis >= line.time && (positionMillis < nextTime || nextTime === 0) && line.time >= 0;
                     
                     return (
                       <Text 
                         key={idx} 
                         onLayout={(e) => {
                           lineLayouts.current[idx] = {
                             y: e.nativeEvent.layout.y,
                             height: e.nativeEvent.layout.height
                           };
                         }}
                         style={[
                           styles.lyricLine, 
                           isActive ? styles.lyricLineActive : null,
                           isPast && !isActive ? styles.lyricLinePast : null,
                           { textShadowColor: 'rgba(255,255,255,0.8)', textShadowOffset: {width: 0, height: 1}, textShadowRadius: 4 }
                         ]}
                       >
                         {line.text}
                       </Text>
                     )
                  })}
                </ScrollView>
              </View>
            ) : (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <MaterialCommunityIcons 
                  name={activeTrack ? (activeTrack.category === 'rhythmic' ? 'metronome' : 'music-note') : 'headphones'} 
                  size={80} 
                  color="#E2E8F0" 
                />
              </View>
            )}
          </View>

          {activeTrack && (
            <>
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${(positionMillis / (durationMillis || 1)) * 100}%` }]} />
                </View>
                <View style={styles.timeRow}>
                  <Text style={styles.timeText}>{formatTime(positionMillis)}</Text>
                  <Text style={styles.timeText}>{formatTime(durationMillis)}</Text>
                </View>
              </View>

              <View style={styles.controlsRow}>
                {/* Loop Toggle */}
                <TouchableOpacity 
                  style={[styles.controlBtn, isLooping && styles.controlBtnActive, { minWidth: 50, padding: 8 }]} 
                  onPress={() => setIsLooping(!isLooping)}
                >
                  <MaterialCommunityIcons name="repeat" size={26} color={isLooping ? "#00A8E8" : "#64748B"} />
                </TouchableOpacity>

                {/* Rewind */}
                <TouchableOpacity style={styles.controlBtn} onPress={seekBackward}>
                  <MaterialCommunityIcons name="rewind-10" size={32} color="#475569" />
                </TouchableOpacity>

                {/* Main Play/Pause */}
                <TouchableOpacity style={styles.playPauseBtn} onPress={togglePlayback}>
                  <MaterialCommunityIcons name={isPlaying ? "pause" : "play"} size={44} color="white" />
                </TouchableOpacity>

                {/* Forward */}
                <TouchableOpacity style={styles.controlBtn} onPress={seekForward}>
                  <MaterialCommunityIcons name="fast-forward-10" size={32} color="#475569" />
                </TouchableOpacity>

                {/* Speed Toggle */}
                <TouchableOpacity style={[styles.controlBtn, { minWidth: 50, padding: 8 }]} onPress={cycleSpeed}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#64748B' }}>{playbackRate}x</Text>
                </TouchableOpacity>
              </View>

              {recordMode && (
                <TouchableOpacity style={styles.finishBtn} onPress={handlePracticeComplete}>
                  <Text style={styles.finishBtnText}>Finish Practice</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Available Tracks</Text>
        </View>

        <View style={styles.searchContainer}>
          <MaterialCommunityIcons name="magnify" size={20} color="#64748B" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search songs or artists..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#94A3B8"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")} style={styles.clearSearchBtn}>
              <MaterialCommunityIcons name="close-circle" size={20} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <Text style={styles.loadingText}>Loading tracks...</Text>
        ) : filteredTracks.length === 0 ? (
          <Text style={styles.loadingText}>No tracks found in this category.</Text>
        ) : (
          <View style={styles.trackList}>
            {paginatedTracks.map((track) => (
              <TouchableOpacity
                key={track.id}
                style={[styles.trackCard, activeTrack?.id === track.id && styles.trackCardActive]}
                onPress={() => handleTrackSelect(track)}
              >
                <View style={[styles.trackIconBox, activeTrack?.id === track.id && styles.trackIconBoxActive]}>
                  <MaterialCommunityIcons 
                    name={activeTrack?.id === track.id && isPlaying ? "pause" : "play"} 
                    size={32} 
                    color={activeTrack?.id === track.id ? "#00A8E8" : "#64748B"} 
                  />
                </View>
                <View style={styles.trackInfo}>
                  <Text style={styles.trackTitle}>{track.title}</Text>
                  <Text style={styles.trackInstruction}>{getInstructionForCategory(track.category)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <View style={styles.paginationContainer}>
            <TouchableOpacity 
              style={[styles.pageBtn, currentPage === 1 && styles.pageBtnDisabled]}
              disabled={currentPage === 1}
              onPress={() => setCurrentPage(p => Math.max(1, p - 1))}
            >
              <MaterialCommunityIcons name="chevron-left" size={24} color={currentPage === 1 ? "#94A3B8" : "#00A8E8"} />
              <Text style={[styles.pageBtnText, currentPage === 1 && { color: "#94A3B8" }]}>Prev</Text>
            </TouchableOpacity>
            
            <Text style={styles.pageText}>Page {currentPage} of {totalPages}</Text>
            
            <TouchableOpacity 
              style={[styles.pageBtn, currentPage === totalPages && styles.pageBtnDisabled]}
              disabled={currentPage === totalPages}
              onPress={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            >
              <Text style={[styles.pageBtnText, currentPage === totalPages && { color: "#94A3B8" }]}>Next</Text>
              <MaterialCommunityIcons name="chevron-right" size={24} color={currentPage === totalPages ? "#94A3B8" : "#00A8E8"} />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Info Modal */}
      <Modal visible={showInfoModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t("music_info_title") || "How to Practice"}</Text>
            <View style={styles.infoStep}>
              <MaterialCommunityIcons name="filter-variant" size={24} color="#00A8E8" />
              <Text style={styles.infoText}>{t("music_info_1") || "1. Select a category (e.g. Rhythmic, Pitch)."}</Text>
            </View>
            <View style={styles.infoStep}>
              <MaterialCommunityIcons name="gesture-tap" size={24} color="#00A8E8" />
              <Text style={styles.infoText}>{t("music_info_2") || "2. Follow the instruction on the track card."}</Text>
            </View>
            <View style={styles.infoStep}>
              <MaterialCommunityIcons name="repeat" size={24} color="#00A8E8" />
              <Text style={styles.infoText}>{t("music_info_3") || "3. Use the loop button to repeat the track until you are comfortable."}</Text>
            </View>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowInfoModal(false)}>
              <Text style={styles.modalCloseText}>{t("music_info_close") || "Close"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Practice Complete Modal */}
      <Modal visible={showCompleteModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.completeIconBox}>
              <MaterialCommunityIcons name="check-circle" size={48} color="#10B981" />
            </View>
            <Text style={styles.modalTitle}>Practice Complete!</Text>
            <Text style={styles.modalSubtitle}>You recorded your practice session. What would you like to do with it?</Text>
            
            <TouchableOpacity 
              style={styles.playbackBtn}
              onPress={async () => {
                 if (isPlayingRecording && playbackRecordingSound) {
                    await playbackRecordingSound.pauseAsync();
                    setIsPlayingRecording(false);
                 } else if (completedRecordingUri) {
                    const { sound: recSound } = await Audio.Sound.createAsync(
                       { uri: completedRecordingUri },
                       { shouldPlay: true },
                       (status) => {
                          if (status.isLoaded) {
                             setIsPlayingRecording(status.isPlaying);
                             if (status.didJustFinish) setIsPlayingRecording(false);
                          }
                       }
                    );
                    setPlaybackRecordingSound(recSound);
                 }
              }}
            >
              <MaterialCommunityIcons name={isPlayingRecording ? "pause" : "play"} size={24} color="#00A8E8" />
              <Text style={styles.playbackBtnText}>{isPlayingRecording ? "Pause Playback" : "Play Back My Effort"}</Text>
            </TouchableOpacity>
            
            <View style={styles.actionButtonsRow}>
               <TouchableOpacity 
                 style={[styles.saveBtn, isSaving && { opacity: 0.7 }]}
                 disabled={isSaving}
                 onPress={async () => {
                    setIsSaving(true);
                    try {
                       if (completedRecordingUri) {
                         await recordingsRepository.save({
                           id: recordingAttempt.current.id,
                           ownerId: recordingOwnerId ?? "",
                           audioUri: completedRecordingUri,
                           transcription: `Music Therapy: ${activeTrack?.title || 'Unknown Track'}`,
                           source: "practice_music",
                           durationSeconds: recordingAttempt.current.duration,
                           language: langToBackend(lang)
                         });
                       }
                       setShowCompleteModal(false);
                       Alert.alert("Success", "Recording saved to your progress!");
                       if (playbackRecordingSound) playbackRecordingSound.unloadAsync();
                    } catch(err) {
                       Alert.alert("Error", "Failed to save recording.");
                    } finally {
                       setIsSaving(false);
                    }
                 }}
               >
                 <MaterialCommunityIcons name="content-save" size={24} color="white" />
                 <Text style={styles.saveBtnText}>{isSaving ? "Saving..." : "Save to Progress"}</Text>
               </TouchableOpacity>
               
               <TouchableOpacity 
                 style={styles.retryBtn}
                 disabled={isSaving}
                 onPress={() => {
                    setShowCompleteModal(false);
                    setCompletedRecordingUri(null);
                    if (playbackRecordingSound) playbackRecordingSound.unloadAsync();
                 }}
               >
                 <MaterialCommunityIcons name="refresh" size={24} color="#64748B" />
                 <Text style={styles.retryBtnText}>Discard</Text>
               </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backButton: { padding: 4 },
  infoButton: { padding: 4 },
  headerTitleWrap: { alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  headerSub: { fontSize: 11, fontWeight: "600", color: "#64748B" },
  
  categoryContainer: {
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingVertical: 12,
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
  },
  categoryChipActive: {
    backgroundColor: "#00A8E8",
  },
  categoryText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
  },
  categoryTextActive: {
    color: "white",
  },

  scrollContent: { padding: 20, paddingBottom: 40, width: '100%', maxWidth: 900, alignSelf: 'center' },
  playerContainer: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12 },
      android: { elevation: 3 },
    }),
  },
  visualizerArea: {
    height: 160,
    width: 160,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  visualizerAreaAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  immersiveStage: {
    width: "100%",
    height: 220,
    position: 'relative',
    marginVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  lyricsContainerImmersive: {
    width: "100%",
    height: "100%",
    zIndex: 10,
  },
  centerDisc: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#00A8E8",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    ...Platform.select({
      ios: { shadowColor: "#00A8E8", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 12 },
      android: { elevation: 6 },
    }),
  },
  pulseRing: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(0, 168, 232, 0.2)",
    zIndex: 1,
  },
  nowPlayingTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 8,
    textAlign: "center",
  },
  recordingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 16,
    gap: 4
  },
  recordingBadgeText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600'
  },
  progressContainer: {
    width: "100%",
    marginBottom: 20,
  },
  progressBar: {
    height: 6,
    backgroundColor: "#F1F5F9",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#9333EA",
    borderRadius: 3,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timeText: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    paddingHorizontal: 10,
    marginBottom: 16
  },
  controlBtn: {
    alignItems: "center",
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
  },
  controlBtnActive: {
    backgroundColor: "#E6F7FE",
  },
  controlBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
    marginTop: 4,
  },
  controlBtnTextActive: {
    color: "#00A8E8",
  },
  playPauseBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#1E293B",
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: { shadowColor: "#1E293B", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
      android: { elevation: 4 },
    }),
  },
  finishBtn: {
    width: '100%',
    paddingVertical: 14,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    alignItems: 'center'
  },
  finishBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700'
  },

  lyricsContainer: {
    width: "100%",
    height: 150,
    marginTop: 10,
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden"
  },
  lyricsScroll: {
    paddingHorizontal: 16,
  },
  lyricLine: {
    fontSize: 18,
    fontWeight: "600",
    color: "#64748B",
    textAlign: "center",
    marginVertical: 6,
  },
  lyricLineActive: {
    color: "#00A8E8",
    fontSize: 22,
    fontWeight: "800",
  },
  lyricLinePast: {
    color: "#94A3B8",
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    marginBottom: 16,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: "#1E293B",
  },
  clearSearchBtn: {
    padding: 4,
  },
  loadingText: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    marginTop: 20,
  },
  trackList: {
    gap: 16,
  },
  trackCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    minHeight: 80,
  },
  trackCardActive: {
    borderColor: "#7CD5F4",
    backgroundColor: "#F0FAFF",
  },
  trackIconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  trackIconBoxActive: {
    backgroundColor: "#E6F7FE",
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 4,
  },
  trackInstruction: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
  },
  paginationContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 24,
    backgroundColor: "white",
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  pageBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#F0FAFF",
  },
  pageBtnDisabled: {
    backgroundColor: "#F8FAFC",
  },
  pageBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#00A8E8",
  },
  pageText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  completeIconBox: {
    alignItems: 'center',
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 8,
    textAlign: "center",
  },
  modalSubtitle: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22
  },
  infoStep: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 15,
    color: "#475569",
    lineHeight: 22,
  },
  modalCloseBtn: {
    backgroundColor: "#00A8E8",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
  },
  modalCloseText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  
  playbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3E8FF',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8
  },
  playbackBtnText: {
    color: "#00A8E8",
    fontSize: 16,
    fontWeight: '600'
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12
  },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#9333EA',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8
  },
  saveBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600'
  },
  retryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8
  },
  retryBtnText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '600'
  }
});
