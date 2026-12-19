import { EVENT_PROMOTION_CATEGORIES, eventPromotionExpiry, getEventPromotionCategoryId } from "./event-taxonomy";
import { eventMatchesCounty, formatEventCountyState } from "./format";
import { US_EVENT_STATES } from "./nationwide-markets";
import type { CommunityEventWithPartner } from "./types";

export type NationwideEventFilters = {
  q: string; county: string; city: string; state: string; category: string;
  dateFrom: string; dateTo: string; freeOnly: boolean; petFriendlyOnly: boolean;
};
export const EMPTY_NATIONWIDE_FILTERS: NationwideEventFilters = {
  q:"",county:"",city:"",state:"",category:"",dateFrom:"",dateTo:"",freeOnly:false,petFriendlyOnly:false,
};

export function normalizeEventState(value?: string | null) {
  const needle = (value || "").trim().toUpperCase();
  return US_EVENT_STATES.find(s=>s.code===needle || s.name.toUpperCase()===needle)?.code || "";
}
function dateInput(value: string | null) {
  return value && /^20\d\d-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) ? value : "";
}
export function parseNationwideFilters(params: URLSearchParams): NationwideEventFilters {
  const clean = (name:string, max=100) => (params.get(name) || "").trim().slice(0,max);
  let dateFrom=dateInput(params.get("dateFrom")),dateTo=dateInput(params.get("dateTo"));
  if(dateFrom && dateTo && dateFrom>dateTo) [dateFrom,dateTo]=[dateTo,dateFrom];
  const category=clean("category");
  return {
    q:clean("q"),county:clean("county"),city:clean("city"),state:normalizeEventState(clean("state")),
    category:EVENT_PROMOTION_CATEGORIES.some(c=>c.id===category)?category:"",
    dateFrom,dateTo,freeOnly:params.get("freeOnly")==="true",petFriendlyOnly:params.get("petFriendlyOnly")==="true",
  };
}
export function nationwideFilterParams(filters: NationwideEventFilters) {
  const params = new URLSearchParams();
  for (const [key,value] of Object.entries(filters)) if(value) params.set(key,String(value));
  return params;
}
export function eventLocalDay(event: Pick<CommunityEventWithPartner,"start_at"|"timezone">) {
  const date = new Date(event.start_at);
  if(!Number.isFinite(date.getTime()))return "";
  try {
    const parts = new Intl.DateTimeFormat("en-US",{timeZone:event.timezone||"UTC",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
    return ["year","month","day"].map(name=>parts.find(p=>p.type===name)?.value).join("-");
  } catch {return date.toISOString().slice(0,10);}
}
export function matchesNationwideEvent(event: CommunityEventWithPartner, filters: NationwideEventFilters, now=Date.now()) {
  if(eventPromotionExpiry(event)<=now || event.status!=="published" || event.cancelled_at)return false;
  if(filters.state && normalizeEventState(event.state || event.featured_market_state)!==filters.state)return false;
  if(filters.county && !eventMatchesCounty(event,filters.county))return false;
  if(filters.city && !event.city?.toLowerCase().includes(filters.city.toLowerCase()))return false;
  if(filters.category && getEventPromotionCategoryId(event)!==filters.category)return false;
  if(filters.freeOnly && !event.is_free)return false;
  if(filters.petFriendlyOnly && !event.pet_friendly)return false;
  if(filters.dateFrom || filters.dateTo){
    const day=eventLocalDay(event);
    if(!day || (filters.dateFrom && day<filters.dateFrom) || (filters.dateTo && day>filters.dateTo))return false;
  }
  if(filters.q){
    const hay=[event.title,event.description,event.short_description,event.venue_name,event.city,event.state,event.state?US_EVENT_STATES.find(s=>s.code===event.state)?.name:"",formatEventCountyState(event),...(event.categories||[])].filter(Boolean).join(" ").toLowerCase();
    if(!filters.q.toLowerCase().split(/\s+/).every(word=>hay.includes(word)))return false;
  }
  return true;
}
export function milesBetweenEvents(lat:number,lng:number,event:Pick<CommunityEventWithPartner,"latitude"|"longitude">) {
  if(event.latitude==null || event.longitude==null)return Infinity;
  const radians=(n:number)=>n*Math.PI/180;
  const dLat=radians(event.latitude-lat),dLng=radians(event.longitude-lng);
  const a=Math.sin(dLat/2)**2+Math.cos(radians(lat))*Math.cos(radians(event.latitude))*Math.sin(dLng/2)**2;
  return 3958.8*2*Math.asin(Math.sqrt(Math.min(1,a)));
}
