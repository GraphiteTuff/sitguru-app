/** Existing approved business logo assets, matched by exact normalized name. */
const logos:Record<string,string>={
 "acorn valley pet boarding":"acorn-valley-pet-boarding.png",
 "crimson cat studios":"crimson-cat-studios.png",
 "doylestown animal medical clinic":"doylestown-animal-medical-clinic.png",
 "outcast rescue":"outcast-rescue.webp","zeppa studios":"zeppa-studios.png",
 "annabels touch chiropractic":"annabels-touch-chiropractic.png",
};
export function partnerBrandPhotos(name:string):string[]{
 const key=name.toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim();
 return logos[key]?["/images/partners/"+logos[key]]:[];
}
