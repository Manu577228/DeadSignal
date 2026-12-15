import React, { useEffect, useRef, useState } from 'react';

const wasm = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const modelAssetPath = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export default function Gesture({ onAngle }) {
  const video = useRef(null);
  const callback = useRef(onAngle);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => { callback.current = onAngle; }, [onAngle]);

  useEffect(() => {
    if (!enabled) return;
    const preview = video.current;
    let stopped = false;
    let stream, model, frame;
    let lastFrame = -1;
    let lastDetection = -Infinity;

    function unavailable() {
      if (stopped) return;
      setStatus('Camera or tracker unavailable. Use the slider.');
      setEnabled(false);
    }

    function tick(now) {
      if (stopped) return;
      try {
        // Detection runs synchronously. Leave frame time for the WebGL scene.
        if (now - lastDetection >= 60 && preview.readyState >= 2 && preview.currentTime !== lastFrame) {
          lastFrame = preview.currentTime;
          lastDetection = now;
          const tip = model.detectForVideo(preview, now).landmarks[0]?.[8];
          if (tip) {
            callback.current(Math.round(Math.max(0, Math.min(360, (1 - tip.x) * 360))));
            setStatus('Hand detected · move horizontally');
          } else {
            setStatus('Show your index finger');
          }
        }
        frame = requestAnimationFrame(tick);
      } catch {
        unavailable();
      }
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) return unavailable();
      setStatus('Loading hand tracker…');
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
      if (stopped) return;
      const vision = await FilesetResolver.forVisionTasks(wasm);
      if (stopped) return;
      model = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath }, runningMode: 'VIDEO', numHands: 1,
      });
      if (stopped) return model.close();
      setStatus('Waiting for camera permission…');
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 }, audio: false });
      if (stopped) return stream.getTracks().forEach(track => track.stop());
      stream.getVideoTracks().forEach(track => track.addEventListener('ended', unavailable));
      preview.srcObject = stream;
      await preview.play();
      if (!stopped) frame = requestAnimationFrame(tick);
    }

    start().catch(unavailable);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track => {
        track.removeEventListener('ended', unavailable);
        track.stop();
      });
      preview.srcObject = null;
      model?.close();
    };
  }, [enabled]);

  return (
    <div className="gesture">
      <button type="button" aria-pressed={enabled} onClick={() => { setStatus(''); setEnabled(!enabled); }}>
        {enabled ? 'Stop hand tracking' : 'Enable hand tracking'}
      </button>
      {enabled && <video ref={video} muted playsInline aria-label="Mirrored hand tracking preview" />}
      <small role="status">{status}</small>
    </div>
  );
}
