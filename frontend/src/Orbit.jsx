import * as THREE from 'three';

// Geometry stores immutable seeds. Point sprites and continuous trails share the
// same orbital equations so that a stream never drifts off its luminous thread.
const vertex = `
  uniform float time, travel, activity, danger, focus, phase, pixelRatio;
  uniform float wake, release, harmony, silence, trust, listening;
  varying vec3 emission;
  const float tau=6.2831853;
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

  void main(){
    float seed=position.y, band=floor(position.z), rand=fract(position.z);
    float turn=position.x, speed=0.035+0.008*band;
    float a=tau*(turn+travel*speed);
    float pulse=0.5+0.5*sin(a*4.-time*2.+band);
    vec3 p;
    float ice=0., energy=1., size=1.;
    #ifdef SHELL
      // Uniformly sample a sphere, then advect neighbouring latitudes.
      float y=2.*seed-1., d=sqrt(max(0.,1.-y*y));
      a+=0.27*sin(y*5.+time*.5)+.09*sin(y*13.-time);
      p=vec3(d*cos(a),y,d*sin(a));
      p.yz=rot(0.38+time*.044)*p.yz;
      float ripple=sin(9.*p.x+3.*sin(p.z*4.+time)+time)*cos(8.*p.y+time);
      p*=1.245+.05*ripple+(rand*rand)*(.12+.16*pulse)+.06*activity*pulse;
      energy=(.12+.9*pow(rand,4.))*(.28+.85*pulse);
      size=1.25+2.55*pow(rand,6.);
      ice=step(.94,rand)*.75;
    #elif defined(DUST)
      float radius=1.24+pow(seed,1.5)*2.6;
      a=turn*tau+travel*.035;
      p=vec3(cos(a)*radius,sin(a)*radius,(rand-.5)*3.);
      ice=step(.73,fract(turn*209.));
      energy=(.11+pow(rand,7.)*1.25)*(.25+.95*pulse);
      size=1.4+pow(rand,7.)*3.;
    #else
      float lane=mod(band,3.);
      ice=step(1.5,lane);
      float r=1.75+lane*.265+.032*band;
      float inclination=lane<.5 ? .31 : (lane<1.5 ? -.45 : .69);
      float slope=lane<.5 ? .33 : (lane<1.5 ? -.30 : 1.19);
      float scatter=(seed-.5)*(.04+.24*pow(rand,3.));
      float filaments=.06*sin(3.*a+time*.44+band)+.035*sin(6.*a-time*.55+seed*2.);
      r+=scatter+filaments*(1.-.8*focus);
      r=mix(r,1.58+band*.17,harmony);
      p=vec3(cos(a),sin(a)*inclination,sin(a)*sqrt(1.-inclination*inclination))*r;
      p.y+=scatter+filaments+.04*sin(a*3.+band+time);
      slope+=sin(time*.16+band)*.08+phase*(.22-.08*lane);
      p.xy=rot(mix(slope,0.,harmony))*p.xy;
      p.y*=1.-.53*harmony;
      float comet=pow(fract(turn*2.+band*.21),8.);
      energy=.18+.5*pulse+.85*comet;
      size=1.45+2.3*rand*rand+comet*1.85;
      #ifdef THREAD
        energy=(.065+.1*pulse+.41*comet)*(.42+seed);
      #endif
    #endif
    float burst=sin(wake*3.14159);
    p*=1.-burst*.46*(.5+seed*.5)+.012*sin(time*2.)+.022*activity;
    p.x+=danger*(.09+.22*danger)*sin(floor(p.y*17.)+floor(time*8.))*rand;
    p+=danger*.13*sin(p.zxy*14.+time*3.);
    // Liberation breaks the shell apart into rising currents. Silence sinks
    // into a single edge-on line before fading.
    // Six rising helical strands fan out from a common focal point.
    float rise=fract(turn+time*.082);
    float h=rise*5.2-2.45;
    float fan=.08+.72*abs(h-.35);
    float swirl=h*2.1+band*1.047-time*.46;
    float spread=fan*(.53+seed*.84)+.19*rand*rand;
    vec3 freePath=vec3(cos(swirl)*spread,h,sin(swirl)*spread);
    #ifdef THREAD
      // A full line crossing the modulo seam would streak across the chamber.
      freePath.y=turn*5.2-2.45;
      float k=freePath.y*2.1+band*1.047-time*.46;
      freePath.xz=vec2(cos(k),sin(k))*(.08+.72*abs(freePath.y-.35))*(.53+seed*.84);
    #endif
    #ifdef DUST
      freePath=p+vec3(0.,sin(time*.46+seed*11.),0.);
    #endif
    p=mix(p,freePath,release);
    energy*=1.+release*.64;
    p.y*=1.-.99*silence;
    p.xz*=1.-.66*silence;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(size*pixelRatio*(1.+activity*.23+burst*.4)*8./-mv.z,1.,9.);
    vec3 gold=mix(vec3(1.,.31,.046),vec3(1.,.80,.42),rand*rand);
    vec3 color=mix(gold,vec3(.18,.8,1.),max(ice*(1.-release),harmony*.94));
    color=mix(color,vec3(1.,.035,.04),danger);
    emission=color*energy*(.85+trust*.32+activity*.68+burst*.5+listening*ice*.43);
    emission*=1.-.95*silence;
  }`;

const fragment = `
  varying vec3 emission;
  void main(){
    float strength=1.;
    #ifndef THREAD
      vec2 uv=gl_PointCoord*2.-1.;
      float r2=dot(uv,uv);
      strength=exp(-r2*4.2)*(1.-smoothstep(.5,1.,r2));
    #endif
    gl_FragColor=vec4(emission,strength);
  }`;

export function addOrbits(scene, uniforms, compact) {
  for (const [kind, count] of [
    ['DUST', compact ? 1700 : 3800],
    ['SHELL', compact ? 7200 : 17500],
    ['STREAM', compact ? 4600 : 10800],
    ['THREAD', compact ? 12 : 30],
  ]) {
    const line = kind === 'THREAD';
    const data = [];
    for (let i = 0; i < count; i++) {
      if (line) {
        const band = (i % 6) + Math.random() * 0.7,
          lane = Math.random();
        for (let j = 0; j < 320; j++) data.push(j / 320, lane, band, (j + 1) / 320, lane, band);
      } else data.push(Math.random(), Math.random(), (i % 6) + Math.random() * 0.999);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      defines: { [kind]: 1 },
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
    });
    const layer = line ? new THREE.LineSegments(geo, material) : new THREE.Points(geo, material);
    layer.frustumCulled = false;
    scene.add(layer);
  }
}
