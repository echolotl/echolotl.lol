import type { ArtAudio } from "~~/types";

let activeAudio: HTMLAudioElement | null = null;
let playRequest = 0;

const VOLUME_STORAGE_KEY = "audio-player:volume";
const SPEED_STORAGE_KEY = "audio-player:speed";

export function useAudioPlayer() {
  const currentlyPlaying = useState<ArtAudio | null>(
    "audio-player:currently-playing",
    () => null,
  );
  const paused = useState("audio-player:paused", () => true);
  const loading = useState("audio-player:loading", () => false);
  const error = useState("audio-player:error", () => "");
  const selectedVariantIndex = useState<number | null>(
    "audio-player:selected-variant",
    () => null,
  );

  const progress = useState("audio-player:progress", () => 0);
  const volume = useState("audio-player:volume", () => 1);
  const speed = useState("audio-player:speed", () => 1);
  const bufferedRanges = useState(
    "audio-player:buffered-ranges",
    () => [] as { start: number; end: number }[],
  );

  function setAudioElement(audio: HTMLAudioElement | null) {
    if (activeAudio) {
      activeAudio.removeEventListener("timeupdate", sync);
      activeAudio.removeEventListener("volumechange", syncVolume);
      activeAudio.removeEventListener("ratechange", syncSpeed);
      activeAudio.removeEventListener("ended", pause);
      activeAudio.removeEventListener("durationchange", sync);
    }
    activeAudio = audio;
    if (activeAudio) {
      const savedVolume = Number(localStorage.getItem(VOLUME_STORAGE_KEY) ?? 0);
      const savedSpeed = Number(localStorage.getItem(SPEED_STORAGE_KEY) ?? 0.5);
      if (!isNaN(savedVolume)) activeAudio.volume = savedVolume;
      if (!isNaN(savedSpeed)) activeAudio.playbackRate = savedSpeed;
      sync();
    }
    activeAudio?.addEventListener("timeupdate", sync);
    activeAudio?.addEventListener("volumechange", syncVolume);
    activeAudio?.addEventListener("ratechange", syncSpeed);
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
      bufferedRanges.value = Array.from(
        { length: activeAudio.buffered.length },
        (_, i) => ({
          start: Math.max(
            0,
            Math.min(
              100,
              (activeAudio!.buffered.start(i) / activeAudio!.duration) * 100,
            ),
          ),
          end: Math.max(
            0,
            Math.min(
              100,
              (activeAudio!.buffered.end(i) / activeAudio!.duration) * 100,
            ),
          ),
        }),
      );
    }
  }

  function syncVolume() {
    if (!activeAudio) return;
    sync();
    localStorage.setItem(VOLUME_STORAGE_KEY, String(activeAudio.volume));
  }

  function syncSpeed() {
    if (!activeAudio) return;
    sync();
    localStorage.setItem(SPEED_STORAGE_KEY, String(activeAudio.playbackRate));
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
      selectedVariantIndex.value = null;
    }
    const source =
      selectedVariantIndex.value === null
        ? artwork.audio_url
        : artwork.variants?.[selectedVariantIndex.value]?.audio_url;
    if (!source) {
      error.value = "Selected audio variant is not available.";
      return;
    }
    if (audio.getAttribute("src") !== source) {
      audio.pause();
      audio.setAttribute("src", source);
      progress.value = 0;
      bufferedRanges.value = [];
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

  function selectVariant(index: number | null) {
    const artwork = currentlyPlaying.value;
    if (!artwork || index === selectedVariantIndex.value) return;
    const source = index === null ? artwork.audio_url : artwork.variants?.[index]?.audio_url;
    if (!source) {
      error.value = "Selected audio variant is not available.";
      return;
    }

    selectedVariantIndex.value = index;
    if (!paused.value) {
      void playSong(artwork);
    } else if (activeAudio) {
      ++playRequest;
      activeAudio.setAttribute("src", source);
      activeAudio.load();
      progress.value = 0;
      bufferedRanges.value = [];
      error.value = "";
    } else {
      error.value = "Audio player is not available.";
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
    selectedVariantIndex.value = null;
    paused.value = true;
    loading.value = false;
    error.value = "";
  }

  return {
    setAudioElement,
    playSong,
    selectVariant,
    selectedVariantIndex,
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
    bufferedRanges,
  };
}
