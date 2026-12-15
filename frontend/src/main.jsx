import React from 'react';
import {createRoot} from 'react-dom/client';
import Nova from './Nova.jsx';
import './style.css';
function App(){return <main><Nova/><header>DEAD SIGNAL <span> / TRANSMISSION 001</span></header><section><p>THE LAST HUMAN FREQUENCY</p><h1>NOVA</h1><p>Consciousness chamber</p><small>Development build · Voice link offline</small></section></main>}
createRoot(document.getElementById('root')).render(<App/>);
