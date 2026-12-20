/* ==========================================================================
   CLOUDGUARD FINOPS — Web Audio API Synthetic Sound Engine
   No external audio files required; synthesizes futuristic SOC tones.
   ========================================================================== */
(function () {
  window.CloudGuard = window.CloudGuard || {};

  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.14, gain = 0.08, delay = 0 }) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.CloudGuard.Audio = {
    isEnabled() {
      return enabled;
    },

    toggle() {
      enabled = !enabled;
      if (enabled) {
        this.playClick();
      }
      return enabled;
    },

    playClick() {
      playTone({ freq: 880, endFreq: 1120, type: 'triangle', duration: 0.06, gain: 0.045 });
    },

    playCopy() {
      playTone({ freq: 720, type: 'sine', duration: 0.06, gain: 0.05, delay: 0 });
      playTone({ freq: 1080, type: 'sine', duration: 0.09, gain: 0.05, delay: 0.06 });
    },

    playAttackAlarm() {
      // Dramatic dual-pulse cyber alert klaxon
      for (let i = 0; i < 3; i++) {
        const d = i * 0.22;
        playTone({ freq: 620, endFreq: 280, type: 'sawtooth', duration: 0.16, gain: 0.065, delay: d });
        playTone({ freq: 940, endFreq: 420, type: 'square', duration: 0.12, gain: 0.03, delay: d + 0.03 });
      }
    },

    playKillSwitch() {
      // Tactical power-down sweep followed by neutralized confirmation chime
      playTone({ freq: 980, endFreq: 140, type: 'sawtooth', duration: 0.28, gain: 0.06, delay: 0 });
      playTone({ freq: 523.25, type: 'triangle', duration: 0.12, gain: 0.06, delay: 0.26 });
      playTone({ freq: 659.25, type: 'triangle', duration: 0.12, gain: 0.06, delay: 0.36 });
      playTone({ freq: 1046.5, type: 'sine', duration: 0.24, gain: 0.065, delay: 0.46 });
    },

    playAllClear() {
      playTone({ freq: 587.33, type: 'sine', duration: 0.14, gain: 0.055, delay: 0 });
      playTone({ freq: 880, type: 'sine', duration: 0.14, gain: 0.055, delay: 0.12 });
      playTone({ freq: 1174.66, type: 'sine', duration: 0.3, gain: 0.065, delay: 0.24 });
    },

    playModalOpen() {
      playTone({ freq: 420, endFreq: 860, type: 'sine', duration: 0.15, gain: 0.05 });
      playTone({ freq: 1260, type: 'triangle', duration: 0.1, gain: 0.035, delay: 0.1 });
    },

    playTypeTick() {
      playTone({ freq: 1100 + Math.random() * 260, type: 'square', duration: 0.016, gain: 0.012 });
    },
  };
})();
