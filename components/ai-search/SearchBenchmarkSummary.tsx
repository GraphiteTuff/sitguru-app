import type { AiSearchReport } from "@/lib/ai-search/server";
import { NATIONAL_MARKET, observationMarketName, type VisibilityCounts } from "@/lib/ai-search/model";

const showPercent=(count:number,total:number,complete:boolean)=>complete&&total>0?(100*count/total).toFixed(1)+"%":"—";
function measure(count:number,total:number,complete:boolean,label:string,color:string){
 return <div className="rounded-2xl p-4 text-slate-900" style={{background:color}}>
  <p className="text-xs font-black uppercase tracking-wide">{label}</p>
  <p className="mt-2 text-3xl font-black tabular-nums">{showPercent(count,total,complete)}</p>
  <p className="mt-1 text-xs font-semibold text-slate-700">{complete?total>0?count+" of "+total+" observed checks":"No eligible checks yet":"Data incomplete"}</p>
 </div>;
}
function resultRow(label:string,c:VisibilityCounts,complete:boolean){
 return <tr key={label} className="border-t border-slate-200 text-slate-900">
  <th scope="row" className="p-3 text-left font-semibold">{label}</th>
  <td className="p-3 text-right tabular-nums">{complete?c.checks:"—"}</td>
  <td className="p-3 text-right font-bold tabular-nums">{showPercent(c.mentions,c.checks,complete)}</td>
  <td className="p-3 text-right font-bold tabular-nums text-teal-800">{showPercent(c.first,c.firstKnown,complete)}{complete&&c.firstKnown>0&&<span className="block text-[11px] font-normal text-slate-600">{c.first}/{c.firstKnown}</span>}</td>
  <td className="p-3 text-right font-bold tabular-nums text-indigo-800">{showPercent(c.citations,c.citationKnown,complete)}{complete&&c.citationKnown>0&&<span className="block text-[11px] font-normal text-slate-600">{c.citations}/{c.citationKnown}</span>}</td>
 </tr>;
}
function resultsTable(label:string,rows:React.ReactNode){
 return <div className="mt-3 max-h-[480px] overflow-auto rounded-xl border border-slate-200"><table aria-label={label} className="w-full min-w-[560px] text-sm"><thead className="sticky top-0 bg-slate-100 text-xs text-slate-700"><tr><th scope="col" className="p-3 text-left">Query / market</th><th scope="col" className="p-3 text-right">Checks</th><th scope="col" className="p-3 text-right">Mentions</th><th scope="col" className="p-3 text-right">First recommendation</th><th scope="col" className="p-3 text-right">Website cited</th></tr></thead><tbody>{rows}</tbody></table></div>;
}
export default function SearchBenchmarkSummary({visibility,complete}:{visibility:AiSearchReport["visibility"];complete:boolean}){
 const c=visibility.chatgpt;
 const national=visibility.markets.find(m=>m.location===NATIONAL_MARKET);
 return <section className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm sm:p-6" aria-label="ChatGPT recommendation benchmark">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-black">ChatGPT recommendation benchmark</h2><p className="mt-1 text-sm text-slate-600">Measure how often SitGuru appears and leads in repeatable observed queries across local and national markets, not a universal ChatGPT rank.</p></div><a href="#ai-search-check" className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-bold text-teal-900">Record a check</a></div>
  <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
   {measure(c.mentions,c.checks,complete,"Mention rate","#DBEAFE")}
   {measure(c.first,c.firstKnown,complete,"First recommendation rate","#CCFBF1")}
   {measure(c.citations,c.citationKnown,complete,"Website citation rate","#EDE9FE")}
   <div className="rounded-2xl bg-amber-50 p-4"><p className="text-xs font-black uppercase tracking-wide">National checks</p><p className="mt-2 text-3xl font-black tabular-nums">{complete?national?.checks??0:"—"}</p><p className="mt-1 text-xs text-slate-700">Five unbranded US benchmark queries</p></div>
  </div>
  <p className="mt-3 text-xs leading-5 text-slate-600">First recommendation rate excludes legacy checks and checks with unclear recommendation order; website citation rate excludes checks where citation status was not recorded. A source link is not a recommendation. Results vary with time, prompt, location and personalization.</p>
  <h3 className="mt-5 font-black">National benchmark queries · ChatGPT</h3>
  {resultsTable("National ChatGPT query benchmark",visibility.national.map(q=>resultRow(q.label,q,complete)))}
  <h3 className="mt-5 font-black">Geographic performance · ChatGPT</h3>
  <p className="mt-1 text-xs text-slate-600">Markets with recorded checks, ordered by sample size rather than rank.</p>
  {visibility.markets.some(m=>m.location!==NATIONAL_MARKET)?resultsTable("Local ChatGPT visibility by market",visibility.markets.filter(m=>m.location!==NATIONAL_MARKET).map(m=>resultRow(observationMarketName(m.location),m,complete))):<p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">No geographic ChatGPT checks recorded in this period.</p>}
 </section>;
}
