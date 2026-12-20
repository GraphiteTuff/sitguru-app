import test from "node:test";
import assert from "node:assert/strict";
import {defaultSocialCaption,completeSocialCaption,captionFingerprint,validateCaptionBody,facebookGroupPostUrl} from "./social-caption";
import type {GuruDirectoryEntry} from "./matching";
const guru:GuruDirectoryEntry={id:"fixture",name:"Taylor E.",slug:"taylor",city:"Norfolk",state:"VA",photoUrl:null,serviceKeys:["pet_sitting","dog_walking","drop_in_visits","house_sitting"],serviceRadiusMiles:10,canPromote:true,canFeatureGuru:true,promotionKind:"guru",reason:"Ready"};
test("complete post preserves the exact share link and correct live services",()=>{
 const body=defaultSocialCaption(guru);
 assert.match(body,/Meet Your Local Norfolk Pet Care Guru – Taylor!/);
 for(const service of ["Pet Sitting","Dog Walking","Drop-In Visits","House Sitting"])assert.ok(body.includes("- "+service));
 assert.match(body,/completely FREE/);
 assert.match(body,/#NorfolkVA/);
 const url="https://www.sitguru.com/s/g/abcdefghijklmnop?via=facebook";
 assert.equal(completeSocialCaption(body,url).split("\n").at(-1),url);
 assert.equal(completeSocialCaption(body,url).match(/https:\/\//g)?.length,1);
});
test("discovery defaults never advertise an individual or listed services",()=>{
 const body=defaultSocialCaption({...guru,canFeatureGuru:false,promotionKind:"community"});
 assert.doesNotMatch(body,/Taylor|Dog Walking|Meet Your Local/);
 assert.match(body,/availability/);
});
test("no-service captions avoid guessed services and stale versions are invalidated",()=>{
 const empty={...guru,serviceKeys:[]};
 assert.doesNotMatch(defaultSocialCaption(empty),/- Dog Walking/);
 assert.notEqual(captionFingerprint(empty),captionFingerprint(guru));
 assert.notEqual(captionFingerprint({...guru,canFeatureGuru:false,promotionKind:"community"}),captionFingerprint(guru));
});
test("caption edits cannot replace the canonical share link",()=>{
 assert.throws(()=>validateCaptionBody("Click this different link https://example.com"));
 assert.equal(validateCaptionBody("  A friendly local promotional caption.  "),"A friendly local promotional caption.");
});
test("manual publication requires a Facebook post permalink and removes tracking params",()=>{
 assert.equal(facebookGroupPostUrl("https://m.facebook.com/groups/123/posts/456/?ref=abc"),"https://www.facebook.com/groups/123/posts/456");
 assert.throws(()=>facebookGroupPostUrl("https://facebook.com/groups/123"));
 assert.throws(()=>facebookGroupPostUrl("https://facebook.com.example.org/groups/123/posts/456"));
});
