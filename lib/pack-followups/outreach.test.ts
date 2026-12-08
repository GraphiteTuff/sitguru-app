import assert from "node:assert/strict";
import {test} from "node:test";
import {outreachDraft,emailComposeLinks,outreachSummary} from "./outreach";

test("personalizes Guru welcome and profile assistance",()=>{
 const d=outreachDraft({name:"Example Guru",memberType:"guru",taskType:"profile"});
 assert.match(d.body,/^Hi Example,/);
 assert.match(d.subject,/Welcome/);
 assert.match(d.body,/profile/);
 assert.doesNotMatch(d.body,/since our last outreach/);
});
test("repeat contact uses check-in rather than another welcome",()=>{
 const d=outreachDraft({name:"Example Parent",memberType:"pet_parent",hasContact:true});
 assert.match(d.subject,/Checking in/);
 assert.match(d.body,/last outreach/);
});
test("compose links encode special characters and block extra query parameters",()=>{
 const links=emailComposeLinks("member@example.com","Hello & goodbye\nBcc: test","Thanks? & take care");
 const outlook=new URL(links.outlook);
 assert.equal(outlook.hostname,"outlook.office.com");
 assert.equal(outlook.searchParams.get("to"),"member@example.com");
 assert.equal(outlook.searchParams.get("body"),"Thanks? & take care");
 assert.equal(outlook.searchParams.get("bcc"),null);
 assert.equal(outlook.searchParams.get("subject"),"Hello & goodbye Bcc: test");
 assert.match(links.mail,/^mailto:member%40example.com\?/);
});
test("activity parsing distinguishes contact outcomes from ordinary notes",()=>{
 assert.deepEqual(outreachSummary("Outreach | email | reply_received | Thanked us"),{channel:"email",result:"reply_received",note:"Thanked us"});
 assert.equal(outreachSummary("Task reassigned"),null);
 assert.equal(outreachSummary("Outreach | email | opened | Draft only"),null);
});

test("outreach greets members with capitalized names",()=>{
 assert.match(outreachDraft({name:"jayden Fulton turner",memberType:"guru"}).body,/^Hi Jayden,/);
 assert.match(outreachDraft({name:"elenitsa vayos",memberType:"pet_parent"}).body,/^Hi Elenitsa,/);
});
