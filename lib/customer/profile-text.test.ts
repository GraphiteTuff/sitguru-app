import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {profileParagraphs,profileTextAreaRows,isLongProfileText} from "./profile-text";

const normalize=(s:string)=>s.replace(/\s+/g," ").trim();

test("a lengthy bio becomes readable paragraphs without omitting or rewriting any words",()=>{
 const text=Array.from({length:12},(_,i)=>"This is sentence "+(i+1)+". Our pets enjoy being with familiar people and having a consistent routine.").join(" ");
 const paragraphs=profileParagraphs(text);
 assert.ok(paragraphs.length>1);
 assert.equal(normalize(paragraphs.join(" ")),normalize(text));
});

test("existing instructions and lists keep their wording, order and explicit line breaks",()=>{
 const text="Feeding:\r\n- Morning: 1.5 cups\r\n- Evening: 1 cup\r\n\r\nMedication:\r\nDo not give an extra dose.\r\n8 a.m. — follow the written plan.";
 assert.deepEqual(profileParagraphs(text),["Feeding:\n- Morning: 1.5 cups\n- Evening: 1 cup","Medication:\nDo not give an extra dose.\n8 a.m. — follow the written plan."]);
 assert.deepEqual(profileParagraphs("   "),[]);
 assert.deepEqual(profileParagraphs("<b>Plain user text</b>"),["<b>Plain user text</b>"]);
 assert.equal(profileTextAreaRows("Short note"),4);
 assert.ok(profileTextAreaRows("Long note ".repeat(70))>4);
 assert.equal(profileTextAreaRows("Long note ".repeat(500)),12);
 assert.equal(isLongProfileText("Short note"),false);
 assert.equal(isLongProfileText("Long note ".repeat(30)),true);
});

test("profile views render the same plain-text component, while long care fields remain editable",async()=>{
 const [view,preview,editor,display]=await Promise.all([
  readFile("components/customer/CustomerProfileView.tsx","utf8"),
  readFile("app/admin/petparents/[id]/public-profile-preview/page.tsx","utf8"),
  readFile("components/customer/MultiPetProfileCenter.tsx","utf8"),
  readFile("components/customer/ReadableProfileText.tsx","utf8"),
 ]);
 assert.match(view,/<ReadableProfileText value=\{careNotes\}/);
 for(const key of ["publicBio","petNotes","carePreferences"])assert.ok(preview.includes("<ReadableProfileText value={"+key+"}"));
 assert.match(display,/whitespace-pre-wrap/);
 assert.doesNotMatch(display,/dangerouslySetInnerHTML|line-clamp|truncate|<details/);
 assert.match(editor,/profileTextAreaRows/);
 assert.match(editor,/value=\{form\.medical_notes\}/);
 assert.match(editor,/value=\{form\.safety_notes\}/);
});
