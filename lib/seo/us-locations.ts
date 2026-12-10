/** US state and District of Columbia codes. No claim of local provider supply. */
export const US_STATES = [
 ["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],["DE","Delaware"],["DC","District of Columbia"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"],
] as const;
export function normalizeUsState(raw:unknown):string|null {
 if(typeof raw!=="string")return null;
 const key=raw.trim().replace(/\./g,"").toLowerCase();
 return US_STATES.find(([code,name])=>code.toLowerCase()===key||name.toLowerCase()===key)?.[0]??null;
}
export function citySlug(raw:unknown):string|null{
 if(typeof raw!=="string")return null;
 const name=raw.trim();
 if(name.length<2||name.length>85||!/\p{L}/u.test(name)||!/^[\p{L}\p{M} .'\u2019-]+$/u.test(name))return null;
 const slug=name.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/['\u2019]/g,"").replace(/[^a-z]+/g,"-").replace(/^-+|-+$/g,"");
 return slug.length>=2&&slug.length<=80&&!slug.startsWith("us-state-")?slug:null;
}
export function titleCity(slug:string){return slug.split("-").map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ");}
export function stateSlug(code:string){return "us-state-"+code.toLowerCase();}
