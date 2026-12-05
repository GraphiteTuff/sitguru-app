"use client";
import {useState} from "react";
export default function CreatorShare({url,title}:{url:string;title:string}){
 const [message,setMessage]=useState("");
 return <div><button type="button" onClick={async()=>{try{if(navigator.share){await navigator.share({title,url});}else{await navigator.clipboard.writeText(url);setMessage("Link copied.");}}catch{setMessage("Share this link: "+url);}}} className="rounded-full border border-white/60 px-4 py-2 text-sm font-bold !text-white">Share creator</button>{message&&<p role="status" className="mt-2 break-all text-xs !text-white">{message}</p>}</div>;
}
