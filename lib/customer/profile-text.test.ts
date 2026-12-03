import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {profileParagraphs,profileTextPreview} from "./profile-text";
const normalize=(s:string)=>s.replace(/\s+/g," ").trim();

test("long bios become readable paragraphs without omitting or rewriting words",()=>{
 const text=Array.from({length:12},(_,i)=>"This is sentence "+(i+1)+". Our pets enjoy being with familiar people and having a consistent routine.").join(" ");
 const paragraphs=profileParagraphs(text);
 assert.ok(paragraphs.length>1);
 assert.equal(normalize(paragraphs.join(" ")),normalize(text));
 assert.equal(profileTextPreview(text).shortened,true);
 assert.ok(profileTextPreview(text).text.length<=181);
 assert.deepEqual(profileTextPreview("Short bio."),{text:"Short bio.",shortened:false});
});
test("existing care instructions preserve wording, ordering and line breaks",()=>{
 const text="Feeding:\r\n- Morning: 1.5 cups\r\n- Evening: 1 cup\r\n\r\nMedication:\r\nDo not give an extra dose.\r\n8 a.m. — follow the written plan.";
 assert.deepEqual(profileParagraphs(text),["Feeding:\n- Morning: 1.5 cups\n- Evening: 1 cup","Medication:\nDo not give an extra dose.\n8 a.m. — follow the written plan."]);
 assert.deepEqual(profileParagraphs("   "),[]);
 assert.deepEqual(profileParagraphs("<b>Plain user text</b>"),["<b>Plain user text</b>"]);
});
test("customer-facing Guru page uses a short hero intro and always-visible full biography",async()=>{
 const [view,guru,intro,display]=await Promise.all([
  readFile("components/customer/CustomerProfileView.tsx","utf8"),
  readFile("app/guru/[slug]/_profile-page.tsx","utf8"),
  readFile("app/s/g/[code]/page.tsx","utf8"),
  readFile("components/customer/ReadableProfileText.tsx","utf8"),
 ]);
 assert.match(view,/<ReadableProfileText value=\{careNotes\}/);
 assert.match(guru,/href="#guru-about"/);
 assert.match(guru,/id="guru-about"/);
 assert.match(guru,/<ReadableProfileText value=\{friendlyBio\}/);
 assert.match(guru,/<ReadableProfileText value=\{bioPreview.text\}/);
 assert.match(guru,/<GuruPublicPoster\b/);
 assert.match(guru,/<PublicPlanCare\b/);
 assert.match(intro,/<ReadableProfileText value=\{share.guru.intro/);
 assert.match(display,/whitespace-pre-wrap/);
 assert.doesNotMatch(display,/dangerouslySetInnerHTML|line-clamp|truncate|<details/);
});
