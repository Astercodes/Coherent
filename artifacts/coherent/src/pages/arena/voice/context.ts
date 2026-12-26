let context: AudioContext | null = null;

/** The one audio context for the Arena: voices, room sound and the microphone all run through it. */
export function audioContext(): AudioContext {
  if (!context) {
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    context = new Context();
  }
  return context;
}

/** Browsers keep sound off until a tap or a click. Call this inside one. */
export function unlockAudio() {
  try {
    void audioContext().resume();
  } catch { /* No audio here. The text still works. */ }
}
