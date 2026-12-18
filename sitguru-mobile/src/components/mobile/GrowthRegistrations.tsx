import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import SitGuruLoadingIndicator from '@/components/mobile/SitGuruLoadingIndicator';
import Svg, { Line, Polyline, Circle, Text as SvgText } from 'react-native-svg';
import { getSitGuruApiBaseUrl, sitguruApiFetch } from '@/lib/data/api';

type Role = 'guru' | 'pet_parent' | 'ambassador' | 'partner';
const roles:Role[]=['guru','pet_parent','ambassador','partner'];
const styleByRole={guru:{label:'Gurus',color:'#16845A',ink:'#12623F',tint:'#E6F4EB'},pet_parent:{label:'Pet Parents',color:'#3478CF',ink:'#205CA8',tint:'#EAF2FD'},ambassador:{label:'Ambassadors',color:'#9254CA',ink:'#713AA7',tint:'#F3EAFB'},partner:{label:'Partners',color:'#B47A20',ink:'#79510F',tint:'#FCF3DF'}};
const singular={guru:'Guru',pet_parent:'Pet Parent',ambassador:'Ambassador',partner:'Partner'};
const periods=[['week','This week'],['last_week','Last week'],['today','Today'],['last_7','Last 7 days'],['last_30','Last 30 days'],['last_90','Last 90 days'],['all','All time'],['lwtd','LWTD'],['lmtd','LMTD'],['lytd','LYTD']] as const;
type Period=typeof periods[number][0];
type Counts=Record<Role,number>;
type Point={key:string;label:string;latitude:number;longitude:number;total:number;counts:Counts};
type Registration={type:Role;memberName?:string;photoUrl?:string|null;createdAt:string;city:string;state:string;zip:string;source:string;sourceEvidence?:string;locationNote?:string};
type TrendBucket={day:string;counts:Counts};
type Comparison={current:string;prior:string;start:string;end:string;priorStart:string;priorEnd:string;clamped:boolean;complete:boolean;priorCounts:Counts;currentTrend:TrendBucket[];priorTrend:TrendBucket[]};
type Snapshot={period:Period;comparison?:Comparison|null;counts:Counts;total:number;totalMembership?:Record<Role,number|null>;activePartnerCount?:number|null;points:Point[];recent:Registration[];quality:{untracked:number;missing:number;resolved:number;conflicts:number;review:number;sharedAreaGroups:number};issues:string[];capturedAt:string};
// Match the existing Find Care platform guard: react-native-maps has no web implementation.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- Native map package must not be loaded on web.
const maps=Platform.OS==='web'?null:require('react-native-maps');
const MapView=maps?.default??maps?.MapView;
const Marker=maps?.Marker;
const US={latitude:39,longitude:-98,latitudeDelta:48,longitudeDelta:62};
function dominant(point:Point){return roles.reduce((a,b)=>point.counts[b]>point.counts[a]?b:a,roles[0]);}
function NativeRegistrationMap({points,onSelect}:{points:Point[];onSelect:(p:Point)=>void}){
  const ref=useRef<import('react-native-maps').default|null>(null);
  const ready=useRef(false);
  const key=useMemo(()=>points.map(p=>p.latitude+','+p.longitude).sort().join('|'),[points]);
  const lastKey=useRef('');
  const fit=useCallback(()=>{
    if(!ready.current||!ref.current)return;
    if(points.length===1){ref.current.animateToRegion({latitude:points[0].latitude,longitude:points[0].longitude,latitudeDelta:.35,longitudeDelta:.35},250);}
    else if(points.length){ref.current.fitToCoordinates(points.map(p=>({latitude:p.latitude,longitude:p.longitude})),{edgePadding:{top:50,right:40,bottom:50,left:40},animated:true});}
    else ref.current.animateToRegion(US,250);
    lastKey.current=key;
  },[key,points]);
  useEffect(()=>{if(lastKey.current!==key)fit();},[key,fit]);
  if(!MapView||!Marker)return <Pressable onPress={()=>void Linking.openURL('https://www.sitguru.com/manager/growth-intelligence')} style={styles.action}><Text style={styles.actionText}>Open interactive web map</Text></Pressable>;
  return <View style={styles.mapWrap}>
    <Text style={styles.muted}>Pinch with two fingers to zoom · drag to pan</Text>
    <MapView ref={ref} style={styles.map} initialRegion={US} onMapReady={()=>{ready.current=true;fit();}} zoomEnabled scrollEnabled rotateEnabled={false} pitchEnabled={false} zoomTapEnabled showsUserLocation={false} showsMyLocationButton={false}>
      {points.map(point=><Marker key={point.key} coordinate={{latitude:point.latitude,longitude:point.longitude}} title={point.label} description={roles.map(r=>styleByRole[r].label+': '+point.counts[r]).join(' · ')} pinColor={styleByRole[dominant(point)].color} onPress={()=>onSelect(point)}/>)}
    </MapView>
    <Pressable accessibilityRole="button" style={styles.action} onPress={fit}><Text style={styles.actionText}>Reset map view</Text></Pressable>
  </View>;
}
function Face({record}:{record:Registration}){
  const [failed,setFailed]=useState<string|null>(null);
  const src=record.photoUrl?.startsWith('/')?getSitGuruApiBaseUrl()+record.photoUrl:record.photoUrl;
  const name=record.memberName||singular[record.type];
  const initials=name.includes('name not provided')?'':name.split(/\s+/).slice(0,2).map(p=>p[0]?.toUpperCase()||'').join('');
  return <View style={styles.face}>{src&&src!==failed?<Image source={{uri:src}} style={styles.photo} onError={()=>setFailed(src)} accessibilityIgnoresInvertColors/>:<Text style={[styles.initials,{color:styleByRole[record.type].ink}]}>{initials||'•'}</Text>}</View>;
}

type GrowthReply={answer:string;mode:'ai'|'rule-based';capturedAt:string;facts?:{period:string;enrollments:Record<Role,number|null>;membership:Record<Role,number|null>;coverageComplete:boolean}};
function NativeScoutAdvisor({period}:{period:Period}){
  const [question,setQuestion]=useState('');
  const [reply,setReply]=useState<GrowthReply|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const prompts=['Where should the interns focus this week?','How can we recruit more Pet Parents?','Which markets should we prioritize?'];
  async function ask(value:string){
    if(busy||!value.trim())return;
    setBusy(true);setQuestion(value);setError('');setReply(null);
    try{
      const result=await sitguruApiFetch<GrowthReply>('/api/growth-center/v2/advisor',{method:'POST',body:{period,question:value.trim()},cache:'no-store',timeoutMs:55000});
      if(result.error||!result.data)throw Error(result.error||'Scout could not load the report.');
      setReply(result.data);
    }catch(e){setError(e instanceof Error?e.message:'Scout is unavailable.');}finally{setBusy(false);}
  }
  return <View style={styles.market}>
    <View style={styles.identity}><Image source={{uri:getSitGuruApiBaseUrl()+'/images/scout-avatar.png'}} style={styles.photo}/><View style={styles.member}><Text style={styles.heading}>Scout Growth Advisor</Text><Text style={styles.muted}>Aggregate growth data · No private member details</Text></View></View>
    {prompts.map(prompt=><Pressable key={prompt} disabled={busy} style={styles.action} onPress={()=>void ask(prompt)}><Text style={styles.actionText}>{prompt}</Text></Pressable>)}
    <TextInput accessibilityLabel="Ask Scout" placeholder="Ask Scout about growth..." style={styles.question} maxLength={600} value={question} onChangeText={setQuestion} multiline/>
    <Pressable accessibilityRole="button" disabled={busy||!question.trim()} style={[styles.action,{backgroundColor:'#17634B',opacity:busy||!question.trim()?0.6:1}]} onPress={()=>void ask(question)}><Text style={{color:'#fff',fontWeight:'800'}}>{busy?'Analyzing…':'Ask Scout'}</Text></Pressable>
    {busy&&<SitGuruLoadingIndicator color="#17634B"/>}
    {!!error&&<Text style={styles.error}>{error}</Text>}
    {reply&&<View style={styles.details}>
      <Text style={styles.heading}>{reply.mode==='ai'?'AI analysis':'Rule-based briefing · AI unavailable'}</Text>
      {reply.facts&&<><Text style={styles.muted}>Verified period: {periods.find(([key])=>key===reply.facts?.period)?.[1]||reply.facts.period}</Text><View style={styles.wrap}>{roles.map(role=><View key={role} style={[styles.kpi,{backgroundColor:styleByRole[role].tint}]}><Text style={styles.label}>{styleByRole[role].label}</Text><Text style={[styles.number,{color:styleByRole[role].ink}]}>{reply.facts?.enrollments[role]??'—'}</Text><Text style={styles.label}>Total: {reply.facts?.membership[role]??'—'}</Text></View>)}</View>{!reply.facts.coverageComplete&&<Text style={styles.error}>Reporting coverage is incomplete.</Text>}</>}
      <Text style={{fontSize:14,lineHeight:21,color:'#0F2744'}}>{reply.answer}</Text><Text style={styles.muted}>Snapshot: {new Date(reply.capturedAt).toLocaleString('en-US',{timeZone:'America/New_York'})} ET</Text>
    </View>}
  </View>;
}


function NativeGrowthComparison({comparison,counts}:{comparison:Comparison;counts:Counts}){
 const [overlay,setOverlay]=useState(true);
 const [cumulative,setCumulative]=useState(false);
 const [visible,setVisible]=useState<Role[]>(roles);
 function trend(input:TrendBucket[]){
  const running:Counts={guru:0,pet_parent:0,ambassador:0,partner:0};
  return input.map(b=>{if(!cumulative)return b;for(const r of roles)running[r]+=b.counts[r];return {...b,counts:{...running}};});
 }
 const current=trend(comparison.currentTrend),prior=trend(comparison.priorTrend);
 const length=Math.max(current.length,overlay?prior.length:0);
 const max=Math.ceil(Math.max(4,...current.flatMap(b=>visible.map(r=>b.counts[r])),...(overlay?prior.flatMap(b=>visible.map(r=>b.counts[r])):[]))/4)*4;
 const x=(i:number)=>30+(length===1?144:i/Math.max(1,length-1)*288);
 const y=(n:number)=>12+(1-n/max)*148;
 const total=roles.reduce((n,r)=>n+counts[r],0),priorTotal=roles.reduce((n,r)=>n+comparison.priorCounts[r],0);
 const change=(a:number,b:number)=>!comparison.complete?'Comparison incomplete':b===0?(a-b>0?'+':'')+(a-b)+' · no prior baseline':((a-b)>0?'+':'')+((a-b)/b*100).toFixed(1)+'%';
 const date=(s:string)=>new Date(s).toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'});
 const range=(start:string,end:string)=>date(start)+' – '+date(new Date(Math.max(Date.parse(start),Date.parse(end)-1)).toISOString());
 return <View style={styles.market}>
  <Text style={styles.heading}>Growth comparison</Text>
  <Text style={styles.muted}>{comparison.current}: {range(comparison.start,comparison.end)} · {total}</Text>
  <Text style={styles.muted}>{comparison.prior}: {range(comparison.priorStart,comparison.priorEnd)} · {priorTotal}</Text>
  <Text style={styles.number}>{change(total,priorTotal)}</Text>
  {comparison.clamped&&<Text style={styles.muted}>Both periods stop on the latest matching calendar day and time.</Text>}
  <View style={styles.wrap}><Pressable accessibilityRole="button" accessibilityState={{selected:overlay}} style={[styles.chip,overlay&&styles.selected]} onPress={()=>setOverlay(v=>!v)}><Text style={[styles.chipText,overlay&&styles.selectedText]}>{overlay?'Hide prior overlay':'Show prior overlay'}</Text></Pressable><Pressable accessibilityRole="button" accessibilityState={{selected:cumulative}} style={[styles.chip,cumulative&&styles.selected]} onPress={()=>setCumulative(v=>!v)}><Text style={[styles.chipText,cumulative&&styles.selectedText]}>{cumulative?'Cumulative':'Per period'}</Text></Pressable></View>
  <Text style={styles.muted}>Solid: current · Dashed: prior</Text>
  <Svg width="100%" height={180} viewBox="0 0 330 180" accessibilityLabel="Current and prior enrollment trend">
   {[0,1,2,3,4].map(i=><ReactGridLine key={i} y={y(i*max/4)} value={i*max/4}/>)}
   {visible.map(role=><ComparisonRoleLine key={role} role={role} current={current} prior={prior} overlay={overlay} x={x} y={y}/>)}
   {current.map((b,i)=>i===0||i===current.length-1||(current.length>2&&i===Math.floor(current.length/2))?<SvgText key={b.day} x={x(i)} y={175} fontSize={9} fill="#475569" textAnchor={i===0?'start':i===current.length-1?'end':'middle'}>{b.day.slice(5)}</SvgText>:null)}
  </Svg>
  <View style={styles.wrap}>{roles.map(role=><Pressable key={role} accessibilityRole="button" accessibilityState={{selected:visible.includes(role)}} style={[styles.kpi,{backgroundColor:styleByRole[role].tint,opacity:visible.includes(role)?1:0.5}]} onPress={()=>setVisible(v=>v.includes(role)?v.length>1?v.filter(r=>r!==role):v:[...v,role])}><Text style={[styles.label,{color:styleByRole[role].ink}]}>{styleByRole[role].label}</Text><Text style={[styles.number,{color:styleByRole[role].ink}]}>{counts[role]} / {comparison.priorCounts[role]}</Text><Text style={styles.muted}>{change(counts[role],comparison.priorCounts[role])}</Text></Pressable>)}</View>
  <Text style={styles.muted}>Counts are recorded enrollments, not historical total membership. Zero prior counts have no percentage baseline.</Text>
 </View>;
}
function ReactGridLine({y,value}:{y:number;value:number}){
 return <><Line x1={30} x2={318} y1={y} y2={y} stroke="#CBD5E1" strokeDasharray="3 4"/><SvgText x={24} y={y+3} fontSize={9} fill="#475569" textAnchor="end">{value}</SvgText></>;
}
function ComparisonRoleLine({role,current,prior,overlay,x,y}:{role:Role;current:TrendBucket[];prior:TrendBucket[];overlay:boolean;x:(i:number)=>number;y:(n:number)=>number}){
 const color=styleByRole[role].color;
 const points=(b:TrendBucket[])=>b.map((p,i)=>x(i)+','+y(p.counts[role])).join(' ');
 return <>{overlay&&prior.length>0&&<><Polyline points={points(prior)} fill="none" stroke={color} strokeWidth={2} strokeDasharray="5 4"/>{prior.map((p,i)=><Circle key={p.day} cx={x(i)} cy={y(p.counts[role])} r={2.5} fill="#fff" stroke={color}/>)}</>}{current.length>0&&<><Polyline points={points(current)} fill="none" stroke={color} strokeWidth={2.5}/>{current.map((p,i)=><Circle key={p.day} cx={x(i)} cy={y(p.counts[role])} r={2.5} fill={color}/>)}</>}</>;
}

export default function GrowthRegistrations(){
  const [period,setPeriod]=useState<Period>('week');
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [market,setMarket]=useState<Point|null>(null);
  const [expanded,setExpanded]=useState<string|null>(null);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;
    const fetchSnapshot=async()=>{
      const result=await sitguruApiFetch<Snapshot>('/api/growth-center/v2/registrations?period='+period,{method:'GET',cache:'no-store',timeoutMs:16000});
      if(!active)return;
      setLoading(false);
      if(result.error||!result.data){setError(result.error||'Could not load registrations.');setSnapshot(null);}
      else{setError('');setSnapshot(result.data);}
    };
    void fetchSnapshot();
    const timer=setInterval(()=>void fetchSnapshot(),90000);
    return()=>{active=false;clearInterval(timer);};
  },[period,refresh]);
  const filtered=snapshot?.recent.filter(r=>!market||(market.key.startsWith('zip:')?r.zip===market.key.slice(4):[r.city,r.state].filter(Boolean).join(', ').toLowerCase()===market.key.slice(5)))||[];
  return <View style={styles.panel}>
    <Text style={styles.title}>Growth Intelligence</Text>
    <Text style={styles.muted}>Live registrations · authorized staff only</Text>
    <View style={styles.wrap}>{periods.map(([value,label])=><Pressable key={value} accessibilityRole="button" accessibilityState={{selected:period===value}} onPress={()=>{setPeriod(value);setLoading(true);setSnapshot(null);setMarket(null);setExpanded(null);}} style={[styles.chip,period===value&&styles.selected]}><Text style={[styles.chipText,period===value&&styles.selectedText]}>{label}</Text></Pressable>)}</View>
    {loading&&<SitGuruLoadingIndicator color="#17634B"/>}
    {!!error&&<><Text style={styles.error}>{error}</Text><Pressable style={styles.action} onPress={()=>{setLoading(true);setRefresh(n=>n+1);}}><Text style={styles.actionText}>Retry</Text></Pressable></>}
    {snapshot&&<>
      {!!snapshot.issues.length&&<Text style={styles.error}>Partial reporting coverage · {snapshot.issues.join('; ')}</Text>}
      <View style={styles.wrap}>{roles.map(role=><View key={role} style={[styles.kpi,{backgroundColor:styleByRole[role].tint}]}><Text style={[styles.number,{color:styleByRole[role].ink}]}>{snapshot.counts[role]}</Text><Text style={[styles.label,{color:styleByRole[role].ink}]}>{styleByRole[role].label} · {period==="all"?"all-time enrollments":"new"}</Text><Text style={[styles.label,{color:styleByRole[role].ink}]}>Total eligible: {snapshot.totalMembership?.[role]??"—"}</Text>{role==="partner"&&snapshot.activePartnerCount!=null&&<Text style={styles.muted}>{snapshot.activePartnerCount} active partners</Text>}</View>)}</View>
      {snapshot.comparison&&<NativeGrowthComparison key={period} comparison={snapshot.comparison} counts={snapshot.counts}/>}
      <NativeScoutAdvisor key={period} period={period}/>
      <Text style={styles.heading}>Live registration map</Text>
      <Text style={styles.muted}>Markers show public city or ZIP centers. Tap one to explore its member mix.</Text>
      <NativeRegistrationMap points={snapshot.points} onSelect={setMarket}/>
      {market&&<View style={styles.market}><Text style={styles.heading}>{market.label} · {market.total}</Text>{roles.map(role=><Text key={role} style={{color:styleByRole[role].ink,fontWeight:'700'}}>{styleByRole[role].label}: {market.counts[role]}</Text>)}<Pressable style={styles.action} onPress={()=>setMarket(null)}><Text style={styles.actionText}>Clear selected market</Text></Pressable></View>}
      <Text style={styles.heading}>Recent registrations</Text>
      <Text style={styles.muted}>Latest 30 records in the selected period{market?' · filtered by selected marker':''}</Text>
      {filtered.map((r,i)=>{const key=r.type+r.createdAt+i;const roleStyle=styleByRole[r.type];return <Pressable key={key} accessibilityRole="button" accessibilityState={{expanded:expanded===key}} style={[styles.row,{backgroundColor:roleStyle.tint}]} onPress={()=>setExpanded(expanded===key?null:key)}>
        <View style={styles.identity}><Face record={r}/><View style={styles.member}><Text style={[styles.name,{color:roleStyle.ink}]}>{r.memberName||singular[r.type]+' · name not provided'}</Text><Text style={[styles.label,{color:roleStyle.ink}]}>{singular[r.type]} · {[r.city,r.state,r.zip].filter(Boolean).join(' · ')||'Location unknown'}</Text><Text style={styles.muted}>{r.source==='Unknown / untracked'?'Not attributed':r.source}{r.sourceEvidence==='self_reported'?' · self-reported':''}</Text></View><Text style={styles.muted}>{new Date(r.createdAt).toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric'})}</Text></View>
        {expanded===key&&<View style={styles.details}>{r.locationNote&&<Text style={styles.muted}>{r.locationNote}</Text>}<Text style={styles.muted}>{new Date(r.createdAt).toLocaleString('en-US',{timeZone:'America/New_York'})} ET</Text><Pressable accessibilityRole="button" style={styles.action} onPress={()=>router.push('/guru-match-share' as Href)}><Text style={styles.actionText}>Open Guru Match & Share</Text></Pressable></View>}
      </Pressable>;})}
      {!filtered.length&&<Text style={styles.muted}>No matching records in the latest 30.</Text>}
      <Text style={styles.heading}>Growth Data Quality Center</Text>
      <View style={styles.wrap}>{[['Not attributed',snapshot.quality.untracked],['Missing locations',snapshot.quality.missing],['ZIP-resolved',snapshot.quality.resolved],['State / ZIP conflicts',snapshot.quality.conflicts],['Other location reviews',snapshot.quality.review]].map(([label,n])=><View key={label} style={[styles.kpi,{backgroundColor:'#F8FAFC'}]}><Text style={styles.number}>{n}</Text><Text style={styles.label}>{label}</Text></View>)}</View>
    </>}
  </View>;
}
const styles=StyleSheet.create({
  question:{minHeight:60,borderColor:"#CBD5E1",borderWidth:1,borderRadius:12,padding:10,color:"#0F2744",backgroundColor:"#fff",textAlignVertical:"top"},
  panel:{backgroundColor:'#fff',borderRadius:20,borderWidth:1,borderColor:'#DCE8E2',padding:14,gap:12},
  title:{fontSize:22,fontWeight:'900',color:'#17634B'},heading:{fontSize:17,fontWeight:'900',color:'#0F2744'},muted:{fontSize:12,fontWeight:'600',color:'#475569'},error:{fontSize:13,color:'#9F1239',fontWeight:'700'},
  wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{borderRadius:12,backgroundColor:'#F1F5F9',paddingHorizontal:12,minHeight:44,justifyContent:'center'},selected:{backgroundColor:'#17634B'},chipText:{fontWeight:'800',fontSize:12,color:'#334155'},selectedText:{color:'#fff'},
  kpi:{flexGrow:1,flexBasis:'45%',borderRadius:12,padding:12,gap:4},number:{fontSize:23,fontWeight:'900',color:'#17634B'},label:{fontSize:12,fontWeight:'700',color:'#334155'},mapWrap:{gap:8},map:{width:'100%',height:330,borderRadius:12},action:{minHeight:44,backgroundColor:'#E6F4EB',borderRadius:10,alignItems:'center',justifyContent:'center',paddingHorizontal:10},actionText:{fontSize:12,fontWeight:'800',color:'#12623F'},market:{backgroundColor:'#F8FAFC',padding:12,borderRadius:12,gap:6},
  row:{padding:10,borderRadius:12,gap:8},identity:{flexDirection:'row',gap:10,alignItems:'center'},member:{flex:1,gap:3},name:{fontSize:14,fontWeight:'900'},face:{width:46,height:46,borderRadius:23,backgroundColor:'#fff',overflow:'hidden',alignItems:'center',justifyContent:'center'},photo:{width:46,height:46},initials:{fontSize:16,fontWeight:'900'},details:{gap:6,borderTopWidth:1,borderTopColor:'#fff',paddingTop:8}
});
