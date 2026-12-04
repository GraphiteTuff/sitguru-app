import assert from "node:assert/strict";
import {test} from "node:test";
import {isCoachTShow,isNewEpisode,orderHomepageEpisodes,selectHomepageShows,publicDirectAudioUrl,canPlayEpisode,type HomepageEpisode} from "../homepage-podcast";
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

test("native audio only maps explicit public HTTPS file URLs",()=>{
 assert.equal(publicDirectAudioUrl("https://media.example.com/ep.mp3"),"https://media.example.com/ep.mp3");
 for(const url of ["http://media.example.com/ep.mp3","https://localhost/ep.mp3","https://127.0.0.1/ep.mp3","https://private.local/ep.mp3","https://user:pass@media.example.com/ep.mp3","https://media.example.com/episode","https://media.example.com/ep.mp3?token=private","https://media.example.com/ep.mp3?X-Amz-Signature=private","javascript:alert(1)"])assert.equal(publicDirectAudioUrl(url),null,url);
});
test("native audio and approved embeds can both open the shared player",()=>{
 const item:HomepageEpisode={id:"one",title:"Episode",show:"Show",image:null,duration:null,player:null,href:"/reads/podcasts/one",sponsored:false,featured:false,newEpisode:false,coachT:false};
 assert.equal(canPlayEpisode(item),false);
 assert.equal(canPlayEpisode({...item,audioUrl:"https://media.example.com/ep.mp3"}),true);
 assert.equal(canPlayEpisode({...item,player:"https://open.spotify.com/embed/episode/123"}),true);
});

test("homepage shows are unique and founding creator ranks first",()=>{
 const base:HomepageEpisode={id:"1",title:"Episode",show:"Pet Care Show",image:null,duration:null,player:null,href:"/reads/podcasts/1",sponsored:false,featured:false,newEpisode:false,coachT:false};
 const coach={...base,id:"3",show:"War2Wisdom",coachT:true};
 assert.equal(isCoachTShow("War 2 Wisdom"),true);
 assert.deepEqual(selectHomepageShows([base,{...base,id:"2",show:"Pet care show"},coach]).map(x=>x.id),["3","1"]);
});
