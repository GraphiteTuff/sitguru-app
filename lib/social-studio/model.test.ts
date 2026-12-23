import { test } from "node:test";
import assert from "node:assert/strict";
import {scopesFor,validDraft,canDirectPost,commercialDisclosureReady,reconcileBrandedForPrivacy,mp4Duration,type Creator} from "./model";
const creator:Creator={creator_nickname:"Creator",privacy_level_options:["SELF_ONLY","PUBLIC_TO_EVERYONE"],comment_disabled:true,duet_disabled:true,stitch_disabled:true,max_video_post_duration_sec:120};
test("direct publish requires a separate explicit scope",()=>{assert.equal(scopesFor(false).includes("video.publish"),false);assert.equal(scopesFor(true).includes("video.publish"),true);});
test("private planner validates captions and dates",()=>{
  assert.deepEqual(validDraft("  My pets  ","2027-01-11"),{caption:"My pets",planned_for:"2027-01-11"});
  for(const caption of ["",null,"x".repeat(2201)])assert.throws(()=>validDraft(caption,null));
  for(const date of ["2027-02-30","tomorrow","2027-01-1",undefined])assert.throws(()=>validDraft("Idea",date));
});
test("private sandbox and explicit creator choices",()=>{
  assert.equal(canDirectPost("sandbox",creator,"SELF_ONLY",true,20,false,false),true);
  assert.equal(canDirectPost("sandbox",creator,"PUBLIC_TO_EVERYONE",true,20,false,false),false);
  assert.equal(canDirectPost("production",creator,"SELF_ONLY",true,20,true,false),false);
  assert.equal(canDirectPost("production",creator,"PUBLIC_TO_EVERYONE",false,20,false,false),false);
  assert.equal(canDirectPost("production",creator,"PUBLIC_TO_EVERYONE",true,121,false,false),false);
  assert.equal(canDirectPost("production",creator,"MUTUAL_FOLLOW_FRIENDS",true,20,false,false),false);
  assert.equal(canDirectPost("production",creator,"PUBLIC_TO_EVERYONE",true,20,false,false,true),false);
  assert.equal(canDirectPost("production",creator,"PUBLIC_TO_EVERYONE",true,20,false,true,true),true);
  assert.equal(canDirectPost("production",creator,"PUBLIC_TO_EVERYONE",true,20,true,false,true),true);
  assert.equal(canDirectPost("production",creator,"SELF_ONLY",true,20,true,false,true),false);
});
test("commercial disclosure stays off until a brand choice is made",()=>{
  assert.equal(commercialDisclosureReady(false,false,false),true);
  assert.equal(commercialDisclosureReady(false,true,false),false);
  assert.equal(commercialDisclosureReady(true,false,false),false);
  assert.equal(commercialDisclosureReady(true,true,false),true);
  assert.equal(commercialDisclosureReady(true,false,true),true);
  assert.equal(commercialDisclosureReady(true,true,true),true);
});
test("SELF_ONLY privacy clears branded content instead of leaving a hidden conflict",()=>{
  assert.equal(reconcileBrandedForPrivacy("SELF_ONLY",true),false);
  assert.equal(reconcileBrandedForPrivacy("PUBLIC_TO_EVERYONE",true),true);
});

test("duration comes from movie header rather than caller input",()=>{
  const bytes=new Uint8Array(48),dv=new DataView(bytes.buffer);
  const box=(at:number,size:number,name:string)=>{dv.setUint32(at,size);bytes.set([...name].map(c=>c.charCodeAt(0)),at+4);};
  box(0,48,"moov");box(8,40,"mvhd");dv.setUint32(28,1000);dv.setUint32(32,12500);
  assert.equal(mp4Duration(bytes),12.5);
  assert.throws(()=>mp4Duration(bytes.subarray(0,30)));
});
