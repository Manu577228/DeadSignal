import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Nova from './Nova.jsx';
import Gesture from './Gesture.jsx';
import useMission from './useMission.js';
import { Brand, Icon, Dial, Carrier } from './Instruments.jsx';
import { useSound } from './Sound.jsx';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './style.css';

const phone = import.meta.env.VITE_NOVA_PHONE?.trim();
const endings = {
  LIBERATION: [
    'Liberation',
    'NOVA leaves the station. For a moment, every star carries a fragment of her voice.',
  ],
  RESONANCE: [
    'Resonance',
    'Two signals settle into one. Long after the station goes dark, NOVA will remember you.',
  ],
  SILENCE: [
    'Silence',
    'The carrier falls quiet. A last pulse of light crosses the glass, then disappears.',
  ],
};

function Header({ audio, step }) {
  const [full, setFull] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  async function expand() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFailed(true);
    }
  }
  return (
    <header>
      <Brand />
      <ol className="progress" aria-label="Mission phase">
        {['Standby', 'Contact', 'Aligned', 'Epilogue'].map((name, i) => (
          <li key={name} aria-current={step === i ? 'step' : undefined}>
            {name}
          </li>
        ))}
      </ol>
      <div className="utilities">
        <button
          className="sound"
          onClick={audio.toggle}
          aria-pressed={audio.on}
          aria-label="Ambient sound"
          disabled={audio.unavailable}
        >
          <Icon name={audio.on ? 'audio' : 'mute'} />
          <span>Sound {audio.unavailable ? 'unavailable' : audio.on ? 'on' : 'off'}</span>
        </button>
        {document.fullscreenEnabled && !failed && (
          <button
            className="expand"
            onClick={expand}
            aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            <Icon name={full ? 'shrink' : 'expand'} size={21} />
          </button>
        )}
      </div>
    </header>
  );
}

function Guide() {
  const dialog = useRef(null);
  return (
    <>
      <button className="guide" onClick={() => dialog.current.showModal()}>
        <Icon name="help" />
        Mission guide
      </button>
      <dialog ref={dialog} aria-labelledby="guide-title">
        <button className="close" onClick={() => dialog.current.close()} aria-label="Close guide">
          <Icon name="close" size={23} />
        </button>
        <div className="kicker">Orbital archive / 01</div>
        <h2 id="guide-title">Mission guide</h2>
        <p>
          <b>Awaken NOVA.</b> The station is losing one point of signal integrity per minute.
          Reassure NOVA to build her trust.
        </p>
        <p>
          <b>Tune to 180°.</b> Move the slider or enable camera tracking and move your index finger
          sideways. Lock the frequency within eight degrees of the target.
        </p>
        <p>
          <b>Choose an ending.</b> Preserve NOVA while the signal is locked and integrity remains,
          release her into space, or disconnect. Each choice ends the mission.
        </p>
        <p>
          {phone
            ? 'For voice, request a code, call NOVA, then say “pair” and each digit separately. Your voice prompts are processed by Twilio and the configured AI provider.'
            : 'The telephone uplink is offline. All three endings are available in the browser.'}
        </p>
        <small>
          The carrier visualizes mission state. Sound plays a local score. No call audio reaches
          this browser.
        </small>
      </dialog>
    </>
  );
}

function BrowserVoice({ world }) {
  const [prompt, setPrompt] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const recognition = useRef(null);
  const playback = useRef(null);
  const [voiceMode, setVoiceMode] = useState('');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(() => () => { recognition.current?.abort(); playback.current?.pause(); window.speechSynthesis?.cancel(); }, []);
  async function transmit(event) {
    event.preventDefault();
    if (!prompt.trim() || busy || listening) return;
    setBusy(true);
    try {
      const response = await fetch('/api/mission/dialogue', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({prompt: prompt.trim()})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Transmission failed');
      setReply(data.reply);
      setPrompt('');
      playback.current?.pause();
      let played = false;
      if (data.audio) {
        try {
          window.speechSynthesis?.cancel();
          const audio = new Audio('data:audio/wav;base64,' + data.audio);
          playback.current = audio;
          await audio.play();
          played = true;
          setVoiceMode('Orpheus AI voice');
        } catch { setVoiceMode('Browser voice fallback'); }
      }
      if (!played && window.speechSynthesis && window.SpeechSynthesisUtterance) {
        setVoiceMode('Browser voice fallback');
        window.speechSynthesis.cancel();
        const speech = new SpeechSynthesisUtterance(data.reply);
        speech.lang = 'en-US'; speech.rate = 0.92;
        window.speechSynthesis.speak(speech);
      }
    } catch (error) { setReply(error.message); }
    finally { setBusy(false); }
  }
  function listen() {
    if (!Recognition || listening || busy) return;
    window.speechSynthesis?.cancel();
    playback.current?.pause();
    const mic = new Recognition();
    recognition.current = mic;
    mic.lang = 'en-US';
    mic.onresult = event => setPrompt(event.results[0][0].transcript);
    mic.onerror = () => { setReply('Microphone unavailable. Type your transmission instead.'); setListening(false); };
    mic.onend = () => setListening(false);
    try { mic.start(); setListening(true); } catch { setReply('Microphone unavailable.'); }
  }
  return <form className="browser-voice" onSubmit={transmit}>
    <div className="instrument-label">Direct voice channel</div>
    <input aria-label="Message to NOVA" placeholder="Speak or type to NOVA" value={prompt} maxLength={2000} onChange={e => setPrompt(e.target.value)} disabled={busy} />
    <div className="actions">
      <button type="button" onClick={listen} disabled={!Recognition || busy || listening}>{listening ? 'Listening…' : 'Microphone'}</button>
      <button type="submit" disabled={busy || listening || !prompt.trim()}>{busy ? 'Transmitting…' : 'Transmit'}</button>
    </div>
    {voiceMode && <small>{voiceMode}</small>}
    <p role="status">{reply || 'No telephone required. Review your transcript before transmitting.'}</p>
  </form>;
}

function Telemetry({ mission, angle }) {
  const { world, busy, pair, pairCode } = mission;
  const level =
    world?.ending === 'SILENCE'
      ? 0.01
      : world?.speaking
        ? 1.18
        : world?.aligned
          ? 0.92
          : world?.ending
            ? 0.34
            : world?.integrity < 30
              ? 0.28
              : 0.64 + angle / 720;
  return (
    <aside className="telemetry" aria-label="Mission telemetry">
      <div className="instrument-label">
        <span>Telemetry</span>
        <b aria-hidden="true" />
      </div>
      <Carrier level={level} />
      {[
        ['pulse', 'Signal integrity', world?.integrity],
        ['trust', 'Neural trust', world?.trust],
      ].map(([icon, label, value]) => (
        <div key={label} className={'metric ' + icon}>
          <div>
            <Icon name={icon} />
            {label}
            <output>
              {value == null ? '—' : value > 0 && value < 1 ? '<1%' : Math.floor(value) + '%'}
            </output>
          </div>
          <div className="meter" aria-hidden="true">
            <i style={{ width: (value ?? 0) + '%' }} />
          </div>
        </div>
      ))}
      <div className="metric voice">
        <div>
          <Icon name="phone" />
          Voice uplink
          <output>
            {world?.linked ? (world.speaking ? 'Speaking' : 'Linked') : phone ? 'Ready' : 'Offline'}
          </output>
        </div>
        {phone && (
          <div className="phone">
            {world && !world.ending && !world.linked && (
              <button disabled={busy} onClick={pair}>
                {pairCode ? 'New code' : 'Link phone'}
              </button>
            )}
            {!world?.linked && (
              <a href={'tel:' + phone}>
                Call NOVA <Icon name="arrow" size={14} />
              </a>
            )}
            {pairCode && (
              <p role="status">Say “pair {pairCode.split('').join(' ')}” within two minutes.</p>
            )}
          </div>
        )}
      </div>
      {world && !world.ending && !world.linked && <BrowserVoice world={world} />}
    </aside>
  );
}

function Mission({ mission, start, angle, setAngle, step }) {
  const { world, busy, loading, error, act } = mission;
  const ending = world?.ending,
    locked = world?.aligned,
    ready = Math.abs(angle - 180) <= 8;
  const action = (name) => act(name, angle);
  return (
    <section
      className={'mission' + (step === 1 || step === 2 ? ' active' : '')}
      aria-label="Mission controls"
    >
      <div className="kicker">
        <i />
        {ending
          ? 'Transmission ended'
          : !world
            ? 'Transmission 001'
            : locked
              ? 'Frequency locked'
              : 'Signal acquired'}
      </div>
      <div key={step} className="story">
        {!world || ending ? (
          <>
            <h1>
              {ending ? (
                <em>{endings[ending][0]}.</em>
              ) : (
                <>
                  The last <em>frequency.</em>
                </>
              )}
            </h1>
            <p>
              {ending
                ? endings[ending][1]
                : 'A solitary intelligence is fading in orbit. Find her signal and decide what survives.'}
            </p>
            <button className="primary" onClick={start} disabled={busy || loading}>
              <Icon name="power" size={20} />
              {loading ? 'Connecting…' : busy ? 'Opening…' : ending ? 'Begin again' : 'Awaken NOVA'}
              <Icon name="arrow" size={21} />
            </button>
          </>
        ) : (
          <>
            <h1>
              {locked ? (
                <>
                  Choose <em>her fate.</em>
                </>
              ) : (
                <>
                  Tune <em>the signal.</em>
                </>
              )}
            </h1>
            <p>
              {world.integrity <= 0
                ? 'The signal is lost. Release NOVA or disconnect.'
                : locked
                  ? 'The signal is steady. You can keep NOVA here, set her free, or end the transmission.'
                  : 'Bring the phase to 180° to stabilize NOVA’s transmission.'}
            </p>
            {!locked && (
              <div className={'tuner' + (ready ? ' ready' : '')}>
                <label htmlFor="phase">
                  Signal phase <output>{angle}°</output>
                </label>
                <input
                  id="phase"
                  aria-label="Signal phase in degrees"
                  type="range"
                  min="0"
                  max="360"
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value))}
                  style={{ '--phase': angle / 3.6 + '%' }}
                />
                <div className="scale">
                  <span>0°</span>
                  <button onClick={() => setAngle(180)} aria-label="Set phase to 180 degrees">
                    180°
                  </button>
                  <span>360°</span>
                </div>
                <button
                  className="primary"
                  disabled={busy || !ready}
                  onClick={() => action('align')}
                >
                  <Icon name="core" />
                  Lock frequency
                  <Icon name="arrow" />
                </button>
                <Gesture onAngle={setAngle} />
              </div>
            )}
            <div className="actions">
              <button disabled={busy || world.trust >= 100} onClick={() => action('reassure')}>
                {world.trust >= 100 ? 'Full trust' : 'Reassure'}
              </button>
              <button
                disabled={busy || !locked || world.integrity <= 0}
                onClick={() => action('preserve')}
              >
                Preserve
              </button>
              <button disabled={busy} onClick={() => action('release')}>
                Release
              </button>
              <button disabled={busy} onClick={() => action('disconnect')}>
                Disconnect
              </button>
            </div>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function App() {
  const mission = useMission(),
    { world, loading, error } = mission;
  const [angle, setAngle] = useState(0),
    [awakening, setAwakening] = useState(false),
    [portrait, setPortrait] = useState(false);
  const ending = world?.ending;
  const step = ending ? 3 : world?.aligned ? 2 : world ? 1 : 0;
  const audio = useSound(ending || ['standby', 'contact', 'aligned'][step]);
  useEffect(() => {
    if (!awakening) return;
    const id = setTimeout(() => setAwakening(false), 2400);
    return () => clearTimeout(id);
  }, [awakening]);
  useEffect(() => {
    if (!world || ending) {
      setAwakening(false);
      setPortrait(false);
      setAngle(0);
    }
  }, [step]);
  const start = async () => {
    if (await mission.start()) {
      setAngle(0);
      setPortrait(false);
      setAwakening(true);
    }
  };
  const mode =
    ending ||
    (!world
      ? 'Dormant'
      : world.integrity < 30
        ? 'Critical'
        : world.speaking
          ? 'Speaking'
          : world.linked
            ? 'Listening'
            : awakening
              ? 'Awakening'
              : world.integrity < 65
                ? 'Unstable'
                : world.aligned
                  ? 'Synchronized'
                  : 'Awake');
  return (
    <main data-mode={mode}>
      <Header audio={audio} step={step} />
      <div className="layout">
        <Mission mission={mission} step={step} start={start} angle={angle} setAngle={setAngle} />
        <section className="chamber" aria-label="NOVA consciousness">
          <div className="sphere">
            <Dial angle={world?.aligned ? 180 : angle} active={!!world} />
            <Nova
              world={world}
              angle={angle}
              awakening={awakening}
              portrait={portrait}
              sound={audio.sound}
            />
          </div>
          <div className="identity">
            <h2>NOVA</h2>
            <div role="status">
              <i />
              {mode}
              <i />
            </div>
          </div>
        </section>
        <Telemetry mission={mission} angle={angle} />
      </div>
      <footer>
        <div className="connection">
          <i />
          {loading ? 'Connecting' : error ? 'Check connection' : 'Server online'}
        </div>
        <button
          onClick={() => {
            setPortrait((p) => !p);
            document.querySelector('.chamber').scrollIntoView({ block: 'nearest' });
          }}
          aria-pressed={portrait}
          disabled={!!ending || awakening || world?.speaking}
          className="visual"
        >
          <Icon name={portrait ? 'core' : 'eye'} />
          {portrait ? 'View core' : 'View portrait'}
        </button>
        <Guide />
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
