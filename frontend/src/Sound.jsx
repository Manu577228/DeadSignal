import { useEffect, useRef, useState } from 'react';

// Quiet beating partials for the station, plus a bell on each change of phase.
// Only this local synth reaches the analyser. Telephone audio stays on the call.
function instrument() {
  const context = new AudioContext();
  const gain = context.createGain(),
    analyser = context.createAnalyser();
  gain.gain.value = 0;
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.72;
  gain.connect(analyser).connect(context.destination);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  for (const freq of [55, 82.41, 110, 110.22, 164.82, 220.4]) {
    const osc = context.createOscillator();
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start();
  }
  return {
    context,
    level() {
      analyser.getByteFrequencyData(bins);
      return bins[Math.round((110 * analyser.fftSize) / context.sampleRate)] / 255;
    },
    tune(phase) {
      const now = context.currentTime;
      gain.gain.setTargetAtTime(phase === 'SILENCE' ? 0 : 0.014, now, 0.35);
      const chord = {
        LIBERATION: [329.63, 493.88, 659.26, 987.77],
        RESONANCE: [220, 330, 440, 660],
        SILENCE: [164.81, 110],
        aligned: [329.63, 440, 659.26],
        contact: [220, 329.63],
        standby: [164.81],
      }[phase];
      chord.forEach((freq, i) => {
        const osc = context.createOscillator(),
          bell = context.createGain();
        osc.frequency.value = freq;
        osc.connect(bell).connect(analyser);
        const start = now + i * 0.19;
        bell.gain.setValueAtTime(0, start);
        bell.gain.linearRampToValueAtTime(0.038, start + 0.08);
        bell.gain.exponentialRampToValueAtTime(0.0001, start + 3.5);
        osc.start(start);
        osc.stop(start + 3.6);
      });
    },
  };
}

export function useSound(phase) {
  const sound = useRef(null);
  const [on, setOn] = useState(false),
    [unavailable, setUnavailable] = useState(false);
  async function toggle() {
    if (on) {
      const old = sound.current;
      sound.current = null;
      setOn(false);
      await old.context.close();
      return;
    }
    try {
      if (sound.current) return;
      sound.current = instrument();
      await sound.current.context.resume();
      setOn(true);
    } catch {
      sound.current?.context.close();
      sound.current = null;
      setUnavailable(true);
    }
  }
  useEffect(() => {
    if (on) sound.current.tune(phase);
  }, [phase, on]);
  useEffect(() => {
    function visibility() {
      const ctx = sound.current?.context;
      if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
    }
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      sound.current?.context.close();
    };
  }, []);
  return { sound, toggle, on, unavailable };
}
