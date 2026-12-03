import {guruFirstName} from "@/lib/guru-match/public-intro";

/** Personal, customer-facing copy. Never invent reviews or gallery contents. */
export function guruExperienceCopy(publicName:string,hasReviews=false,canBook=true){
 const name=guruFirstName(publicName);
 const subject=name==="your Guru"?"Your Guru":name;
 return {
  pawReportTitle:"Never Miss a Paw-some Moment!",
  pawReportDescription:canBook
   ? subject+" will share adorable photos and personalized updates of your pet, keeping you connected and giving you peace of mind."
   : "When care is available, look forward to photos and personalized updates of your pet from "+name+", keeping you connected and giving you peace of mind.",
  galleryTitle:"Life with Pets",
  galleryDescription:"Discover "+name+"’s love for animals and imagine the happy adventures, special moments and furry friendships awaiting your pet.",
  galleryEmpty:"More paw-some moments coming soon!",
  reviewsTitle:"Happy Pets. Happy Pet Parents.",
  reviewsDescription:hasReviews
   ? "Discover experiences from fellow Pet Parents and the loving care your pet can look forward to with "+name+"."
   : "Imagine the loving care your pet can look forward to with "+name+".",
  reviewsEmpty:"Your pet’s next favorite friendship starts here!",
 };
}
