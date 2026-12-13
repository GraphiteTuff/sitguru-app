"use client";

import Link from "next/link";
import { ArrowUpRight, BarChart3, CircleAlert, PieChart, Waves } from "lucide-react";
import { useState, type ReactNode } from "react";

export type VisualPoint = {label:string;value:number};
export type FinancialVisuals = {
  bankMonths:{month:string;credits:number;debits:number;net:number;transactions:number}[];
  bankExpenses:VisualPoint[];bankExpenseCredits:number;bankBalances:VisualPoint[];
  bankReview:VisualPoint[];bankLoadedCount:number;bankRangeStart:string|null;bankRangeEnd:string|null;bankTruncated:boolean;
  manualExpenses:VisualPoint[];manualBalanceLines:VisualPoint[];
  staffPaidByCategory:VisualPoint[];staffPaidWithoutDate:number;staffSourceAvailable:boolean;staffTruncated:boolean;
  payoutCounts:VisualPoint[];commissionCounts:VisualPoint[];paymentStatuses:VisualPoint[];stripeStatuses:VisualPoint[];sourceChecks:VisualPoint[];
};
type ChartSource = "all"|"bank"|"processor"|"staff"|"ledger"|"marketplace"|"controls";
const sourceOptions:[ChartSource,string][]=[["all","All sources"],["bank","NFCU / Plaid"],["processor","Payment records"],["staff","HR payments"],["ledger","Manual ledger"],["marketplace","Payouts & rewards"],["controls","Review & health"]];
const palette=["#2563eb","#0d9488","#8b5cf6","#ea580c","#db2777","#16a34a","#64748b","#0891b2","#a855f7"];
const money=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n);
const num=(n:number)=>n.toLocaleString("en-US");
const fmt=(n:number,unit:"money"|"count")=>unit==="money"?money(n):num(n);
const readable=(label:string)=>label.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
const statusColor=(label:string,index:number)=>{
 const v=label.toLowerCase();
 if(["paid","completed","complete","succeeded","reviewed","connected","clear"].includes(v))return "#16a34a";
 if(["needs review","pending","pending posting","queued","ready","approval_pending"].includes(v))return "#ea580c";
 if(["failed","unavailable","cancelled","canceled","rejected","disputed"].includes(v))return "#e11d48";
 if(["processing","auto-categorized"].includes(v))return "#2563eb";
 if(["excluded","unknown","posting status unknown"].includes(v))return "#64748b";
 return palette[index%palette.length];
};

function ChartCard({title,subtitle,href,children,tone="blue",icon="chart"}:{title:string;subtitle:string;href:string;children:ReactNode;tone?:"blue"|"teal"|"violet"|"orange"|"rose"|"green";icon?:"chart"|"pie"|"flow"}){
 const colors={blue:"bg-blue-50 text-blue-700",teal:"bg-teal-50 text-teal-700",violet:"bg-violet-50 text-violet-700",orange:"bg-orange-50 text-orange-700",rose:"bg-rose-50 text-rose-700",green:"bg-emerald-50 text-emerald-700"};
 const Icon=icon==="pie"?PieChart:icon==="flow"?Waves:BarChart3;
 return <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
  <div className="flex items-start justify-between gap-2"><div className="flex min-w-0 items-start gap-2"><span className={"shrink-0 rounded-xl p-2 "+colors[tone]}><Icon size={19} aria-hidden="true"/></span><div className="min-w-0"><h3 className="text-sm font-black leading-tight text-[#0F2744] sm:text-base">{title}</h3><p className="mt-1 text-[11px] leading-4 text-slate-600">{subtitle}</p></div></div><Link href={href} aria-label={"Open "+title+" details"} className="shrink-0 rounded-lg bg-slate-50 p-2 text-blue-700 hover:bg-blue-100"><ArrowUpRight size={16}/></Link></div>
  <div className="mt-4">{children}</div>
 </section>;
}
function Empty({text="No recorded activity in this selection."}:{text?:string}){return <div className="flex min-h-28 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600">{text}</div>;}

function Ring({points,unit="count",pie=false,status=false}:{points:VisualPoint[];unit?:"money"|"count";pie?:boolean;status?:boolean}){
 const valid=points.filter(p=>Number.isFinite(p.value)&&p.value>0);
 const total=valid.reduce((a,p)=>a+p.value,0);
 const [selected,setSelected]=useState<string|null>(null);
 if(!total)return <Empty/>;
 const visible=valid.length>8?[...valid.slice(0,7),{label:"Other",value:valid.slice(7).reduce((a,p)=>a+p.value,0)}]:valid;
 const stops=visible.map((point,i)=>{const from=visible.slice(0,i).reduce((sum,p)=>sum+p.value/total*100,0);const to=from+point.value/total*100;const color=status?statusColor(point.label,i):palette[i%palette.length];return {point,color,from,to};});
 const chosen=stops.find(x=>x.point.label===selected);
 return <div className="flex flex-wrap items-center justify-center gap-4">
  <div className="relative h-32 w-32 shrink-0 rounded-full sm:h-36 sm:w-36" role="img" aria-label={stops.map(x=>readable(x.point.label)+": "+fmt(x.point.value,unit)).join("; ")} style={{background:"conic-gradient("+stops.map(x=>x.color+" "+x.from+"% "+x.to+"%").join(",")+")"}}>
   {!pie&&<div className="absolute inset-[18%] flex flex-col items-center justify-center rounded-full bg-white p-1 text-center shadow-inner"><span className="max-w-full break-all text-base font-black tabular-nums text-[#0F2744] sm:text-lg">{fmt(chosen?.point.value??total,unit)}</span><span className="max-w-full text-[10px] leading-tight text-slate-600">{chosen?readable(chosen.point.label):"Total"}</span></div>}
  </div>
  <div className="min-w-[135px] flex-1 space-y-1">{stops.map(x=><button key={x.point.label} type="button" onClick={()=>setSelected(current=>current===x.point.label?null:x.point.label)} aria-pressed={selected===x.point.label} className={"flex w-full items-start gap-2 rounded-lg p-1.5 text-left text-xs "+(selected===x.point.label?"bg-blue-50 ring-1 ring-blue-200":"hover:bg-slate-50")}><span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{background:x.color}}/><span className="min-w-0 flex-1 break-words text-slate-700">{readable(x.point.label)}</span><span className="shrink-0 text-right font-bold tabular-nums text-[#0F2744]">{fmt(x.point.value,unit)}<span className="block text-[10px] font-normal text-slate-500">{(x.point.value/total*100).toFixed(0)}%</span></span></button>)}</div>
 </div>;
}

function RankedBars({points,unit="money"}:{points:VisualPoint[];unit?:"money"|"count"}){
 const [expanded,setExpanded]=useState(false);
 if(!points.length)return <Empty/>;
 const max=Math.max(1,...points.map(p=>Math.abs(p.value)));
 return <div className="space-y-2.5">{(expanded?points:points.slice(0,6)).map((p,i)=><div key={p.label}><div className="flex items-start justify-between gap-2 text-xs"><span className="min-w-0 break-words font-medium text-slate-700">{readable(p.label)}</span><strong className="shrink-0 tabular-nums text-[#0F2744]">{fmt(p.value,unit)}</strong></div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><div className="h-full rounded-full" style={{width:Math.abs(p.value)/max*100+"%",background:p.value<0?"#e11d48":palette[i%palette.length]}}/></div></div>)}{points.length>6&&<button type="button" onClick={()=>setExpanded(v=>!v)} className="text-xs font-bold text-blue-700">{expanded?"Show top 6":"Show all "+points.length+" categories"}</button>}</div>;
}

function MonthlyBars({months,mode="cash"}:{months:FinancialVisuals["bankMonths"];mode?:"cash"|"volume"}){
 const [picked,setPicked]=useState<string|null>(null);
 if(!months.length)return <Empty/>;
 const shown=months.slice(-12),max=Math.max(1,...shown.flatMap(m=>mode==="cash"?[m.credits,m.debits]:[m.transactions]));
 const selected=shown.find(m=>m.month===picked)||shown.at(-1)!;
 return <><div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600">{mode==="cash"?<><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-teal-500"/>Credits</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-rose-500"/>Debits</span></>:<span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-violet-500"/>Posted transactions</span>}</div>
 <div className="mt-3 overflow-x-auto"><div className="flex min-h-36 min-w-[240px] items-end gap-1.5 border-b border-slate-200 px-1">{shown.map(m=><button type="button" key={m.month} onClick={()=>setPicked(m.month)} aria-pressed={selected.month===m.month} aria-label={m.month+(mode==="cash"?", credits "+money(m.credits)+", debits "+money(m.debits):", "+num(m.transactions)+" transactions")} className={"flex min-w-[26px] flex-1 flex-col items-center rounded-md p-1 focus-visible:outline focus-visible:outline-blue-600 "+(selected.month===m.month?"bg-blue-50":"hover:bg-slate-50")}><div className="flex h-28 w-full items-end justify-center gap-1">{mode==="cash"?<><span className="w-[40%] rounded-t bg-teal-500" style={{height:m.credits/max*100+"%"}}/><span className="w-[40%] rounded-t bg-rose-500" style={{height:m.debits/max*100+"%"}}/></>:<span className="w-[65%] rounded-t bg-violet-500" style={{height:m.transactions/max*100+"%"}}/>}</div><span className="mt-2 text-[9px] font-medium text-slate-600">{m.month.slice(5)}/{m.month.slice(2,4)}</span></button>)}</div></div>
 <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs"><p className="font-bold text-[#0F2744]">{selected.month}</p>{mode==="cash"?<div className="mt-1 grid grid-cols-3 gap-2 text-slate-600"><span>In<strong className="block break-all text-teal-700">{money(selected.credits)}</strong></span><span>Out<strong className="block break-all text-rose-700">{money(selected.debits)}</strong></span><span>Net<strong className="block break-all text-blue-800">{money(selected.net)}</strong></span></div>:<strong className="text-violet-800">{num(selected.transactions)} posted</strong>}</div>
 {months.length>12&&<p className="mt-2 text-[10px] text-slate-500">Latest 12 months with recorded activity shown.</p>}</>;
}

function Waterfall({credits,debits}:{credits:number;debits:number}){
 const net=credits-debits;
 const max=Math.max(1,credits,debits,Math.abs(net)),min=Math.min(0,net);
 const range=max-min;
 const y=(v:number)=>12+(max-v)/range*110;
 const bar=(x:number,a:number,b:number,color:string)=><rect x={x} y={Math.min(y(a),y(b))} width="50" height={Math.abs(y(a)-y(b))} rx="3" fill={color}/>;
 return <><svg viewBox="0 0 290 150" className="h-auto w-full" role="img" aria-label={"Posted credits "+money(credits)+", debits "+money(debits)+", net "+money(net)}><line x1="8" x2="282" y1={y(0)} y2={y(0)} stroke="#94a3b8" strokeDasharray="3 3"/>{bar(24,0,credits,"#0d9488")}{bar(120,credits,net,"#e11d48")}{bar(216,0,net,net<0?"#db2777":"#2563eb")}<line x1="74" x2="120" y1={y(credits)} y2={y(credits)} stroke="#94a3b8" strokeDasharray="3 3"/><line x1="170" x2="216" y1={y(net)} y2={y(net)} stroke="#94a3b8" strokeDasharray="3 3"/></svg><div className="grid grid-cols-3 gap-1 text-center text-xs"><div className="rounded-lg bg-teal-50 p-2"><p>Credits</p><strong className="block break-all text-teal-800">{money(credits)}</strong></div><div className="rounded-lg bg-rose-50 p-2"><p>Debits</p><strong className="block break-all text-rose-800">{money(-debits)}</strong></div><div className="rounded-lg bg-blue-50 p-2"><p>Net</p><strong className="block break-all text-blue-800">{money(net)}</strong></div></div></>;
}

export default function FinancialVisualGallery({data,period,bankReady,sourceHealth,segment,credits,debits,trust,growth}:{data:FinancialVisuals;period:string;bankReady:boolean;sourceHealth:{table:string;ok:boolean}[];segment:string;credits:number;debits:number;trust:{revenue:number;outstanding:number}|null;growth:{marketing:number;rewards:number;liability:number;attributed:number}|null}){
 const [source,setSource]=useState<ChartSource>("all");
 const [status,setStatus]=useState<"all"|"attention">("all");
 const good=(table:string)=>sourceHealth.some(s=>s.table===table&&s.ok);
 const show=(group:ChartSource)=>source==="all"||source===group;
 const matchesSegment=(keys:string[])=>segment==="all"||keys.includes(segment);
 const bank=show("bank")&&matchesSegment(["banking","payouts"]);
 const marketplace=show("marketplace")&&matchesSegment(["gurus","partners","payouts","growth"]);
 const processor=show("processor")&&matchesSegment(["bookings","customers","payouts","banking"]);
 const staff=show("staff")&&matchesSegment(["gurus","payouts","banking"]);
 const ledger=show("ledger")&&matchesSegment(["banking","payouts"]);
 const controls=show("controls");
 const reviewPoints=status==="all"?data.bankReview:data.bankReview.filter(p=>["Needs review","Pending posting","Posting status unknown"].includes(p.label));
 const statusPoints=(points:VisualPoint[])=>status==="all"?points:points.filter(p=>!["paid","complete","completed","succeeded","reviewed","connected"].includes(p.label.toLowerCase()));
 const warn=data.bankTruncated?" · loaded subset only":"";
 return <section id="financial-visuals" className="min-w-0 space-y-3 rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50/70 via-white to-violet-50/50 p-3 shadow-sm sm:p-5">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-widest text-violet-700">Visual analytics</p><h2 className="mt-1 text-xl font-black text-[#0F2744]">Financial intelligence</h2><p className="mt-1 text-xs text-slate-600">{period} · USD · source-specific records</p></div><div className="flex flex-wrap gap-2"><label className="text-xs font-bold text-slate-600"><span className="sr-only">Chart source</span><select value={source} onChange={e=>setSource(e.target.value as ChartSource)} className="min-h-10 rounded-xl border border-blue-200 bg-white px-2.5 text-xs text-slate-800">{sourceOptions.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label className="text-xs font-bold text-slate-600"><span className="sr-only">Status selection</span><select value={status} onChange={e=>setStatus(e.target.value as "all"|"attention")} className="min-h-10 rounded-xl border border-violet-200 bg-white px-2.5 text-xs text-slate-800"><option value="all">All statuses</option><option value="attention">Open / other statuses</option></select></label></div></div>
  <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
  {bank&&<><ChartCard title="Monthly cash movement" subtitle={"Posted bank entries"+warn} href="/admin/financials/cash-flow" tone="teal">{bankReady?<MonthlyBars months={data.bankMonths}/>:<Empty text="Bank source unavailable."/>}</ChartCard>
  <ChartCard title="Cash movement waterfall" subtitle="Credits less debits · includes transfers" href="/admin/financials/cash-flow" icon="flow" tone="teal">{bankReady&&data.bankLoadedCount>0?<Waterfall credits={credits} debits={debits}/>:<Empty text="No verified loaded bank movement."/>}</ChartCard>
  <ChartCard title="Bank expense mix" subtitle={"Categorized posted debits · gross spend"+warn} href="/admin/financials/profit-loss" icon="pie" tone="violet">{bankReady?<><Ring points={data.bankExpenses} unit="money"/><p className="mt-2 text-[11px] text-slate-600">Separate expense credits: {money(data.bankExpenseCredits)}</p></>:<Empty text="Bank source unavailable."/>}</ChartCard>
  <ChartCard title="Checking & savings" subtitle="Stored current balances · not a historical chart" href="/admin/financials/plaid" icon="pie">{bankReady&&data.bankBalances.length?(data.bankBalances.some(p=>p.value<0)?<RankedBars points={data.bankBalances}/>:<Ring points={data.bankBalances} unit="money" pie/>):<Empty text="Balance unavailable."/>}</ChartCard>
  <ChartCard title="Transaction volume" subtitle={"Posted transactions by recorded month"+warn} href="/admin/financials/plaid" tone="violet">{bankReady?<MonthlyBars months={data.bankMonths} mode="volume"/>:<Empty text="Bank source unavailable."/>}</ChartCard>
  <ChartCard title="Top expense categories" subtitle={"Categorized bank debits"+warn} href="/admin/financials/vendors" tone="orange">{bankReady?<RankedBars points={data.bankExpenses}/>:<Empty text="Bank source unavailable."/>}</ChartCard></>}
  {marketplace&&<><ChartCard title="Guru payout status" subtitle="Loaded record counts · not dollars" href="/admin/financials/payouts" icon="pie" tone="violet">{good("guru_payouts")||good("payouts")?<Ring points={statusPoints(data.payoutCounts)} status/>:<Empty text="Payout sources unavailable."/>}</ChartCard>
  <ChartCard title="Partner commission status" subtitle="Loaded record counts · not dollars" href="/admin/financials/commissions" icon="pie" tone="teal">{good("commissions")||good("partner_commissions")?<Ring points={statusPoints(data.commissionCounts)} status/>:<Empty text="Commission sources unavailable."/>}</ChartCard>
  <ChartCard title="Marketing & referrals" subtitle="Independent feed · all available dates" href="/admin/financials/reports" tone="rose">{growth?<RankedBars points={[{label:"Marketing expense",value:growth.marketing},{label:"Issued rewards",value:growth.rewards},{label:"Pending reward liability",value:growth.liability},{label:"Attributed revenue",value:growth.attributed}]}/>:<Empty text="Growth feed unavailable."/>}</ChartCard></>}
  {processor&&<><ChartCard title="Payment status" subtitle="Payment-record counts" href="/admin/financials/payment-gateway" icon="pie">{good("payments")?<Ring points={statusPoints(data.paymentStatuses)} status pie/>:<Empty text="Payment records unavailable."/>}</ChartCard>
  <ChartCard title="Processor record status" subtitle="Stripe source rows · may overlap payment records" href="/admin/financials/payment-gateway" tone="violet">{good("stripe_transactions")||good("stripe_balance_transactions")?<RankedBars points={statusPoints(data.stripeStatuses)} unit="count"/>:<Empty text="Processor records unavailable."/>}</ChartCard></>}
  {staff&&<ChartCard title="Staff & contractor payments" subtitle={"HR-recorded paid USD · by paid date"+(data.staffTruncated?" · loaded subset":"")} href="/admin/hr/people/payments" icon="pie" tone="violet">{data.staffSourceAvailable?<><RankedBars points={data.staffPaidByCategory}/><p className="mt-2 text-[11px] text-slate-600">{data.staffPaidWithoutDate} loaded paid records missing a paid date. Not added to bank spend.</p></>:<Empty text="HR payment source unavailable."/>}</ChartCard>}
  {ledger&&<><ChartCard title="Manual expense records" subtitle="Separate ledger · possible bank overlap" href="/admin/financials/profit-loss" tone="orange">{good("expense_ledger")?<RankedBars points={data.manualExpenses}/>:<Empty text="Manual expense source unavailable."/>}</ChartCard>
  <ChartCard title="Recorded balance sheet adjustments" subtitle="Active manual lines only · current snapshot, not full statement" href="/admin/financials/balance-sheet" tone="blue">{good("balance_sheet_lines")?<RankedBars points={data.manualBalanceLines}/>:<Empty text="Manual balance sheet source unavailable."/>}</ChartCard></>}
  {(show("marketplace")||show("ledger"))&&matchesSegment(["trust-safety","gurus","banking"])&&<ChartCard title="Trust & Safety" subtitle="Independent feed · all available dates" href="/admin/background-checks" tone="teal">{trust?<RankedBars points={[{label:"Recorded revenue",value:trust.revenue},{label:"Outstanding",value:trust.outstanding}]}/>:<Empty text="Screening feed unavailable."/>}</ChartCard>}
  {controls&&<><ChartCard title="Bank review breakdown" subtitle={"Exclusive transaction states"+warn} href="/admin/financials/reconciliation" icon="pie" tone="orange">{bankReady?<Ring points={reviewPoints} status/>:<Empty text="Bank source unavailable."/>}</ChartCard>
  <ChartCard title="Financial source connectivity" subtitle="Table checks only · not audit or tax readiness" href="/admin/financials/reports" icon="pie" tone="green"><Ring points={data.sourceChecks} status/></ChartCard></>}
  </div>
  <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 p-2.5 text-[11px] leading-4 text-amber-950"><CircleAlert size={15} className="shrink-0" aria-hidden="true"/><span>{data.bankTruncated?"Bank feed may be incomplete; ":""}Source records can overlap. Charts are operational, not certified statements. No tax-readiness or reconciliation percentage is assumed.</span></div>
 </section>;
}
