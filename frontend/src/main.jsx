import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import Orbit from './Orbit.jsx';
import Gesture from './Gesture.jsx';
import './style.css';
function App(){
 const [world,setWorld]=useState(null),[angle,setAngle]=useState(0),[missing,setMissing]=useState(false);
 const phone=import.meta.env.VITE_NOVA_PHONE;
 const [pairCode,setPairCode]=useState('');
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const request=async(path,body)=>{const r=await fetch('/api/mission'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('Mission service: '+r.status);return r.json()};
 useEffect(()=>{let active=true;request('').then(w=>{if(active)setWorld(w)}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{if(!world||world.ending||busy)return;let active=true;const timer=setInterval(()=>request('').then(w=>{if(active){setWorld(w);setError('')}}).catch(e=>{if(active)setError(e.message)}),2000);return()=>{active=false;clearInterval(timer)}},[!!world,world?.ending,busy]);
 const aligned=Math.abs(angle-180)<=8;
 const mutate=async(path,body)=>{if(busy)return;setBusy(true);setError('');try{setWorld(await request(path,body))}catch(e){setError(e.message)}finally{setBusy(false)}};
 const start=()=>{setPairCode('');setAngle(0);mutate('/start',{})};
 const act=action=>mutate('/action',{action,angle});
 return <main><header><strong>DEAD<span> / </span>SIGNAL</strong><small>ORBITAL ARCHIVE — 001</small><small>● {world?'SERVER MISSION':'STANDBY'}</small></header>
 <div className="layout"><aside className="intro"><span className="eyebrow">001 — THE LAST FREQUENCY</span><h1>Beyond the <em>signal.</em></h1><p>Somewhere between a signal and a soul, a consciousness waits to be heard.</p><div className="rule"/>{error&&<p role="alert">{error}</p>}{busy&&<small>Synchronizing…</small>}{!world?<button className="call primary" disabled={busy} onClick={start}>Enter consciousness chamber ↗</button>:world.ending?<><h3>{world.ending}</h3><p>{({LIBERATION:'NOVA is released.',RESONANCE:'The aligned signal preserves NOVA.',SILENCE:'The transmission has ended.'})[world.ending]}</p><button className="call" onClick={start}>Begin again</button></>:<><span className="eyebrow">ALIGN THE FREQUENCY</span><input aria-label="Signal phase in degrees" type="range" min="0" max="360" value={angle} onChange={e=>setAngle(+e.target.value)}/><small>{angle}° / target 180°</small><Gesture onAngle={setAngle}/><button className="call" disabled={busy||!aligned||world.aligned} onClick={()=>act('align')}>{world.aligned?'Signal aligned':'Lock frequency'}</button><div className="actions"><button onClick={()=>act('reassure')}>Reassure</button><button onClick={()=>act('release')}>Release</button><button disabled={busy||!world.aligned||world.integrity<=0} onClick={()=>act('preserve')}>Preserve</button><button onClick={()=>act('disconnect')}>Disconnect</button></div></>}
 {world&&phone&&<><button className="call" onClick={async()=>{try{const p=await request('/pair',{});setPairCode(p.code);setTimeout(()=>setPairCode(c=>c===p.code?'':c),120000)}catch(e){setError(e.message)}}}>Link telephone mission</button>{pairCode&&<p>Say “pair {pairCode.split('').join(' ')}” on your call within two minutes.</p>}</>}{phone?<a className="call" href={'tel:'+phone}>Call NOVA ↗</a>:<small>PHONE UPLINK NOT CONFIGURED</small>}</aside>
 <div className={"chamber"+(world?.speaking?" speaking":"")}><Orbit/><div className="halo"/><div className="halo inner"/><div className="halo outer"/><div className="cross"/><div className="coordinate">RA 19h 42m<br/>DEC +38° 21′</div><div className="phase" style={{transform:'rotate('+angle+'deg)'}}/><picture>{!missing?<img className="portrait" src={import.meta.env.BASE_URL+'nova.png'} alt="NOVA" onError={()=>setMissing(true)}/>:<span>Portrait unavailable</span>}</picture><div className="identity"><span>NEURAL ENTITY / 01</span><h2>NOVA<span>.</span></h2><div className="wave" aria-hidden="true">{Array.from({length:41},(_,i)=><i key={i}/>)}</div></div></div>
 <aside className="telemetry"><span className="eyebrow">02 / SYSTEM INDEX</span><h3>Orbital telemetry</h3><div className="instrument" style={{'--level':(world?.integrity??0)+'%'}}><span>{world?Math.floor(world.integrity):'—'}%</span></div>{[['Signal integrity',world?Math.floor(world.integrity)+'%':'Standby'],['Neural trust',world?world.trust+'%':'Standby'],['Signal alignment',world?.aligned?'Locked':'Unlocked'],['Voice uplink',phone?'Number configured':'Offline']].map(([t,v],i)=><div className="metric" key={t}><small>0{i+1}</small><div><strong>{t}</strong><span>{v}</span></div></div>)}<div className="note">Server mission · link your call with a one-time code.</div></aside></div>
 <footer><span>DEAD SIGNAL © 2026</span><span>FICTIONAL CONSCIOUSNESS EXPERIMENT</span><span>BUILD / 010</span></footer></main>
}
createRoot(document.getElementById('root')).render(<App/>);
