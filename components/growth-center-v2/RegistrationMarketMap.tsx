"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { REGISTRATION_TYPES, REGISTRATION_STYLE, type RegistrationMapPoint } from "@/lib/growth-center-v2/registration-intelligence";

export default function RegistrationMarketMap({points,onSelect}:{points:RegistrationMapPoint[];onSelect:(point:RegistrationMapPoint)=>void}){
  const host=useRef<HTMLDivElement>(null);
  const mapRef=useRef<L.Map|null>(null);
  const previousBounds=useRef("");
  useEffect(()=>{
    if(!host.current) return;
    const map=L.map(host.current,{center:[39,-98],zoom:4,minZoom:3,maxZoom:14,scrollWheelZoom:true,touchZoom:true,dragging:true,doubleClickZoom:true,boxZoom:true,keyboard:true,zoomControl:true});
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:19,
    }).addTo(map);
    mapRef.current=map;
    const observer=new ResizeObserver(()=>map.invalidateSize({animate:false}));
    observer.observe(host.current);
    return ()=>{observer.disconnect();map.remove();mapRef.current=null;previousBounds.current="";};
  },[]);
  useEffect(()=>{
    const map=mapRef.current;
    if(!map) return;
    const layer=L.layerGroup().addTo(map);
    for(const p of points){
      // Pie segments show the four member roles. All coordinates are public market centers.
      let start=0;
      const segments=REGISTRATION_TYPES.flatMap(t=>{
        const n=p.counts[t];if(!n) return [];
        const from=start;start+=n/p.total*100;
        return [REGISTRATION_STYLE[t].color+" "+from+"% "+start+"%"];
      });
      const size=Math.min(56,28+Math.sqrt(p.total)*6);
      const graphic=document.createElement("div");
      Object.assign(graphic.style,{width:size+"px",height:size+"px",borderRadius:"50%",background:"conic-gradient("+segments.join(",")+")",border:"2px solid white",boxShadow:"0 2px 7px #0004",display:"grid",placeItems:"center"});
      const center=document.createElement("span");
      Object.assign(center.style,{background:"white",color:"#17634B",fontWeight:"800",fontSize:"12px",borderRadius:"50%",width:"65%",height:"65%",display:"grid",placeItems:"center"});
      center.textContent=String(p.total);graphic.append(center);
      const marker=L.marker([p.latitude,p.longitude],{title:p.label+" · "+p.total+" registrations",keyboard:true,icon:L.divIcon({className:"sitguru-growth-marker",html:graphic,iconSize:[size,size],iconAnchor:[size/2,size/2]})});
      const popup=document.createElement("div");
      const title=document.createElement("strong");title.textContent=p.label;popup.append(title);
      for(const t of REGISTRATION_TYPES){
        const line=document.createElement("div");line.textContent=REGISTRATION_STYLE[t].label+": "+p.counts[t];popup.append(line);
      }
      const button=document.createElement("button");button.type="button";button.textContent="Explore this market";button.style.cssText="color:#17634B;font-weight:700;text-decoration:underline;margin-top:8px";
      button.addEventListener("click",()=>onSelect(p));popup.append(button);
      marker.bindPopup(popup).addTo(layer);
    }
    // Refresh counts without resetting the user's selected viewport every 90 seconds.
    const boundsKey=points.map(p=>p.latitude+","+p.longitude).sort().join("|");
    if(previousBounds.current!==boundsKey){
      previousBounds.current=boundsKey;
      if(points.length) map.fitBounds(L.latLngBounds(points.map(p=>[p.latitude,p.longitude] as [number,number])).pad(.15),{maxZoom:10});
      else map.setView([39,-98],4);
    }
    return ()=>{layer.remove();};
  },[points,onSelect]);
  return <div className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-600">Scroll or pinch to zoom · drag to move · + / − controls</p><button type="button" className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-emerald-800" onClick={()=>{const map=mapRef.current;if(!map)return;if(points.length)map.fitBounds(L.latLngBounds(points.map(p=>[p.latitude,p.longitude] as [number,number])).pad(.15),{maxZoom:10});else map.setView([39,-98],4);}}>Reset map view</button></div><div ref={host} role="region" aria-label="Map of registrations grouped at public city or ZIP centers. Market counts are also available in the table." className="relative z-0 h-[340px] w-full touch-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-[420px]"/></div>;
}
