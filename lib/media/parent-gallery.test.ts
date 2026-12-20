import test from "node:test";
import assert from "node:assert/strict";
import { eligible, extension, isVideo, reportUrl } from "./parent-gallery";

test("photo and video types and limits",()=>{
  assert.equal(extension({type:"video/quicktime",size:30*1024*1024}),"mov");
  assert.equal(extension({type:"image/jpeg",size:5*1024*1024}),"jpg");
  for (const type of ["text/html","image/svg+xml","constructor",""]) assert.throws(()=>extension({type,size:100}));
  for (const size of [0,5242881]) assert.throws(()=>extension({type:"image/png",size}));
  assert.throws(()=>extension({type:"video/mp4",size:31457281}));
  assert.ok(isVideo("abc.MOV?token=foo"));
  assert.ok(!isVideo("abc.jpg?token=abc.mp4"));
});

test("shared access binds recipient, booking owner, pet and status",()=>{
  const b = {id:"b",customer_id:"owner",pet_id:"pet",guru_id:"g",sitter_id:"old",status:"confirmed",booking_status:null};
  assert.ok(eligible(b,"owner","pet","g"));
  assert.ok(!eligible(b,"other","pet","g"));
  assert.ok(!eligible(b,"owner","other","g"));
  assert.ok(!eligible(b,"owner","pet","old"));
  assert.ok(!eligible({...b,booking_status:"cancelled"},"owner","pet","g"));
  assert.ok(eligible({...b,guru_id:null},"owner","pet","old"));
});

test("only accept media from SitGuru report buckets",()=>{
  const origin = "https://example.supabase.co";
  const path = "/storage/v1/object/public/visit-updates/abc.jpg";
  assert.ok(reportUrl(origin+path,origin));
  assert.ok(!reportUrl(origin+".bad.com"+path,origin));
  assert.ok(!reportUrl(origin+path.replace("visit-updates","other"),origin));
  assert.ok(!reportUrl("data:image/png,example",origin));
});
