// National discovery anchors. These are search markets, not fabricated events.
// Coordinates represent the anchor city, never an exact event venue.
const anchors = [
  ["AL","Alabama","Birmingham","Jefferson County",33.52,-86.81,"America/Chicago"],
  ["AK","Alaska","Anchorage","Anchorage Municipality",61.22,-149.90,"America/Anchorage"],
  ["AZ","Arizona","Phoenix","Maricopa County",33.45,-112.07,"America/Phoenix"],
  ["AR","Arkansas","Little Rock","Pulaski County",34.75,-92.29,"America/Chicago"],
  ["CA","California","Los Angeles","Los Angeles County",34.05,-118.24,"America/Los_Angeles"],
  ["CO","Colorado","Denver","Denver County",39.74,-104.99,"America/Denver"],
  ["CT","Connecticut","Hartford","Hartford County",41.76,-72.67,"America/New_York"],
  ["DE","Delaware","Wilmington","New Castle County",39.74,-75.55,"America/New_York"],
  ["DC","District of Columbia","Washington","District of Columbia",38.91,-77.04,"America/New_York"],
  ["FL","Florida","Jacksonville","Duval County",30.33,-81.66,"America/New_York"],
  ["GA","Georgia","Atlanta","Fulton County",33.75,-84.39,"America/New_York"],
  ["HI","Hawaii","Honolulu","Honolulu County",21.31,-157.86,"Pacific/Honolulu"],
  ["ID","Idaho","Boise","Ada County",43.62,-116.20,"America/Boise"],
  ["IL","Illinois","Chicago","Cook County",41.88,-87.63,"America/Chicago"],
  ["IN","Indiana","Indianapolis","Marion County",39.77,-86.16,"America/Indiana/Indianapolis"],
  ["IA","Iowa","Des Moines","Polk County",41.59,-93.62,"America/Chicago"],
  ["KS","Kansas","Wichita","Sedgwick County",37.69,-97.34,"America/Chicago"],
  ["KY","Kentucky","Louisville","Jefferson County",38.25,-85.76,"America/Kentucky/Louisville"],
  ["LA","Louisiana","New Orleans","Orleans Parish",29.95,-90.07,"America/Chicago"],
  ["ME","Maine","Portland","Cumberland County",43.66,-70.26,"America/New_York"],
  ["MD","Maryland","Baltimore","Baltimore City",39.29,-76.61,"America/New_York"],
  ["MA","Massachusetts","Boston","Suffolk County",42.36,-71.06,"America/New_York"],
  ["MI","Michigan","Detroit","Wayne County",42.33,-83.05,"America/Detroit"],
  ["MN","Minnesota","Minneapolis","Hennepin County",44.98,-93.27,"America/Chicago"],
  ["MS","Mississippi","Jackson","Hinds County",32.30,-90.18,"America/Chicago"],
  ["MO","Missouri","Kansas City","Jackson County",39.10,-94.58,"America/Chicago"],
  ["MT","Montana","Billings","Yellowstone County",45.78,-108.50,"America/Denver"],
  ["NE","Nebraska","Omaha","Douglas County",41.26,-95.94,"America/Chicago"],
  ["NV","Nevada","Las Vegas","Clark County",36.17,-115.14,"America/Los_Angeles"],
  ["NH","New Hampshire","Manchester","Hillsborough County",42.99,-71.46,"America/New_York"],
  ["NJ","New Jersey","Trenton","Mercer County",40.22,-74.76,"America/New_York"],
  ["NM","New Mexico","Albuquerque","Bernalillo County",35.08,-106.65,"America/Denver"],
  ["NY","New York","New York","New York County",40.71,-74.01,"America/New_York"],
  ["NC","North Carolina","Charlotte","Mecklenburg County",35.23,-80.84,"America/New_York"],
  ["ND","North Dakota","Fargo","Cass County",46.88,-96.79,"America/Chicago"],
  ["OH","Ohio","Columbus","Franklin County",39.96,-83.00,"America/New_York"],
  ["OK","Oklahoma","Oklahoma City","Oklahoma County",35.47,-97.52,"America/Chicago"],
  ["OR","Oregon","Portland","Multnomah County",45.52,-122.68,"America/Los_Angeles"],
  ["PA","Pennsylvania","Philadelphia","Philadelphia County",39.95,-75.16,"America/New_York"],
  ["RI","Rhode Island","Providence","Providence County",41.82,-71.41,"America/New_York"],
  ["SC","South Carolina","Charleston","Charleston County",32.78,-79.93,"America/New_York"],
  ["SD","South Dakota","Sioux Falls","Minnehaha County",43.55,-96.73,"America/Chicago"],
  ["TN","Tennessee","Nashville","Davidson County",36.16,-86.78,"America/Chicago"],
  ["TX","Texas","Houston","Harris County",29.76,-95.37,"America/Chicago"],
  ["UT","Utah","Salt Lake City","Salt Lake County",40.76,-111.89,"America/Denver"],
  ["VT","Vermont","Burlington","Chittenden County",44.48,-73.21,"America/New_York"],
  ["VA","Virginia","Richmond","Richmond City",37.54,-77.44,"America/New_York"],
  ["WA","Washington","Seattle","King County",47.61,-122.33,"America/Los_Angeles"],
  ["WV","West Virginia","Charleston","Kanawha County",38.35,-81.63,"America/New_York"],
  ["WI","Wisconsin","Milwaukee","Milwaukee County",43.04,-87.91,"America/Chicago"],
  ["WY","Wyoming","Cheyenne","Laramie County",41.14,-104.82,"America/Denver"],
] as const;

export const US_EVENT_STATES = anchors.map(([code,name])=>({code,name}));
export function statePlaceAnchor(code: string) {
  const match = anchors.find(a => a[0] === code.toUpperCase() || a[1].toUpperCase() === code.toUpperCase());
  if (!match) return null;
  const [state, name, city, county, latitude, longitude] = match;
  return { state, name, city, county, latitude, longitude };
}
export function stateName(code: string) {
  return US_EVENT_STATES.find(s=>s.code===code.toUpperCase())?.name || code;
}
export function eventStateTimezone(code: string) {
  return anchors.find(a=>a[0]===code.toUpperCase())?.[6] || "America/New_York";
}

const extraAnchors = [
  ["FL","Florida","Miami","Miami-Dade County",25.76,-80.19,"America/New_York"],
  ["FL","Florida","Orlando","Orange County",28.54,-81.38,"America/New_York"],
  ["FL","Florida","Tampa","Hillsborough County",27.95,-82.46,"America/New_York"],
  ["FL","Florida","St. Augustine","St. Johns County",29.89,-81.31,"America/New_York"],
  ["CO","Colorado","Colorado Springs","El Paso County",38.83,-104.82,"America/Denver"],
  ["CA","California","San Diego","San Diego County",32.72,-117.16,"America/Los_Angeles"],
  ["CA","California","San Francisco","San Francisco County",37.77,-122.42,"America/Los_Angeles"],
  ["TX","Texas","Dallas","Dallas County",32.78,-96.80,"America/Chicago"],
  ["TX","Texas","Austin","Travis County",30.27,-97.74,"America/Chicago"],
  ["TX","Texas","San Antonio","Bexar County",29.42,-98.49,"America/Chicago"],
  ["PA","Pennsylvania","Pittsburgh","Allegheny County",40.44,-80.00,"America/New_York"],
  ["NC","North Carolina","Raleigh","Wake County",35.78,-78.64,"America/New_York"],
  ["NY","New York","Buffalo","Erie County",42.89,-78.88,"America/New_York"],
  ["NY","New York","Brooklyn","Kings County",40.68,-73.95,"America/New_York"],
] as const;

export const NATIONWIDE_DISCOVERY_MARKETS = [
  ...anchors.filter(a=>a[0]!=="PA" && a[0]!=="NJ"), ...extraAnchors,
].map(([state, name, city, county, latitude, longitude], index)=>({
  slug: `national-${city.toLowerCase().replace(/[^a-z0-9]+/g,"-")}-${state.toLowerCase()}`,
  name: `${city}, ${state}`,
  city, state, county_name: county, region: name, latitude, longitude,
  location_query: `${city}, ${name}, United States`,
  radius_miles: 35, market_tier: "expansion" as const,
  sync_frequency_hours: 96, sort_order: 200+index,
  city_anchors: [city], city_anchor_index: 0,
  max_queries_per_sync: 1, serp_cache_ttl_hours: 20,
  search_terms: ["pet events", "dog adoption events", "pet festivals", "animal rescue fundraisers", "dog meetups", "pet training and wellness events"],
  event_categories: ["Adoption","Social","Rescue","Festival","Community"],
  enabled: true,
}));

// Expand discovery into the towns members actually use. A scheduled job may
// add a bounded number of these city/state anchors without sending ZIPs,
// account identifiers, or member data to the event provider.
export function memberDemandMarket(cityInput:string,stateInput:string,index:number){
  const city=cityInput.trim().replace(/\s+/g," ");
  const state=US_EVENT_STATES.find(s=>s.code===stateInput.trim().toUpperCase()||s.name.toUpperCase()===stateInput.trim().toUpperCase());
  if(!state || city.length<2 || city.length>60 || !/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]*$/.test(city))return null;
  const slugCity=city.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  if(!slugCity)return null;
  return {
    slug:`national-member-${slugCity}-${state.code.toLowerCase()}`,
    name:`${city}, ${state.code}`,city,state:state.code,county_name:null,region:state.name,
    location_query:`${city}, ${state.name}, United States`,latitude:null,longitude:null,
    radius_miles:35,market_tier:"expansion" as const,sync_frequency_hours:96,
    sort_order:160+index,city_anchors:[city],city_anchor_index:0,max_queries_per_sync:1,
    serp_cache_ttl_hours:20,search_terms:["pet events","dog adoption events","animal rescue fundraisers","pet festivals","pet meetups"],
    event_categories:["Adoption","Social","Rescue","Festival","Community"],enabled:true,
  };
}
