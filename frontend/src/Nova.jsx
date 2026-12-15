import React, {useEffect,useRef} from 'react';
import * as THREE from 'three';

export default function Nova(){
 const host=useRef(null);
 useEffect(()=>{
  const el=host.current;
  let renderer;
  try {renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});} catch {return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  el.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(42,1,.1,100);
  camera.position.z=7;
  const core=new THREE.Group();scene.add(core);
  const geometry=new THREE.IcosahedronGeometry(1.15,3);
  const material=new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:`
   uniform float time; varying vec3 n; varying vec3 v;
   void main(){vec3 p=position+normal*.055*sin(position.y*13.+time*1.7)*cos(position.x*9.-time);vec4 q=modelViewMatrix*vec4(p,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}
  `,fragmentShader:`
   uniform float time; varying vec3 n; varying vec3 v;
   void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.);vec3 c=mix(vec3(.035,.06,.19),vec3(.25,.85,1.),f);c+=vec3(.65,.13,.8)*pow(max(0.,sin(n.y*14.+n.x*8.+time)),6.)*.5;gl_FragColor=vec4(c,1.);}
  `});
  core.add(new THREE.Mesh(geometry,material));
  const rings=[];
  for(let i=0;i<4;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.65+i*.23,.009,8,128),new THREE.MeshBasicMaterial({color:i%2?0x9966ff:0x66ddff,transparent:true,opacity:.65}));ring.rotation.set(i*.8,.4+i*.6,0);scene.add(ring);rings.push(ring);}
  const positions=new Float32Array(1800*3);
  for(let i=0;i<positions.length;i+=3){const a=Math.random()*Math.PI*2,z=Math.random()*2-1,r=2.2+Math.random()*3,s=Math.sqrt(1-z*z);positions[i]=r*s*Math.cos(a);positions[i+1]=r*z;positions[i+2]=r*s*Math.sin(a);}
  const stars=new THREE.BufferGeometry();stars.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const points=new THREE.Points(stars,new THREE.PointsMaterial({color:0x91b9ff,size:.018,transparent:true,opacity:.7}));scene.add(points);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame;const start=performance.now();
  function draw(now){const t=reduced?0:(now-start)/1000;material.uniforms.time.value=t;core.rotation.set(t*.12,t*.22,0);points.rotation.y=t*.025;rings.forEach((r,i)=>r.rotation.z=t*(i%2?-.12:.12));renderer.render(scene,camera);if(!reduced)frame=requestAnimationFrame(draw);}
  draw(start);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <div ref={host} className="nova-scene" aria-hidden="true"/>;
}
