/**
 * Public search eligibility is deliberately narrower than an accessible profile.
 * Never index setup previews, demos, removed/hidden accounts or email-derived URLs.
 */
type SearchProfile = Record<string, unknown>;
export type DirectoryGuru = {
  slug: string; name: string; city: string; state: string;
  services: string[]; bookable: boolean;
};

const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";
const normalized = (value: unknown) => clean(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const blocked = new Set(["inactive", "suspended", "rejected", "paused", "deleted", "archived", "not approved", "hidden", "disabled", "private", "placeholder", "demo", "preview", "not listed", "pending", "pending setup", "profile incomplete", "needs setup", "submitted", "reviewing", "more info needed", "setup in progress", "visible setup in progress", "visible placeholder"]);
const reservedSlugs = new Set(["login","signup","dashboard","application","profile","bookings","messages","success-center","walk","settings","register","index"]);
const isFalse = (v:unknown) => v === false || v === 0 || ["false","f","0","no"].includes(normalized(v));
const isTrue = (v:unknown) => v === true || v === 1 || ["true","t","1","yes"].includes(normalized(v));
export function safeGuruSlug(raw: unknown): string | null {
  const slug = clean(raw).toLowerCase();
  return /^[a-z0-9][a-z0-9-]{1,119}$/.test(slug) && !reservedSlugs.has(slug) && !/^\d+$/.test(slug) ? slug : null;
}
export function publicDirectoryIdentity(profile: SearchProfile) {
  const slug = safeGuruSlug(profile.public_slug) || safeGuruSlug(profile.slug);
  const name = clean(profile.display_name) || clean(profile.full_name) || clean(profile.name);
  const city = clean(profile.service_city) || clean(profile.city);
  const state = clean(profile.service_state) || clean(profile.state);
  if (!slug || !name || !city || !state || name.includes("@") || name.toLowerCase() === "guru") return null;
  if (isTrue(profile.is_demo) || isTrue(profile.is_test_account) || isTrue(profile.is_placeholder)) return null;
  if ([profile.is_public, profile.is_public_visible, profile.is_active].some(isFalse)) return null;
  if ([profile.status, profile.application_status, profile.public_status, profile.admin_status, profile.profile_quality_status, profile.booking_status].some(v => blocked.has(normalized(v)))) return null;
  const published = isTrue(profile.is_public) || isTrue(profile.is_public_visible) || ["public","visible"].includes(normalized(profile.public_status));
  if (!published) return null;
  return {slug, name, city, state};
}

export const LOCAL_SERVICES = [
  { path: "pet-care", title: "Pet care", search: "", description: "Find local pet care providers and compare the services they offer." },
  { path: "pet-sitters", title: "Pet sitters", search: "Pet Sitting", description: "Find help caring for your pets when you are at work, traveling or away from home." },
  { path: "dog-walkers", title: "Dog walkers", search: "Dog Walking", description: "Find local walkers for exercise, enrichment and daily routines." },
  { path: "dog-boarding", title: "Dog boarding", search: "Boarding", description: "Explore local overnight care options and discuss your dog's needs with a provider." },
  { path: "drop-in-visits", title: "Pet drop-in visits", search: "Drop-In Visits", description: "Find care for feeding, bathroom breaks and check-ins at home." },
  { path: "doggy-daycare", title: "Doggy daycare", search: "Doggy Day Care", description: "Explore daytime care options for your dog." },
] as const;
export type LocalService = (typeof LOCAL_SERVICES)[number];
export const LOCAL_LOCATIONS = [
  {slug:"quakertown-pa",name:"Quakertown, PA",cities:["Quakertown"],state:"PA",region:false},
  {slug:"doylestown-pa",name:"Doylestown, PA",cities:["Doylestown"],state:"PA",region:false},
  {slug:"perkasie-pa",name:"Perkasie, PA",cities:["Perkasie"],state:"PA",region:false},
  {slug:"sellersville-pa",name:"Sellersville, PA",cities:["Sellersville"],state:"PA",region:false},
  {slug:"allentown-pa",name:"Allentown, PA",cities:["Allentown"],state:"PA",region:false},
  {slug:"bethlehem-pa",name:"Bethlehem, PA",cities:["Bethlehem"],state:"PA",region:false},
  {slug:"easton-pa",name:"Easton, PA",cities:["Easton"],state:"PA",region:false},
  {slug:"lansdale-pa",name:"Lansdale, PA",cities:["Lansdale"],state:"PA",region:false},
  {slug:"philadelphia-pa",name:"Philadelphia, PA",cities:["Philadelphia"],state:"PA",region:false},
  {slug:"bucks-county-pa",name:"Bucks County, PA",cities:["Quakertown","Doylestown","Perkasie","Sellersville","Bensalem","Newtown","Yardley","New Hope","Warminster","Warrington","Bristol","Langhorne","Morrisville","Richlandtown","Chalfont","Dublin","Telford"],state:"PA",region:true},
  {slug:"lehigh-valley-pa",name:"Lehigh Valley, PA",cities:["Allentown","Bethlehem","Easton","Emmaus","Macungie","Whitehall","Hellertown","Nazareth","Northampton","Catasauqua","Coplay","Slatington","Coopersburg","Bath","Bangor","Fountain Hill"],state:"PA",region:true},
] as const;
export type LocalLocation = (typeof LOCAL_LOCATIONS)[number];

export function matchesService(labels: string[], service: LocalService) {
  if (!service.search) return true;
  const aliases: Record<string, string[]> = {
    "Pet Sitting":["pet sitting","pet sitter","dog sitting","dog sitter","cat sitting","cat sitter"],
    "Dog Walking":["dog walking","dog walker","walk","walks"],
    "Boarding":["boarding","dog boarding","pet boarding","overnight boarding"],
    "Drop-In Visits":["drop in visits","drop in visit","drop ins","drop in"],
    "Doggy Day Care":["doggy day care","doggy daycare","dog daycare","dog day care","daycare","day care"],
  };
  return labels.some(label => (aliases[service.search] || [normalized(service.search)]).includes(normalized(label)));
}
export function localGurus(gurus: DirectoryGuru[], service: LocalService, location: LocalLocation) {
  const states = location.state === "PA" ? ["pa","pennsylvania"] : [normalized(location.state)];
  const cities = location.cities.map(normalized);
  return gurus.filter(g => states.includes(normalized(g.state)) && cities.includes(normalized(g.city)) && matchesService(g.services, service));
}
export function localPath(service: LocalService, location: LocalLocation) {
  return "/" + service.path + "/" + location.slug;
}
export function localSearchHref(service: LocalService, location: LocalLocation) {
  const query = new URLSearchParams({state:location.state});
  if (!location.region) query.set("city",location.cities[0]);
  if (service.search) query.set("service",service.search);
  return "/search?" + query.toString();
}
export function indexableLocalPages(gurus: DirectoryGuru[]) {
  return LOCAL_SERVICES.flatMap(service => LOCAL_LOCATIONS.flatMap(location =>
    localGurus(gurus,service,location).length ? [{service,location,path:localPath(service,location)}] : []
  ));
}
