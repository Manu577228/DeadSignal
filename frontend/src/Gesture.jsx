import React,{useRef,useEffect,useState} from 'react';
import {FilesetResolver,HandLandmarker} from '@mediapipe/tasks-vision';
export default function Gesture({onAngle}){
 const video=useRef(null),callback=useRef(onAngle);callback.current=onAngle;
 const [enabled,setEnabled]=useState(false),[status,setStatus]=useState('');
 useEffect(()=>{if(!enabled)return;let stopped=false,stream,model,frame;
 async function start(){try{
 setStatus('Loading hand tracker…');
 const vision=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
 model=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:1});
 if(stopped){model.close();return}
 stream=await navigator.mediaDevices.getUserMedia({video:{width:320,height:240},audio:false});
 if(stopped){stream.getTracks().forEach(t=>t.stop());return}
 video.current.srcObject=stream;await video.current.play();if(stopped)return;
 let last=-1;
 function tick(){if(stopped)return;const v=video.current;if(v&&v.readyState>=2&&v.currentTime!==last){last=v.currentTime;const hand=model.detectForVideo(v,performance.now()).landmarks[0];if(hand){callback.current(Math.round(Math.max(0,Math.min(360,(1-hand[8].x)*360))));setStatus('Hand detected · move horizontally')}else setStatus('Show your index finger');}frame=requestAnimationFrame(tick)}
 tick();
 }catch(e){if(!stopped){setStatus('Camera or tracker unavailable. Use the slider.');setEnabled(false)}}}
 start();return()=>{stopped=true;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());model?.close()};
 },[enabled]);
 return <div><button className="call" onClick={()=>setEnabled(v=>!v)}>{enabled?'Stop hand tracking':'Enable hand tracking'}</button>{enabled&&<video ref={video} muted playsInline style={{width:'100%',maxWidth:160,transform:'scaleX(-1)',borderRadius:8}}/>}<small role="status">{status}</small></div>
}
