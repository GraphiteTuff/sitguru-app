import assert from "node:assert/strict";
import {test} from "node:test";
import {expansionTargets,plannedPillars,readResearchFocus,capstoneOutputs} from "./growth-program-plan";
import {lenses} from "./applied-growth";
test("each pillar is half of total hours and all four academic outputs remain",()=>{
 for(const p of plannedPillars) assert.equal(p.topics.reduce((s,[,v])=>s+Number(v),0),50);
 assert.equal(capstoneOutputs.length,4);
});
test("semester targets and per-student research focus are read without overriding academic records",()=>{
 assert.deepEqual(expansionTargets.map(x=>x.maximum),[4,12,20,30,50]);
 for(const lens of lenses) assert.equal(readResearchFocus({growthResearchFocus:lens}),lens);
 assert.equal(readResearchFocus({growthResearchFocus:"unknown"}),undefined);
});
import {playbookChapters,parsePlaybookFinding} from "./growth-program-plan";
test("all playbook chapters and semester editions preserve only reviewed summary",()=>{
 assert.equal(playbookChapters.length,17);
 const row=parsePlaybookFinding("Playbook • 2027-03-01 • Spring 2027 • Personalized CRM • Adopted • Reviewed results • next test");
 assert.equal(row.semester,"Spring 2027");assert.equal(row.status,"Adopted");assert.equal(row.summary,"Reviewed results • next test");
 assert.equal(parsePlaybookFinding("Playbook • 2026-12-21 • Legacy").summary,"Legacy");
});
