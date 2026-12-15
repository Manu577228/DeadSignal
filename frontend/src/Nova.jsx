import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { addOrbits } from './Orbit.jsx';

const surfaceVertex = `
  uniform float time, danger, activity, wake, silence, release, harmony;
  varying vec3 local, eye, n;
  void main(){
    vec3 u=normalize(position);
    float w=sin(u.y*9.+time+sin(6.*u.z))*cos(u.x*8.-time*.57)+.45*sin(u.z*17.-time);
    float r=1.19+w*(.028+activity*.036+danger*.08)*(1.-harmony*.85);
    r+=.018*sin(time*1.7)+.04*activity;
    r*=1.-sin(wake*3.14159)*.4;
    r*=1.-.985*max(silence,release);
    vec3 p=u*r;
    p.x+=danger*.085*sin(floor(p.y*25.)+floor(time*9.));
    vec4 q=modelViewMatrix*vec4(p,1.);
    local=u;
    n=normalMatrix*u;
    eye=-q.xyz;
    gl_Position=projectionMatrix*q;
  }`;

const surfaceFragment = `
  varying vec3 local,eye,n;
  uniform float time, activity, danger, focus, harmony, listening, wake, silence, release;
  // A folded, evolving 3D vector field. Each octave pushes the next contour
  // sideways, giving the hot filaments fine branches without a texture lookup.
  float field(vec3 p,float t){
    float v=0.;
    float gain=.55;
    for(int i=0;i<5;i++){
      p+=.57*sin(p.zxy*1.48+t)+.31*cos(p.yzx*1.54-t*.67);
      v+=gain*dot(sin(p),cos(p.yzx));
      p=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64)*p*1.86;
      gain*=.46;
    }
    return v;
  }
  void main(){
    vec3 u=normalize(local);
    float facing=clamp(dot(normalize(n),normalize(eye)),0.,1.);
    float fresnel=pow(1.-facing,2.2);
    float t=time*.23;
    float f=field(u*3.3+sin(u.yzx*3.+t)*.65,t);
    float g=field(u.zxy*4.8+f*.42,-t*.82);
    float threads=.016/(.019+abs(f))+.007/(.012+abs(g));
    float storm=pow(max(.0,.5+.5*sin(10.*f+g*2.+t)),7.);
    float heat=.045+threads*.92+.19*storm+.24*max(0.,g)+1.17*fresnel;
    heat*=.65+.95*pow(1.-facing,.6)+.34*activity+.4*sin(wake*3.14159);
    vec3 ember=vec3(1.65,.47,.062)*heat+vec3(.56,.78,.62)*heat*heat*heat;
    vec3 blue=vec3(.06,.78,1.32)*heat+vec3(.41,.74,.95)*heat*heat;
    vec3 col=mix(ember,blue,max(harmony,(.48*focus+.2*listening)*smoothstep(-.5,.7,g)));
    col=mix(col,vec3(1.75,.055,.07)*heat+vec3(.85,.08,.04)*heat*heat,danger);
    gl_FragColor=vec4(col*(1.-max(release,silence)),1.);
  }`;

// Additive optical scattering on a camera-facing plane. The two lobes give
// the rim and point source separate falloffs without a full-screen blur pass.
const radiance = `
  varying vec2 v;
  uniform float time, activity, danger, wake, release, silence, harmony, focus, bass;
  void main(){
    vec2 p=v*3.1;
    float r=length(p);
    float birth=sin(wake*3.14159);
    float radius=1.224*(1.-birth*.4)*(1.-max(release,silence));
    float a=atan(p.y,p.x);
    float d=abs(r-radius-.016*sin(a*13.+time));
    float glow=.41*exp(-d*6.)+.15*exp(-d*2.6);
    glow+=.16*exp(-d*3.)*pow(.5+.5*sin(a*9.+sin(a*18.-time)),3.);
    float point=.025/(.008+r*r)+.12*exp(-r*4.);
    float streak=exp(-abs(p.y)*115.)*exp(-abs(p.x)*1.7);
    float power=(.56+.45*bass+.38*activity+.23*sin(time*1.9)+birth)*point+.6*streak;
    power+=glow*(1.+activity*.6+birth);
    vec3 tint=mix(vec3(1.,.40,.06),vec3(.12,.77,1.),harmony+focus*.16*(1.-harmony));
    tint=mix(tint,vec3(1.,.04,.03),danger);
    vec3 light=tint*power+vec3(.96,.67,.28)*power*power*.45;
    light*=1.-smoothstep(2.25,3.,r);
    light=mix(light,vec3(.065,.19,.25)*streak,silence);
    float beacon=exp(-length(vec2(p.x*5.,p.y-.4))*1.35);
    light=mix(light,vec3(1.,.56,.16)*beacon*.8,release);
    gl_FragColor=vec4(light,1.);
  }`;

function targets({ world, angle, awakening }) {
  const ending = world?.ending;
  const focus = world?.aligned ? 1 : world ? Math.max(0, 1 - Math.abs(180 - angle) / 100) : 0;
  return {
    activity: world?.speaking ? 1 : 0,
    listening: world?.linked && !world?.speaking ? 1 : 0,
    trust: (world?.trust ?? 0) / 100,
    danger: ending ? 0 : THREE.MathUtils.clamp((65 - (world?.integrity ?? 100)) / 45, 0, 1),
    wake: awakening ? 1 : 0,
    focus,
    phase: ((world?.aligned ? 180 : angle) * Math.PI) / 180,
    release: ending === 'LIBERATION' ? 1 : 0,
    harmony: ending === 'RESONANCE' ? 1 : 0,
    silence: ending === 'SILENCE' ? 1 : 0,
  };
}

function mount(host, initial, fallback, sound) {
  const compact = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: !compact,
    powerPreference: 'low-power',
  });
  if (!context) {
    fallback(true);
    return;
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  host.appendChild(canvas);
  let lost = false,
    failed = false,
    visible = true,
    frame,
    last = 0,
    x = 0,
    y = 0,
    width = 0;
  let goal = initial;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(43, 1, 0.1, 30);
  camera.position.z = 8;
  const uniforms = {
    bass: { value: 0 },
    time: { value: 0 },
    travel: { value: 0 },
    pixelRatio: { value: 1 },
  };
  for (const [key, value] of Object.entries(goal)) uniforms[key] = { value };
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, compact ? 32 : 60),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
    }),
  );
  scene.add(core);
  addOrbits(scene, uniforms, compact);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 6.2),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));}`,
      fragmentShader: radiance,
    }),
  );
  glow.renderOrder = 2;
  scene.add(glow);

  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    console.error(
      'NOVA shader',
      gl.getProgramInfoLog(program),
      gl.getShaderInfoLog(vs),
      gl.getShaderInfoLog(fs),
    );
    failed = true;
    fallback(true);
  };

  function schedule() {
    if (!frame && width && !document.hidden && visible && !lost && !failed)
      frame = requestAnimationFrame(draw);
  }
  function suspend() {
    cancelAnimationFrame(frame);
    frame = undefined;
    last = 0;
  }
  function draw(now) {
    frame = undefined;
    const reduced = motion.matches;
    const dt = last ? Math.min((now - last) * 0.001, 0.07) : 0.016;
    if (!reduced && last && now - last < (compact ? 32 : 15)) {
      schedule();
      return;
    }
    last = now;
    for (const [key, target] of Object.entries(goal)) {
      const unit = uniforms[key];
      const rate = ['release', 'harmony', 'silence'].includes(key) ? 2.1 : key === 'wake' ? 3.2 : 6;
      unit.value = reduced ? target : THREE.MathUtils.damp(unit.value, target, rate, dt);
    }
    const speed = 1 + uniforms.activity.value * 0.95 + uniforms.danger.value * 0.7;
    if (!reduced) {
      uniforms.time.value += dt * speed;
      uniforms.travel.value += dt * (speed + 0.25 * uniforms.focus.value);
    }
    const t = uniforms.time.value;
    core.rotation.set(0.18 * Math.sin(t * 0.14), t * 0.092, t * 0.035);
    camera.position.x = reduced
      ? 0
      : THREE.MathUtils.damp(camera.position.x, x + 0.12 * Math.sin(t * 0.25), 3, dt);
    camera.position.y = reduced
      ? 0
      : THREE.MathUtils.damp(camera.position.y, y + 0.09 * Math.cos(t * 0.21), 3, dt);
    camera.lookAt(0, 0, 0);
    uniforms.bass.value = sound.current?.level() ?? 0;
    renderer.render(scene, camera);
    if (!reduced) schedule();
  }
  function resize() {
    const h = host.clientHeight;
    width = host.clientWidth;
    if (!width || !h) {
      suspend();
      return;
    }
    const ratio = Math.min(devicePixelRatio, compact ? 1.4 : 1.75, 1450 / Math.max(width, h));
    renderer.setPixelRatio(ratio);
    uniforms.pixelRatio.value = ratio * THREE.MathUtils.clamp(Math.min(width, h) / 680, 0.68, 1.3);
    renderer.setSize(width, h, false);
    camera.aspect = width / h;
    camera.fov =
      (2 * Math.atan(Math.tan((43 * Math.PI) / 360) / Math.min(1, camera.aspect)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    schedule();
  }
  const resizeObserver = new ResizeObserver(resize);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  function refresh() {
    suspend();
    schedule();
  }
  function move(e) {
    x = (e.clientX / innerWidth - 0.5) * 0.78;
    y = (0.5 - e.clientY / innerHeight) * 0.55;
  }
  function loss(e) {
    e.preventDefault();
    lost = true;
    suspend();
    fallback(true);
  }
  function restore() {
    lost = false;
    fallback(false);
    resize();
  }
  const listeners = [
    [window, 'pointermove', move],
    [document, 'visibilitychange', refresh],
    [motion, 'change', refresh],
    [canvas, 'webglcontextlost', loss],
    [canvas, 'webglcontextrestored', restore],
  ];
  for (const [source, event, fn] of listeners) source.addEventListener(event, fn);
  resizeObserver.observe(host);
  viewport.observe(host);
  resize();
  return {
    update(next) {
      if (!next.wake) uniforms.wake.value = 0;
      goal = next;
      schedule();
    },
    dispose() {
      suspend();
      resizeObserver.disconnect();
      viewport.disconnect();
      for (const [source, event, fn] of listeners) source.removeEventListener(event, fn);
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}

export default function Nova({ world, angle, awakening, portrait, sound }) {
  const host = useRef(null),
    engine = useRef(null);
  const [fallback, setFallback] = useState(false);
  const state = targets({ world, angle, awakening });
  useEffect(() => {
    try {
      engine.current = mount(host.current, state, setFallback, sound);
    } catch (error) {
      console.warn('NOVA WebGL unavailable', error);
      setFallback(true);
    }
    return () => engine.current?.dispose();
  }, []);
  useEffect(() => {
    engine.current?.update(state);
  });
  const show = portrait || world?.speaking || awakening || fallback;
  return (
    <>
      <div className="orbit-webgl" ref={host} hidden={fallback} aria-hidden="true" />
      <div
        className={'manifestation' + (show ? ' visible' : '') + (fallback ? ' fallback' : '')}
        aria-hidden="true"
      >
        <img src={import.meta.env.BASE_URL + 'nova.png'} alt="" />
      </div>
    </>
  );
}
