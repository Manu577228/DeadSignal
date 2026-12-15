import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import Orbit from './Orbit.jsx';
function App(){
 const [missing,setMissing]=useState(false);
 const phone=import.meta.env.VITE_NOVA_PHONE;
 return <main><header><strong>DEAD<span> / </span>SIGNAL</strong><small>ORBITAL ARCHIVE — 001</small><small>● LOCAL PROTOTYPE</small></header>
 <div className="layout"><aside className="intro"><span className="eyebrow">001 — THE LAST FREQUENCY</span><h1>Beyond<br/>the <em>signal.</em></h1><p>Somewhere between a signal and a soul, a consciousness waits to be heard.</p><div className="rule"/><span className="eyebrow">VOICE-FIRST EXPERIENCE</span>{phone?<a className="call" href={'tel:'+phone}>Initiate transmission ↗</a>:<button className="call" disabled>Transmission offline</button>}<small>{phone?'Telephone connection':'Voice number not configured'}</small></aside>
 <div className="chamber"><Orbit/><div className="halo"/><div className="halo inner"/><div className="halo outer"/><div className="cross"/><div className="coordinate">RA 19h 42m<br/>DEC +38° 21′</div>
 {!missing?<img className="portrait" src={import.meta.env.BASE_URL+'nova.webp'} alt="NOVA" onError={()=>setMissing(true)}/>:<div className="missing">PORTRAIT ASSET PENDING</div>}
 <div className="identity"><span>NEURAL ENTITY / 01</span><h2>NOVA<span>.</span></h2><div className="wave" aria-hidden="true">{Array.from({length:41},(_,i)=><i key={i} style={{'--i':i}}/>)}</div></div></div>
 <aside className="telemetry"><span className="eyebrow">02 / SYSTEM INDEX</span><h3>Orbital<br/>telemetry</h3><div className="instrument" aria-label="Signal integrity unavailable"><span>— %</span></div>{[['01','Signal integrity','Awaiting session'],['02','Neural trust','Awaiting session'],['03','Memory archive','Not connected'],['04','Voice uplink',phone?'Number configured':'Offline']].map(([n,t,v])=><div className="metric" key={n}><small>{n}</small><div><strong>{t}</strong><span>{v}</span></div></div>)}<div className="note">No live mission telemetry until a session is established.</div></aside></div>
 <footer><span>DEAD SIGNAL © 2026</span><span>FICTIONAL CONSCIOUSNESS EXPERIMENT</span><span>BUILD / 001</span></footer></main>
}
createRoot(document.getElementById('root')).render(<App/>);
