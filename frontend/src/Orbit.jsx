import React,{useEffect,useRef} from 'react';
import * as THREE from 'three';
export default function Orbit(){
 const host=useRef(null);
 useEffect(()=>{
  const el=host.current;let renderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});}catch{return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,1,.1,100);camera.position.z=9;
  const group=new THREE.Group();scene.add(group);
  const energy=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:{value:0}},vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v; uniform float time; void main(){vec2 p=(v-.5)*2.;float r=length(p);float a=atan(p.y,p.x);float wave=.73+.035*sin(a*7.+time*.6)+.018*sin(a*13.-time);float ring=exp(-abs(r-wave)*65.);float haze=exp(-abs(r-wave)*12.)*.16;float spark=pow(.5+.5*sin(a*9.-time),12.);vec3 col=mix(vec3(.55,.12,1.),vec3(1.,.45,.08),.5+.5*sin(a+time*.2));gl_FragColor=vec4(col,(ring*.65+haze)*( .5+spark*.5));}`});
  const field=new THREE.Mesh(new THREE.PlaneGeometry(8,8),energy);field.position.z=-1;scene.add(field);
  const positions=new Float32Array(2400*3),colors=new Float32Array(2400*3);
  for(let i=0;i<2400;i++){const a=Math.random()*Math.PI*2,r=2.5+Math.random()*5;positions.set([Math.cos(a)*r,Math.sin(a)*r,(Math.random()-.5)*5],i*3);const c=new THREE.Color(i%5===0?0xffb568:0xb58aff);colors.set([c.r,c.g,c.b],i*3);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const mat=new THREE.PointsMaterial({size:.025,vertexColors:true,transparent:true,opacity:.65,depthWrite:false,blending:THREE.AdditiveBlending});group.add(new THREE.Points(geo,mat));
  for(let i=0;i<3;i++){const g=new THREE.TorusGeometry(2.7+i*.28,.008,6,160),m=new THREE.MeshBasicMaterial({color:i===1?0xffb568:0xa875ef,transparent:true,opacity:.32});const ring=new THREE.Mesh(g,m);ring.rotation.set(.3+i*.35,.3-i*.25,0);group.add(ring);}
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let x=0,y=0;const move=e=>{x=(e.clientX/innerWidth-.5)*.25;y=(e.clientY/innerHeight-.5)*.25;};window.addEventListener('pointermove',move);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let frame;const tick=()=>{if(!reduced){group.rotation.z+=.001;group.rotation.y+=(x-group.rotation.y)*.03;group.rotation.x+=(y-group.rotation.x)*.03;}energy.uniforms.time.value=reduced?0:performance.now()*.001;renderer.render(scene,camera);frame=requestAnimationFrame(tick);};tick();
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('pointermove',move);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <div className="orbit-webgl" ref={host} aria-hidden="true"/>;
}
