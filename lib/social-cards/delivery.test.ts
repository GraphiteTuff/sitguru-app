import assert from "node:assert/strict";
import test from "node:test";
import {deliveryProfileUrl,deliveryEventSource,deliveryMessage,smsComposerUrl,emailComposerUrl,brandedEmailDraft,brandedEmailHtml,socialComposerUrl,DELIVERY_CHANNELS} from "./delivery";
const data={title:"Meet Nyaisha C. on SitGuru",url:"https://www.sitguru.com/s/g/abcdefghijklmnop?via=sms",location:"Brooklyn, NY",services:["Pet Sitting","Dog Walking","Drop-In Visits","House Sitting"],experienceYears:8};
test("every supported platform has a deliberate target and channel attribution",()=>{
  for(const c of DELIVERY_CHANNELS){const url=deliveryProfileUrl(data.url,c);assert.equal(new URL(url).searchParams.get("via"),c);assert.ok(socialComposerUrl(c,{...data,url}));}
  assert.equal(deliveryProfileUrl("https://evil.example/guru/abc","sms"),"");
  assert.equal(deliveryEventSource("sms"),"other");assert.equal(deliveryEventSource("facebook"),"facebook");
});
test("SMS has all services and a profile link, with platform URI delimiters",()=>{
  const body=deliveryMessage(data);for(const s of data.services)assert.ok(body.includes(s));assert.ok(body.includes(data.url));
  assert.equal(smsComposerUrl(body),"sms:?body="+encodeURIComponent(body));
  assert.equal(smsComposerUrl(body,true),"sms:&body="+encodeURIComponent(body));
});
test("email includes subject and an inline full card, with HTML escaping",()=>{
  const draft=brandedEmailDraft(data,"aGVsbG8=");assert.match(draft,/X-Unsent: 1/);assert.match(draft,/Subject: =\?UTF-8\?B\?/);assert.match(draft,/Content-ID: <sitguru-card@promotion>/);assert.match(draft,/Content-Type: image\/png/);assert.match(draft,/aGVsbG8=/);
  const html=brandedEmailHtml({...data,title:"<script> & test"});assert.ok(!html.includes("<script>"));assert.ok(html.includes("cid:sitguru-card@promotion"));for(const s of data.services)assert.ok(html.includes(s));
  assert.match(emailComposerUrl(data),/^mailto:\?subject=/);
});
