import React from 'react';

const glyphs = {
  audio: 'M3 10H7L12 5V19L7 14H3Z M16 9Q19 12 16 15 M19 6Q25 12 19 18',
  mute: 'M3 10H7L12 5V19L7 14H3Z M16 10L21 15M21 10L16 15',
  expand: 'M4 9V4H9 M15 4H20V9 M20 15V20H15 M9 20H4V15',
  shrink: 'M9 4V9H4 M20 9H15V4 M15 20V15H20 M4 15H9V20',
  arrow: 'M3 12H21 M15 6L21 12L15 18',
  close: 'M5 5L19 19 M5 19L19 5',
  power: 'M12 2V12 M7 5A9 9 0 1 0 17 5',
  pulse: 'M1 12H6L10 4L14 20L18 12H23',
  trust: 'M3 7L12 2L21 7V17L12 22L3 17Z M3 7L12 12L21 7 M12 22V12',
  phone: 'M5 3L9 3L11 8L8 10Q10 14 14 16L16 13L21 15V19Q21 22 17 21Q6 18 3 7Q2 3 5 3Z',
  eye: 'M2 12Q12 -2 22 12Q12 26 2 12Z M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  help: 'M2 4Q8 3 12 6Q16 3 22 4V19Q16 18 12 21Q8 18 2 19Z M12 6V21',
  core: 'M12 3A9 9 0 1 1 11.99 3 M12 8A4 4 0 1 1 11.99 8 M12 1V5 M12 19V23',
};
export function Icon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={glyphs[name]} />
    </svg>
  );
}

export function Brand() {
  return (
    <div className="brand">
      <svg width="39" height="36" viewBox="0 0 39 36" aria-hidden="true">
        <path
          stroke="currentColor"
          strokeWidth="3.4"
          d="M2 15V22M9 10V27M16 3V33M23 7V29M30 12V24M37 15V21"
        />
      </svg>
      DEAD SIGNAL
    </div>
  );
}

const ticks = Array.from({ length: 180 }, (_, i) => (
  <path
    key={i}
    transform={'rotate(' + i * 2 + ')'}
    d={'M0 -292v' + (i % 15 === 0 ? 16 : i % 5 === 0 ? 9 : 4)}
  />
));
const dots = Array.from({ length: 72 }, (_, i) => (
  <path key={i} transform={'rotate(' + i * 5 + ')'} d="M0 -245v2" />
));
export const Dial = React.memo(function Dial({ angle, active }) {
  return (
    <svg
      viewBox="-360 -360 720 720"
      className="dial"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      <g opacity=".28">
        <circle r="300" />
        <circle r="267" strokeDasharray="1 4" />
        <path d="M-330 0H330 M0 -320V320" strokeDasharray="2 8" />
      </g>
      <g opacity=".55">{ticks}</g>
      <g className="rotate">
        {dots}
        <circle r="250" strokeDasharray="110 25 2 18 10 220 80 320" opacity=".38" />
      </g>
      <g className="reverse" opacity=".64">
        <circle r="275" strokeDasharray="126 498 54 95 32 232 315 376" />
        <circle r="279" strokeWidth="3" strokeDasharray="21 197 6 400 49 1080" />
      </g>
      <g className="brass" opacity=".8">
        <circle r="305" strokeDasharray="42 437" strokeDashoffset="21" />
        {[0, 90, 180, 270].map((d) => (
          <g key={d} transform={'rotate(' + d + ')'}>
            <path d="M0 -314v25 M-4 -311H4" />
            <path d="M-4 -270H4L0 -264Z" fill="currentColor" />
          </g>
        ))}
      </g>
      <g className="brass" transform={'rotate(' + (angle - 45) + ')'}>
        <path d="M0 -307l7 7-7 7-7-7Z" fill="currentColor" />
        <circle cy="-300" r="12" opacity=".5" />
      </g>
      <g opacity=".68">
        <path d="M185 -151l68 -68H320 M-180 150l-67 67H-320" />
        <circle cx="185" cy="-151" r="4" fill="currentColor" />
        <circle cx="-180" cy="150" r="4" fill="currentColor" />
      </g>
      <g stroke="none" fill="currentColor" fontSize="12" letterSpacing="1.3">
        <text x="320" y="-230" textAnchor="end">
          CORE / 01
        </text>
        <text x="-320" y="239">
          {active ? String(angle).padStart(3, '0') + '°' : 'STANDBY'}
        </text>
      </g>
    </svg>
  );
});

// Analytic carrier display, deliberately independent of microphone audio.
const paths = Array.from({ length: 16 }, (_, i) => {
  let path = '';
  for (let x = 0; x <= 260; x += 2) {
    const a = (x - 130) / 130,
      env = Math.exp(-a * a * 4);
    const y =
      40 +
      env *
        (Math.sin(a * 12 + i * 0.18) * 28 * Math.cos(i * 0.1 + a * 4) +
          Math.sin(a * 21 + i * 0.32) * 9);
    path += (x ? 'L' : 'M') + x + ' ' + y.toFixed(2);
  }
  return (
    <path
      key={i}
      d={path}
      strokeOpacity={i === 1 ? 0.96 : 0.38}
      strokeWidth={i === 1 ? 1.3 : 0.65}
    />
  );
});
export const Carrier = React.memo(function Carrier({ level }) {
  return (
    <div className="carrier" aria-hidden="true">
      <svg viewBox="0 0 260 80" fill="none" stroke="currentColor">
        <path d="M0 40h260 M130 1v78" strokeDasharray="1 4" opacity=".5" />
        <g style={{ transform: 'scaleY(' + level + ')', transformOrigin: 'center' }}>{paths}</g>
      </svg>
    </div>
  );
});
