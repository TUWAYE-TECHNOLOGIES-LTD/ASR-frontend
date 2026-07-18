import { useState, useEffect, useCallback } from "react";
import { useAudioPlayer } from "expo-audio";
import { synthesizeSpeech } from "../services/tts.service";
import { AvatarState } from "../components/therapy/SpeakingAvatar";

export interface UseAvatarAudioProps {
  lang: string;
  isRecording?: boolean;
  isScoring?: boolean;
  score?: { pronunciation: number } | null;
  isPlayingRef?: boolean;
}

export function useAvatarAudio({
  lang,
  isRecording,
  isScoring,
  score,
  isPlayingRef,
}: UseAvatarAudioProps) {
  const [isPlayingExample, setIsPlayingExample] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Create an audio player for TTS streaming
  const player = useAudioPlayer(undefined);

  // Sync component state with player state
  useEffect(() => {
    setIsPlayingExample(player.playing);
  }, [player.playing]);

  const playAudio = useCallback(async (text: string | undefined) => {
    if (!text) return;
    try {
      setIsDownloading(true);
      console.log("useAvatarAudio: Synthesizing speech for", text);
      const uri = await synthesizeSpeech(text);
      console.log("useAvatarAudio: Received URI:", uri);
      player.replace({ uri });
      player.play();
      console.log("useAvatarAudio: Player play() called");
    } catch (error) {
      console.error("useAvatarAudio: Error playing audio:", error);
      setIsPlayingExample(false);
    } finally {
      setIsDownloading(false);
    }
  }, [player]);

  const stopAudio = useCallback(() => {
    try {
      player.pause();
    } catch (e) {
      // ignore
    }
  }, [player]);

  // Automatically determine the avatar state
  const avatarState: AvatarState = (() => {
    if (isRecording) return "listening";
    if (isScoring) return "processing";
    if (isPlayingExample || isPlayingRef) return "talking";
    if (score) {
      if (score.pronunciation >= 80) return "excellent";
      if (score.pronunciation >= 50) return "good";
      return "tryagain";
    }
    return "idle";
  })();

  return {
    avatarState,
    playAudio,
    stopAudio,
    isPlayingExample,
    isDownloading,
  };
}
