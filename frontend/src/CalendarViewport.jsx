import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {clampZoom,calendarTypeSize,zoomScroll} from './calendarZoom.js';
export function CalendarViewport({children,weeks}){
 const viewport=useRef(null),zoomRef=useRef(1),pinch=useRef(null),pending=useRef(null),mouse=useRef(null),suppress=useRef(false);
 const [zoom,setZoom]=useState(1),[size,setSize]=useState({width:700,height:500,mobile:false});
 function changeZoom(next,x,y){const el=viewport.current;if(!el)return;next=clampZoom(next);const old=zoomRef.current;if(next===old)return;pending.current={left:zoomScroll(el.scrollLeft,x??el.clientWidth/2,old,next),top:zoomScroll(el.scrollTop,y??el.clientHeight/2,old,next)};zoomRef.current=next;setZoom(next);}
 useLayoutEffect(()=>{if(pending.current&&viewport.current){viewport.current.scrollLeft=pending.current.left;viewport.current.scrollTop=pending.current.top;pending.current=null;}},[zoom]);
 useEffect(()=>{const el=viewport.current;const resize=()=>setSize({width:el.clientWidth,height:el.clientHeight,mobile:window.matchMedia('(max-width:700px)').matches});const observer=new ResizeObserver(resize);observer.observe(el);resize();return()=>observer.disconnect();},[]);
 useEffect(()=>{
  const el=viewport.current;
  const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
  const start=e=>{suppress.current=false;if(e.touches.length===2){e.preventDefault();pinch.current={distance:distance(e.touches),zoom:zoomRef.current};suppress.current=true;}};
  const move=e=>{if(e.touches.length!==2)return;e.preventDefault();suppress.current=true;if(!pinch.current){pinch.current={distance:distance(e.touches),zoom:zoomRef.current};return;}const rect=el.getBoundingClientRect();changeZoom(pinch.current.zoom*distance(e.touches)/Math.max(1,pinch.current.distance),(e.touches[0].clientX+e.touches[1].clientX)/2-rect.left,(e.touches[0].clientY+e.touches[1].clientY)/2-rect.top);};
  const end=()=>{pinch.current=null;};
  el.addEventListener('touchstart',start,{passive:false});el.addEventListener('touchmove',move,{passive:false});el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
  return()=>{el.removeEventListener('touchstart',start);el.removeEventListener('touchmove',move);el.removeEventListener('touchend',end);el.removeEventListener('touchcancel',end);};
 },[]);
 const height=Math.max(size.height,size.mobile?weeks*112+30:0)*zoom;
 return <><div className="calendar-zoom-bar" role="group" aria-label="Calendar zoom"><button type="button" aria-label="Zoom out calendar" disabled={zoom<=1} onClick={()=>changeZoom(zoom-.25)}>−</button><button type="button" aria-label="Reset calendar zoom" onClick={()=>{changeZoom(1,0,0);pending.current={left:0,top:0};viewport.current.scrollTo({left:0,top:0});}}>Reset</button><output aria-live="polite">{Math.round(zoom*100)}%</output><button type="button" aria-label="Zoom in calendar" disabled={zoom>=3} onClick={()=>changeZoom(zoom+.25)}>+</button></div>
 <div ref={viewport} className="calendar-viewport" tabIndex={0} aria-label="Calendar grid. Pinch to zoom; scroll or drag to pan." onClickCapture={e=>{if(suppress.current){e.preventDefault();e.stopPropagation();suppress.current=false;}}}
 onPointerDown={e=>{if(e.pointerType!=='mouse'||e.button!==0)return;suppress.current=false;mouse.current={id:e.pointerId,x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop,moved:false};}}
 onPointerMove={e=>{const d=mouse.current;if(!d||d.id!==e.pointerId)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6){d.moved=true;suppress.current=true;e.currentTarget.setPointerCapture(e.pointerId);}if(d.moved){e.preventDefault();e.currentTarget.scrollLeft=d.left+d.x-e.clientX;e.currentTarget.scrollTop=d.top+d.y-e.clientY;}}}
 onPointerUp={()=>{mouse.current=null;}} onPointerCancel={()=>{mouse.current=null;suppress.current=true;}} onLostPointerCapture={()=>{mouse.current=null;}}>
 <div className="calendar-zoom-surface" style={{width:`${zoom*100}%`,height, '--calendar-text-size':`${calendarTypeSize(size.width,zoom)}px`,'--calendar-date-size':`${Math.min(24,18+4*(zoom-1))}px`}}>{children}</div>
 </div></>;
}
