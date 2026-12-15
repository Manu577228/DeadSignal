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
  const positions=new Float32Array(2400*3),colors=new Float32Array(2400*3);
  for(let i=0;i<2400;i++){const a=Math.random()*Math.PI*2,r=2.5+Math.random()*5;positions.set([Math.cos(a)*r,Math.sin(a)*r,(Math.random()-.5)*5],i*3);const c=new THREE.Color(i%5===0?0xffb568:0xb58aff);colors.set([c.r,c.g,c.b],i*3);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const mat=new THREE.PointsMaterial({size:.025,vertexColors:true,transparent:true,opacity:.65,depthWrite:false,blending:THREE.AdditiveBlending});group.add(new THREE.Points(geo,mat));
  for(let i=0;i<3;i++){const g=new THREE.TorusGeometry(2.7+i*.28,.008,6,160),m=new THREE.MeshBasicMaterial({color:i===1?0xffb568:0xa875ef,transparent:true,opacity:.32});const ring=new THREE.Mesh(g,m);ring.rotation.set(.3+i*.35,.3-i*.25,0);group.add(ring);}
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let x=0,y=0;const move=e=>{x=(e.clientX/innerWidth-.5)*.25;y=(e.clientY/innerHeight-.5)*.25;};window.addEventListener('pointermove',move);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let frame;const tick=()=>{if(!reduced){group.rotation.z+=.001;group.rotation.y+=(x-group.rotation.y)*.03;group.rotation.x+=(y-group.rotation.x)*.03;}renderer.render(scene,camera);frame=requestAnimationFrame(tick);};tick();
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('pointermove',move);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <div className="orbit-webgl" ref={host} aria-hidden="true"/>;
}
