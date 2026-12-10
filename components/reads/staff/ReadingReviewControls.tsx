"use client";
import {useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import {moderateReadingSuggestion} from "@/app/reads/suggestion-actions";
export default function ReadingReviewControls({id,status}:{id:string;status:"submitted"|"published"|"declined"}){
 const router=useRouter();const [pending,startTransition]=useTransition();const [message,setMessage]=useState("");
 function change(next:"published"|"declined"){
  startTransition(async()=>{setMessage("");try{const r=await moderateReadingSuggestion(id,next);setMessage(r.message);if(r.ok)router.refresh();}catch{setMessage("Unable to update. Try again.");}});
 }
 return <div className="space-y-2"><div className="flex flex-wrap gap-2">{status==="submitted"&&<button disabled={pending} type="button" onClick={()=>change("published")} className="rounded-full bg-violet-700 px-4 py-2 text-sm font-bold !text-white disabled:opacity-60">Approve &amp; publish</button>}{status!=="declined"&&<button disabled={pending} type="button" onClick={()=>change("declined")} className="rounded-full border border-rose-200 bg-white px-4 py-2 text-sm font-bold !text-rose-800 disabled:opacity-60">{status==="published"?"Withdraw":"Decline"}</button>}</div>{message&&<p role="status" className="text-sm !text-slate-700">{message}</p>}</div>;
}
