// Small wrapper over web audio
export function createSoundPlayer() {
  let audioCtx: AudioContext | null = null;

  function getAudioContext() {
    if (typeof AudioContext === "undefined") return null;
    audioCtx ??= new AudioContext();
    return audioCtx;
  }

  async function load(url: string): Promise<AudioBuffer | null> {
    const ctx = getAudioContext();
    if (!ctx) return null;
    try {
      const res = await fetch(url);
      return await ctx.decodeAudioData(await res.arrayBuffer());
    } catch {
      return null;
    }
  }

  function play(buffer: AudioBuffer | null | undefined, playbackRate = 1) {
    const ctx = getAudioContext();
    if (!ctx || !buffer) return;
    if (ctx.state === "suspended") ctx.resume();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate;
    source.connect(ctx.destination);
    source.start(0);
    return source;
  }

  function close() {
    audioCtx?.close();
    audioCtx = null;
  }

  return { load, play, close };
}

export type SoundPlayer = ReturnType<typeof createSoundPlayer>;
