import type { ArtAudio } from "~~/types";

let activeAudio: HTMLAudioElement | null = null;
let playRequest = 0;

export function useAudioPlayer() {
  const currentlyPlaying = useState<ArtAudio | null>(
    "audio-player:currently-playing",
    () => null,
  );
  const paused = useState("audio-player:paused", () => true);
  const loading = useState("audio-player:loading", () => false);
  const error = useState("audio-player:error", () => "");

  const progress = useState("audio-player:progress", () => 0);
  const volume = useState("audio-player:volume", () => 1);
  const speed = useState("audio-player:speed", () => 1);

  function setAudioElement(audio: HTMLAudioElement | null) {
    if (activeAudio) {
      activeAudio.removeEventListener("timeupdate", sync);
      activeAudio.removeEventListener("volumechange", sync);
      activeAudio.removeEventListener("ratechange", sync);
      activeAudio.removeEventListener("ended", pause);
      activeAudio.removeEventListener("durationchange", sync);
    }
    activeAudio = audio;
    activeAudio?.addEventListener("timeupdate", sync);
    activeAudio?.addEventListener("volumechange", sync);
    activeAudio?.addEventListener("ratechange", sync);
    activeAudio?.addEventListener("ended", pause);
    activeAudio?.addEventListener("durationchange", sync);
  }

  function seek(value: number) {
    const audio = activeAudio;
    if (!audio || !Number.isFinite(audio.duration)) return;

    audio.currentTime = (value / 100) * audio.duration;
  }

  function setVolume(value: number) {
    if (activeAudio) {
      activeAudio.volume = value;
    }
  }

  function setSpeed(value: number) {
    if (activeAudio) {
      activeAudio.playbackRate = value;
    }
  }

  function sync() {
    if (activeAudio) {
      progress.value =
        (activeAudio.currentTime / activeAudio.duration) * 100 || 0;
      volume.value = activeAudio.volume;
      speed.value = activeAudio.playbackRate;
    }
  }

  async function playSong(artwork: ArtAudio): Promise<void> {
    const request = ++playRequest;
    const audio = activeAudio;
    error.value = "";

    if (!audio) {
      error.value = "Audio player is not available.";
      return;
    }

    if (currentlyPlaying.value?.audio_url !== artwork.audio_url) {
      audio.pause();
      audio.src = artwork.audio_url;
    }

    currentlyPlaying.value = artwork;
    paused.value = false;
    loading.value = true;

    try {
      await audio.play();
    } catch {
      if (request !== playRequest) return;
      paused.value = true;
      error.value = "Unable to play audio.";
    } finally {
      if (request === playRequest) loading.value = false;
    }
  }

  function pause() {
    ++playRequest;
    activeAudio?.pause();
    paused.value = true;
    loading.value = false;
  }

  function stopSong() {
    ++playRequest;
    activeAudio?.pause();
    if (activeAudio) {
      activeAudio.removeAttribute("src");
      activeAudio.load();
    }
    currentlyPlaying.value = null;
    paused.value = true;
    loading.value = false;
    error.value = "";
  }

  return {
    setAudioElement,
    playSong,
    pause,
    stopSong,
    seek,
    setVolume,
    setSpeed,
    loading,
    paused,
    currentlyPlaying,
    error,
    progress,
    volume,
    speed,
  };
}
