import React, { useEffect, useState, useMemo, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Modal, RefreshControl, Alert, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Audio } from "expo-av";
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing, withSpring } from "react-native-reanimated";
import { supabase } from "../../../services/supabase";
import { useLang } from "../../../contexts/LanguageContext";
import { recordingsRepository } from "../../../services/recordings.repository";

type Track = {
  id: string;
  title: string;
  category: string;
  audio_url: string;
};

type Category = "all" | "rhythmic" | "pitch" | "sing-along" | "ambient";

export default function MusicTherapyScreen() {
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
  
  const [completedRecordingUri, setCompletedRecordingUri] = useState<string | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [playbackRecordingSound, setPlaybackRecordingSound] = useState<Audio.Sound | null>(null);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Reanimated values for pulse effect
  const pulseScale = useSharedValue(1);

  const categories: Category[] = ["all", "rhythmic", "pitch", "sing-along", "ambient"];

  useEffect(() => {
    fetchTracks();
    return () => {
      if (sound) sound.unloadAsync();
      if (recordingRef.current) recordingRef.current.stopAndUnloadAsync();
      if (playbackRecordingSound) playbackRecordingSound.unloadAsync();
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

  const fetchTracks = async () => {
    setLoading(true);
    const dbLang = lang === "EN" ? "en" : "lug";
    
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
    try {
      setActiveTrack(track);
      setRecordMode(shouldRecord);

      if (shouldRecord) {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
        const { recording: newRec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
        setRecording(newRec);
        recordingRef.current = newRec;
      } else {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
        });
      }
      
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: track.audio_url },
        { 
          shouldPlay: true, 
          isLooping: isLooping, 
          rate: playbackRate, 
          shouldCorrectPitch: true 
        },
        (status) => {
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
      setSound(newSound);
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

  const handlePracticeComplete = async () => {
    if (sound) {
      await sound.pauseAsync();
      setIsPlaying(false);
    }
    if (recordingRef.current) {
      try {
        await recordingRef.current.stopAndUnloadAsync();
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

  const animatedPulseStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pulseScale.value }],
      opacity: 1 - (pulseScale.value - 1) * 2, 
    };
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/exercise" as any)} style={styles.backButton}>
          <MaterialCommunityIcons name="chevron-left" size={32} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("exercise_music") || "Music Therapy"}</Text>
        <TouchableOpacity onPress={() => setShowInfoModal(true)} style={styles.infoButton}>
          <MaterialCommunityIcons name="help-circle-outline" size={28} color="#64748B" />
        </TouchableOpacity>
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
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00A8E8" />}
      >
        
        {/* Active Player Area */}
        <View style={styles.playerContainer}>
          <View style={styles.visualizerArea}>
            <Animated.View style={[styles.pulseRing, animatedPulseStyle]} />
            <View style={styles.centerDisc}>
              <MaterialCommunityIcons 
                name={activeTrack ? (activeTrack.category === 'rhythmic' ? 'metronome' : 'music-note') : 'headphones'} 
                size={48} 
                color="white" 
              />
            </View>
          </View>
          
          <Text style={styles.nowPlayingTitle}>
            {activeTrack ? activeTrack.title : "Select a track below"}
          </Text>

          {/* Recording Badge */}
          {activeTrack && recordMode && (
             <View style={styles.recordingBadge}>
                <MaterialCommunityIcons name="microphone" size={16} color="#EF4444" />
                <Text style={styles.recordingBadgeText}>Record My Voice: ON</Text>
             </View>
          )}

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
                  style={[styles.controlBtn, isLooping && styles.controlBtnActive]} 
                  onPress={() => setIsLooping(!isLooping)}
                >
                  <MaterialCommunityIcons name="repeat" size={24} color={isLooping ? "#00A8E8" : "#64748B"} />
                  <Text style={[styles.controlBtnText, isLooping && styles.controlBtnTextActive]}>
                    {isLooping ? (t("music_loop_on") || "Loop: ON") : (t("music_loop_off") || "Loop: OFF")}
                  </Text>
                </TouchableOpacity>

                {/* Main Play/Pause */}
                <TouchableOpacity style={styles.playPauseBtn} onPress={togglePlayback}>
                  <MaterialCommunityIcons name={isPlaying ? "pause" : "play"} size={40} color="white" />
                </TouchableOpacity>

                {/* Speed Toggle */}
                <TouchableOpacity style={styles.controlBtn} onPress={cycleSpeed}>
                  <MaterialCommunityIcons name="speedometer" size={24} color="#64748B" />
                  <Text style={styles.controlBtnText}>{playbackRate}x {t("music_speed") || "Speed"}</Text>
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
            placeholder={t("music_search_placeholder") || "Search songs..."}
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
                           audioUri: completedRecordingUri,
                           transcription: `Music Therapy: ${activeTrack?.title || 'Unknown Track'}`,
                           source: "practice_music",
                           language: lang === "EN" ? "en" : "lug"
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backButton: { padding: 4 },
  infoButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  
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

  scrollContent: { padding: 20, paddingBottom: 40 },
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
