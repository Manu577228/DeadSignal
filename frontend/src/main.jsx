import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
function App(){
 const [missing,setMissing]=useState(false);
 const phone=import.meta.env.VITE_NOVA_PHONE;
 return <main><header><strong>DEAD<span> / </span>SIGNAL</strong><small>ORBITAL ARCHIVE — 001</small></header>
 <div className="chamber"><div className="halo"/><div className="halo inner"/><div className="stars"/>
 {!missing?<img className="portrait" src={import.meta.env.BASE_URL+'nova.webp'} alt="NOVA" onError={()=>setMissing(true)}/>:<div className="missing">PORTRAIT ASSET PENDING</div>}
 <div className="scan"/></div>
 <aside><span className="eyebrow">01 / CONSCIOUSNESS</span><h1>NOVA<span>.</span></h1><p>Somewhere between a signal and a soul.</p><div className="rule"/><small>EXPERIMENTAL VOICE INTERFACE</small></aside>
 <section className="transmission"><div className="wave" aria-hidden="true">{Array.from({length:27},(_,i)=><i key={i} style={{'--i':i}}/>)}</div>{phone?<a className="call" href={'tel:'+phone}>Initiate transmission ↗</a>:<button className="call" disabled>Transmission unavailable</button>}<small>{phone?'Telephone connection':'Voice number not configured'}</small></section>
 <footer><span>DEVELOPMENT BUILD</span><span>DEAD SIGNAL / 001</span></footer></main>
}
createRoot(document.getElementById('root')).render(<App/>);
