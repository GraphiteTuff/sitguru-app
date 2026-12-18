import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { publicSocialMetadata,socialCardPath,guruCardPathFromUrl,guruMeetCta,type PublicSocialCard } from "./metadata";
import { renderPublicSocialCard, allCardServices, serviceTextLayers, personalizedCardCta } from "./card-image";
const card:PublicSocialCard={kind:"guru",slug:"alex-rivera-12345678",name:"Alex Rivera",location:"Brooklyn, NY",eyebrow:"MEET YOUR LOCAL GURU",detail:"Pet Sitting • Dog Walking",title:"Meet Alex Rivera on SitGuru",description:"Explore Alex's pet care services",callToAction:"Scan to view this Guru",footer:"See services and profile details.",pageUrl:"https://www.sitguru.com/guru/alex-rivera-12345678",qrUrl:"https://www.sitguru.com/guru/alex-rivera-12345678",photos:[]};
test("large branded preview replaces icon and uses safe public URLs",()=>{
 const meta=publicSocialMetadata(card),image=Array.isArray(meta.openGraph?.images)?meta.openGraph.images[0]:null;
 assert.ok(image&&typeof image==="object"&&"width" in image);
 assert.equal(image.width,1200);assert.equal(image.height,630);
 assert.equal(String(image.url),"https://www.sitguru.com/api/social-card/guru/alex-rivera-12345678/landscape?v=friendly-20261207-v4-profile");
 assert.equal(meta.twitter?.card,"summary_large_image");
 assert.deepEqual(publicSocialMetadata(null),{});
 assert.equal(socialCardPath("guru","../private"),"");
 assert.equal(guruCardPathFromUrl(card.pageUrl),"/api/social-card/guru/alex-rivera-12345678/portrait?v=friendly-20261207-v4-profile");
});
test("both complete card formats render with and without a photo",async()=>{
 const photo=await sharp({create:{width:120,height:240,channels:3,background:"#B96545"}}).png().toBuffer();
 for(const [format,width,height] of [["landscape",1200,630],["portrait",1080,1350]] as const)
 for(const asset of [photo,null]){
   const png=await renderPublicSocialCard(card,format,asset),meta=await sharp(png).metadata();
   assert.equal(meta.format,"png");assert.equal(meta.width,width);assert.equal(meta.height,height);assert.ok(png.length>10000);
 }
});

test("every service from a public profile has a visible text layer in both card formats",async()=>{
  const services=["Dog Walking","Pet Sitting","Drop-In Visits","House Sitting","Doggy Day Care","Boarding","Cat Care","Pet Taxi","Medication Help","Training Support","Custom Care"];
  const full={...card,services:[...services,"Dog Walking"],experienceYears:6};
  assert.deepEqual(allCardServices(full),services);
  for(const portrait of [true,false]){
    const layers=serviceTextLayers(allCardServices(full),portrait);
    assert.equal(layers.length,services.length);
    assert.deepEqual(layers.map(layer=>layer.value),services);
    assert.ok(layers.every(layer=>layer.top+(layer.maxHeight||0)<(portrait?820:407)));
    const image=await renderPublicSocialCard(full,portrait?"portrait":"landscape",null);
    assert.equal((await sharp(image).metadata()).format,"png");
  }
});

test("every real Guru uses a personalized first-name CTA, not a hard-coded name",()=>{
  assert.equal(guruMeetCta("Kara"),"Scan to Meet Kara Today!");
  assert.equal(guruMeetCta("kara"),"Scan to Meet Kara Today!");
  assert.equal(guruMeetCta("Nyaisha C."),"Scan to Meet Nyaisha Today!");
  assert.equal(personalizedCardCta({...card,name:"Kara"}),"Scan to Meet Kara Today!");
  assert.equal(personalizedCardCta({...card,kind:"guru-match",name:"Nyaisha C."}),"Scan to Meet Nyaisha Today!");
  assert.equal(personalizedCardCta({...card,kind:"guru-match",community:true}),"Scan to Explore Local Pet Care!");
  assert.equal(personalizedCardCta({...card,kind:"partner"}),"Scan to Meet Our Partner!");
});
test("friendly template also renders Partner and community cards with long names",async()=>{
  for(const format of ["portrait","landscape"] as const){
    const png=await renderPublicSocialCard({...card,kind:"partner",name:"Annabel's Touch Chiropractic",services:[],detail:"Pet wellness",experienceYears:null},format,null);
    assert.equal((await sharp(png).metadata()).format,"png");
  }
});


test("shared Guru Match hero is isolated from global portal header overrides",async()=>{
  const {readFile}=await import("node:fs/promises");
  const board=await readFile("components/guru-match/GuruMatchBoard.tsx","utf8");
  const css=await readFile("app/globals.css","utf8");
  assert.match(board,/<section data-guru-match-hero="true" aria-labelledby="guru-match-title"/);
  assert.match(board,/<h1 id="guru-match-title"/);
  assert.match(css,/\[data-guru-match-hero="true"\]\s*\{\s*background:\s*linear-gradient[^;]+!important/);
  assert.match(css,/\[data-guru-match-hero="true"\] h1\s*\{\s*color: #ffffff !important/);
  assert.match(css,/\[data-guru-match-hero="true"\] summary\s*\{\s*color: #e5f7f0 !important/);
});

test("poster version is shared by preview, download and delivery routes",async()=>{
  const {readFile}=await import("node:fs/promises");
  const service=await readFile("lib/guru-match/service.ts","utf8");
  const share=await readFile("components/guru/GuruProfileShare.tsx","utf8");
  const actions=await readFile("components/social/SocialCardActions.tsx","utf8");
  assert.match(service,/guruMatchCardImage=.*SOCIAL_CARD_VERSION/);
  assert.match(share,/<img src=\{cardHref\}/);
  assert.match(actions,/CardDeliveryActions imageHref=\{imageHref\}/);
  assert.match(actions,/src=\{imageHref\+/);
});


test("customer-facing Guru pages retain the poster and QR, without promotional distribution controls",async()=>{
 const {readFile}=await import("node:fs/promises");
 const profile=await readFile("app/guru/[slug]/_profile-page.tsx","utf8");
 const intro=await readFile("app/s/g/[code]/page.tsx","utf8");
 const promote=await readFile("app/guru/dashboard/promote/page.tsx","utf8");
 assert.doesNotMatch(profile,/<GuruProfileShare\b|#share-guru-profile|<SocialCardActions\b/);
 assert.doesNotMatch(intro,/<SocialCardActions\b|<CardDeliveryActions\b/);
 const poster=await readFile("components/guru/GuruPublicPoster.tsx","utf8");
 assert.match(profile,/<GuruPublicPoster\b/);
 assert.match(intro,/<GuruPublicPoster\b/);
 assert.match(poster,/<img src=\{cardHref\}/);
 assert.match(poster,/<GuruScanQr qrHref=\{qrHref\}/);
 assert.doesNotMatch(poster,/<button\b|<SocialCardActions\b|<CardDeliveryActions\b|navigator\.share|navigator\.clipboard|\bdownload=/);
 assert.match(profile,/<PublicPlanCare\b/);
 assert.match(profile,/Reviews from Pet Parents/);
 assert.match(profile,/export async function getGuruSocialCardData/);
 assert.match(intro,/publicSocialMetadata/);
 assert.match(intro,/intent=profile/);
 assert.match(promote,/<GuruProfileShare\b/);
 for(const route of ["app/admin/growth/guru-match/page.tsx","app/manager/community-studio/guru-match/page.tsx","app/intern/community-studio/guru-match/page.tsx"]){
  const source=await readFile(route,"utf8");
  assert.match(source,/<GuruMatchBoard\b/);
  assert.match(source,/requireGrowthWorkplace/);
 }
});


test("standalone in-person QR is rendered below the poster on public and owner pages",async()=>{
 const {readFile}=await import("node:fs/promises");
 const [poster,share,panel,route,tracked,mobile,profile,dashboard]=await Promise.all([
  readFile("components/guru/GuruPublicPoster.tsx","utf8"),
  readFile("components/guru/GuruProfileShare.tsx","utf8"),
  readFile("components/guru/GuruScanQr.tsx","utf8"),
  readFile("app/api/guru/profile-qr/route.ts","utf8"),
  readFile("app/api/guru-match/qr/[code]/route.ts","utf8"),
  readFile("sitguru-mobile/src/components/guru/GuruPresentationCard.tsx","utf8"),
  readFile("sitguru-mobile/src/app/guru-profile.tsx","utf8"),
  readFile("sitguru-mobile/src/app/guru-dashboard.tsx","utf8"),
 ]);
 for(const source of [poster,share]){
  assert.ok(source.indexOf("<GuruScanQr")>source.indexOf("<img src={cardHref}"));
  assert.match(source,/\{qrHref\?<GuruScanQr/);
  assert.doesNotMatch(source,/qrHref && !showPoster/);
 }
 assert.match(panel,/<img src=\{qrHref\} width=\{640\} height=\{640\}/);
 assert.match(panel,/Tap to enlarge QR code/);
 assert.doesNotMatch(panel,/navigator\.share|navigator\.clipboard|download=/);
 assert.match(route,/getGuruPublicQrUrl\(slug\)/);
 assert.match(tracked,/findApprovedShare\(code\)/);
 assert.match(mobile,/Show full-screen QR code/);
 assert.match(mobile,/presentationStyle="fullScreen"/);
 assert.match(profile,/<GuruPresentationCard/);
 assert.match(dashboard,/My QR Code/);
 assert.match(dashboard,/guru-my-qr/);
});

test("high-resolution QR uses a white quiet zone and actual public-profile payload",async()=>{
 const {renderGuruQrPng,GURU_QR_SIZE}=await import("../guru/profile-qr");
 const QRCode=(await import("qrcode")).default;
 const png=await renderGuruQrPng(card.pageUrl);
 const raw=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(raw.info.width,GURU_QR_SIZE);
 assert.equal(raw.info.height,GURU_QR_SIZE);
 const matrix=QRCode.create(card.pageUrl,{errorCorrectionLevel:"H"}).modules;
 const step=GURU_QR_SIZE/(matrix.size+8);
 for(let y=0;y<matrix.size;y++)for(let x=0;x<matrix.size;x++){
  const px=Math.floor((x+4.5)*step),py=Math.floor((y+4.5)*step);
  const index=(py*GURU_QR_SIZE+px)*raw.info.channels;
  assert.equal(raw.data[index]<128,Boolean(matrix.get(y,x)));
 }
 assert.ok(raw.data[0]>240&&raw.data[1]>240&&raw.data[2]>240);
});


test("personal QR referrals use a stable verified-owner code and a separate scan route",async()=>{
 const {guruQrReferralCode,guruQrScanUrl,guruQrCookieValues,skipGuruQrTraffic}=await import("../referrals/guru-qr-contract");
 const id="c0000000-0000-4000-8000-000000000001";
 const code=guruQrReferralCode(id);
 assert.match(code,/^SGQR-[A-F0-9]{32}$/);
 assert.equal(guruQrReferralCode(id.toUpperCase()),code);
 assert.notEqual(guruQrReferralCode("c0000000-0000-4000-8000-000000000002"),code);
 assert.throws(()=>guruQrReferralCode("invalid"));
 assert.equal(guruQrScanUrl("nyaisha-cabrera-8f471b8b",true),"https://www.sitguru.com/go/guru-qr/nyaisha-cabrera-8f471b8b");
 assert.equal(guruQrScanUrl("demo",false),"https://www.sitguru.com/guru/demo");
 assert.equal(guruQrScanUrl("../private",true),"");
 assert.equal(guruQrCookieValues(code).sitguru_referral_code,code);
 assert.equal(guruQrCookieValues(code).sitguru_referral_medium,"qr");
 assert.equal(skipGuruQrTraffic(new Headers({"user-agent":"Mozilla/5.0"})),false);
 assert.equal(skipGuruQrTraffic(new Headers({"user-agent":"Googlebot"})),true);
 assert.equal(skipGuruQrTraffic(new Headers({"user-agent":"Mozilla/5.0","purpose":"prefetch"})),true);
});
test("QR referral routing and reports use the existing registry, owner scope, and canonical signup relationships",async()=>{
 const {readFile}=await import("node:fs/promises");
 const [route,registry,profile,signup,report,me,mobile,bookings]=await Promise.all([
  readFile("app/go/guru-qr/[slug]/route.ts","utf8"),
  readFile("lib/referrals/guru-qr.ts","utf8"),
  readFile("app/guru/[slug]/_profile-page.tsx","utf8"),
  readFile("app/signup/page.tsx","utf8"),
  readFile("lib/referrals/growth-report.ts","utf8"),
  readFile("app/api/referrals/guru-qr/me/route.ts","utf8"),
  readFile("sitguru-mobile/src/app/guru-my-qr.tsx","utf8"),
  readFile("lib/referrals/guru-qr-outcomes.ts","utf8"),
 ]);
 assert.match(route,/skipGuruQrTraffic/);
 assert.match(route,/viewer\?\.user.id===identity.ownerUserId/);
 assert.match(route,/publisherClaimCookie/);
 assert.match(route,/sitguru_ambassador_code/);
 assert.match(registry,/payout_eligible:false/);
 assert.match(registry,/canonical.legacy_referral_code_id!==registry.id/);
 assert.match(registry,/event_type:"qr_scan"/);
 assert.match(profile,/qrUrl:guruQrScanUrl/);
 assert.match(signup,/readCookie\("sitguru_referral_code"\)/);
 assert.match(report,/loadGuruQrBookingOutcomes\(relationships\)/);
 assert.match(me,/identity.ownerUserId!==actor.user.id/);
 assert.match(me,/\.eq\("referrer_user_id",actor.user.id\)/);
 assert.match(mobile,/\/api\/referrals\/guru-qr\/me/);
 assert.match(bookings,/\.eq\("status","completed"\)/);
 assert.doesNotMatch(bookings,/\.insert\(|\.update\(/);
});


test("QR signup attribution respects disabled codes, locked prior referrals, and Pet Parent reward boundaries",async()=>{
 const {readFile}=await import("node:fs/promises");
 const provision=await readFile("app/api/auth/provision-signup/route.ts","utf8");
 const report=await readFile("lib/referrals/growth-report.ts","utf8");
 assert.match(provision,/registry.status!=="active"/);
 assert.match(provision,/prior.canonical_code_id!==owner.canonicalCodeId/);
 assert.match(provision,/GURU_QR_CODE_PATTERN.test\(owner.code\)&&intent!=="guru"&&intent!=="both"/);
 assert.match(report,/QR conversions use the locked relationship/);
});

test("profile-only introductions render personalized cards without requiring configured services",async()=>{
 const intro:PublicSocialCard={...card,kind:"guru-match",name:"Vanessa Quinonez",profileOnly:true,services:[],detail:"View profile",footer:"View profile · no booking offer."};
 const photo=await sharp({create:{width:120,height:240,channels:3,background:"#B96545"}}).png().toBuffer();
 assert.equal(personalizedCardCta(intro),"Scan to Meet Vanessa Today!");
 for(const format of ["portrait","landscape"] as const){
   const png=await renderPublicSocialCard(intro,format,photo);
   const meta=await sharp(png).metadata();
   assert.equal(meta.format,"png");
   assert.equal(meta.width,format==="portrait"?1080:1200);
   assert.equal(meta.height,format==="portrait"?1350:630);
 }
});
