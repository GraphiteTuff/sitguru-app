// Public, read-only search across published partner events and discovery markets.
// Never calls the paid event search provider in response to a visitor request.
import { supabaseAdmin } from "@/lib/supabase/admin";
import { mapDiscoveryToCommunityEvent, type CommunityEventDiscoveryRow } from "./discovered-events";
import { mergeUniqueCommunityEvents } from "./dedupe-events";
import { effectivePetRelevanceScore } from "./pet-relevance";
import { getUpcomingCuratedBucksMontgomeryPetEvents } from "./homepage-demo-events";
import type { CommunityEventWithPartner } from "./types";
import { EMPTY_NATIONWIDE_FILTERS, matchesNationwideEvent, milesBetweenEvents, normalizeEventState, type NationwideEventFilters } from "./nationwide-search-shared";
import { stateName } from "./nationwide-markets";
import { lookupZipLocation } from "@/lib/location/zip-lookup";
import { resolveCommunityGeography } from "./geography-queries";

const BATCH=250;
const MAX_ROWS=5000;
export const DIRECTORY_PAGE_SIZE=30;
const partnerSelect="*, partners:partner_id(id,business_name,slug,city,state,website)";
const discoverySelect="*, community_markets:market_id(id,name,slug,county_name,city,state,city_anchors,latitude,longitude)";
const cleanEvent=(event:CommunityEventWithPartner):CommunityEventWithPartner=>({
  ...event, created_by:null, moderation_note:null, moderated_by:null,
  contact_email:null, partners:event.partners?{...event.partners,email:null}:null,
});

async function readEvents(filters:NationwideEventFilters, now:Date) {
  const from=new Date(now.getTime()-86400000).toISOString();
  const readPartners=async()=>{
    const rows:CommunityEventWithPartner[]=[];
    for(let offset=0;offset<MAX_ROWS;offset+=BATCH){
      let query=supabaseAdmin.from("community_events").select(partnerSelect)
        .eq("status","published").is("cancelled_at",null)
        .or(`start_at.gte.${from},end_at.gte.${now.toISOString()}`);
      if(filters.state)query=query.or(`state.ilike.${filters.state},state.ilike.${stateName(filters.state)}`);
      if(filters.freeOnly)query=query.eq("is_free",true);
      if(filters.petFriendlyOnly)query=query.eq("pet_friendly",true);
      const {data,error}=await query.order("start_at").order("id").range(offset,offset+BATCH-1);
      if(error)throw Error(error.message);
      rows.push(...((data||[]) as CommunityEventWithPartner[]));
      if((data||[]).length<BATCH)break;
    }
    return rows;
  };
  const readDiscoveries=async()=>{
    const rows:CommunityEventDiscoveryRow[]=[];
    for(let offset=0;offset<MAX_ROWS;offset+=BATCH){
      // Directory is deliberately NOT restricted to homepage-eligible markets.
      let query=supabaseAdmin.from("community_event_discoveries").select(discoverySelect)
        .eq("status","active").or(`start_at.gte.${from},end_at.gte.${now.toISOString()}`);
      if(filters.state)query=query.ilike("state",filters.state);
      const {data,error}=await query.order("start_at").order("id").range(offset,offset+BATCH-1);
      if(error)throw Error(error.message);
      rows.push(...((data||[]) as CommunityEventDiscoveryRow[]));
      if((data||[]).length<BATCH)break;
    }
    return rows;
  };
  const [partners,discoveries]=await Promise.all([readPartners(),readDiscoveries()]);
  const good=discoveries.filter(row=>effectivePetRelevanceScore(row)>=40);
  const curated=getUpcomingCuratedBucksMontgomeryPetEvents(now);
  const merged=mergeUniqueCommunityEvents(partners,[...curated,...good.map(mapDiscoveryToCommunityEvent)],partners.length+curated.length+good.length+1);
  return {
    events:merged.filter(e=>matchesNationwideEvent(e,filters,now.getTime())).map(cleanEvent)
      .sort((a,b)=>Date.parse(a.start_at)-Date.parse(b.start_at)||a.id.localeCompare(b.id)),
    lastSyncedAt:good.reduce<string|null>((last,row)=>!last||row.synced_at>last?row.synced_at:last,null),
    truncated:partners.length>=MAX_ROWS||discoveries.length>=MAX_ROWS,
  };
}
export async function searchNationwideEvents(filters:NationwideEventFilters,page=1) {
  let result:Awaited<ReturnType<typeof readEvents>>;
  if(/^\d{5}$/.test(filters.county)){
    const zip=await lookupZipLocation(filters.county);
    if(!zip)return {events:[],total:0,hasMore:false,lastSyncedAt:null,truncated:false};
    const state=normalizeEventState(zip.state);
    const geography=await resolveCommunityGeography({zip:filters.county});
    result=await readEvents({...filters,state,county:"",city:""},new Date());
    result.events=result.events.filter(event=>
      event.city?.toLowerCase()===zip.city.toLowerCase() ||
      (geography?.county && matchesNationwideEvent(event,{...EMPTY_NATIONWIDE_FILTERS,state,county:geography.county})) ||
      (zip.latitude!=null&&zip.longitude!=null&&milesBetweenEvents(zip.latitude,zip.longitude,event)<=50)
    );
  }else result=await readEvents(filters,new Date());
  const offset=(page-1)*DIRECTORY_PAGE_SIZE;
  return {...result, total:result.events.length, events:result.events.slice(offset,offset+DIRECTORY_PAGE_SIZE),hasMore:offset+DIRECTORY_PAGE_SIZE<result.events.length};
}

export async function getLocalMemberEvents(location:{zip?:string;city?:string;state?:string}) {
  const zip=/^\d{5}$/.test(location.zip||"")?location.zip:"";
  const resolved=zip?await lookupZipLocation(zip):null;
  const city=resolved?.city||location.city||"";
  const state=normalizeEventState(resolved?.state||location.state);
  const localLabel=[city,state].filter(Boolean).join(", ");
  if(!state)return {events:[],scope:"missing" as const,label:"",city,state,county:"",lastSyncedAt:null};
  const geo=zip&&resolved?await resolveCommunityGeography({zip}):null;
  const county=geo?.county||"";
  const {events,lastSyncedAt}=await readEvents({...EMPTY_NATIONWIDE_FILTERS,state},new Date());
  const local=events.filter(e=>{
    if(city&&e.city?.trim().toLowerCase()===city.trim().toLowerCase())return true;
    if(county&&matchesNationwideEvent(e,{...EMPTY_NATIONWIDE_FILTERS,state,county}))return true;
    return resolved?.latitude!=null&&resolved.longitude!=null&&milesBetweenEvents(resolved.latitude,resolved.longitude,e)<=50;
  });
  return {
    events:(local.length?local:events).slice(0,4),scope:local.length?"local" as const:"state" as const,
    label:local.length?localLabel:stateName(state), city,state,county,lastSyncedAt,
  };
}
