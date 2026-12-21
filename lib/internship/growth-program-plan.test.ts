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
