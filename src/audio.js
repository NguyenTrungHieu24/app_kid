/**
 * Âm thanh vui nhộn (Web Audio API) & đọc phát âm tiếng Anh (Web Speech API)
 * Không cần tải file MP3 ngoài.
 */
window.KidLearn = window.KidLearn || {};

(function () {
  let audioCtx = null;
  let enabled = true;

  function ensureContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = "sine", delay = 0, volume = 0.14) {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playClick() {
    playTone(520, 0.07, "triangle", 0, 0.08);
  }

  function playFlip() {
    playTone(420, 0.08, "sine", 0, 0.08);
    playTone(620, 0.09, "sine", 0.05, 0.06);
  }

  function playCorrect() {
    playTone(523.25, 0.14, "triangle", 0, 0.13);     // C5
    playTone(659.25, 0.14, "triangle", 0.09, 0.13);  // E5
    playTone(783.99, 0.24, "triangle", 0.18, 0.14);  // G5
  }

  function playWrong() {
    playTone(280, 0.16, "sawtooth", 0, 0.06);
    playTone(220, 0.22, "sawtooth", 0.11, 0.06);
  }

  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.22, "triangle", idx * 0.11, 0.14);
    });
  }

  function speak(text, rate = 0.86) {
    if (!enabled) return;
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-US";
      utter.rate = rate;
      utter.pitch = 1.08;
      window.speechSynthesis.speak(utter);
    } catch (err) {
      console.warn("Speech synthesis lỗi:", err);
    }
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    if (!enabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  window.KidLearn.Audio = {
    setEnabled,
    isEnabled: () => enabled,
    playClick,
    playFlip,
    playCorrect,
    playWrong,
    playWin,
    speak
  };
})();
