import assert from "node:assert/strict";
import {test} from "node:test";
import {isCoachTShow,isNewEpisode,orderHomepageEpisodes,type HomepageEpisode} from "../homepage-podcast";
test("Coach T recognition uses show name rather than unrelated guest",()=>{
  assert.equal(isCoachTShow("Women Achieving Victory"),true);
  assert.equal(isCoachTShow("Coach T Podcast"),true);
  assert.equal(isCoachTShow("Another show"),false);
});
test("new indicator excludes future dates and expires after 72 hours",()=>{
  const now=Date.parse("2026-12-03T00:00:00Z");
  assert.equal(isNewEpisode("2026-12-02T00:00:00Z",now),true);
  assert.equal(isNewEpisode("2026-12-04T00:00:00Z",now),false);
  assert.equal(isNewEpisode("2026-11-30T00:00:00Z",now),false);
  assert.equal(isNewEpisode("invalid",now),false);
});
test("Coach T sorts ahead of other featured or new episodes",()=>{
  const base:HomepageEpisode={id:"other",title:"Other",show:"Other",image:null,duration:null,player:null,href:"/reads/podcasts/other",sponsored:false,featured:true,newEpisode:true,coachT:false};
  const coach={...base,id:"coach",coachT:true,featured:false,newEpisode:false};
  assert.deepEqual(orderHomepageEpisodes([base,coach]).map(x=>x.id),["coach","other"]);
});
