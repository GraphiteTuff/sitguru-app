import assert from "node:assert/strict";
import {test} from "node:test";
import {isCoachTShow,isNewEpisode,orderHomepageEpisodes,selectHomepageShows,publicDirectAudioUrl,canPlayEpisode,type HomepageEpisode} from "../homepage-podcast";
test("Coach T recognition uses show name rather than unrelated guest",()=>{
  assert.equal(isCoachTShow("Women Achieving Victory"),true);
  assert.equal(isCoachTShow("Coach T Podcast"),true);
  assert.equal(isCoachTShow("Women Achieving Victory Everywhere (WAVE)"),true);
  assert.equal(isCoachTShow("Tanikwa S. Matthews"),true);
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

import {PODCAST_RECRUITMENT_TOPICS,getPodcastRecruitmentTopic,podcastRecruitmentHref,buildHomepagePodcastRail,resolvePodcastRecruitmentTopic} from "../podcast-recruitment-topics";
test("recruitment categories have short unique labels and canonical intake links",()=>{
 assert.equal(PODCAST_RECRUITMENT_TOPICS.length,13);
 assert.equal(new Set(PODCAST_RECRUITMENT_TOPICS.map(t=>t.slug)).size,13);
 for(const topic of PODCAST_RECRUITMENT_TOPICS){
  assert.ok(topic.label.length<20,topic.label);
  assert.equal(getPodcastRecruitmentTopic(topic.slug),topic);
  assert.equal(new URL(podcastRecruitmentHref(topic),"https://www.sitguru.com").searchParams.get("topic"),topic.slug);
 }
 assert.equal(getPodcastRecruitmentTopic(["pet-wellness"]),undefined);
 assert.equal(getPodcastRecruitmentTopic("unknown"),undefined);
});
test("homepage contains eight initial slots in the approved order",()=>{
 const rail=buildHomepagePodcastRail([]);
 assert.equal(rail.length,8);
 assert.equal(rail[0].kind,"founding");
 assert.deepEqual(rail.slice(1).map(entry=>entry.kind==="topic"?entry.topic.label:null),["Pet Wellness","Training & Behavior","Inside the Pack","Vet & Health Tips","Cat Life & Care","Pet Nutrition","Rescue & Adoption"]);
});
test("real shows replace only their matching invitations; founding creator stays first",()=>{
 const founder={coachT:true,id:"coach"};
 const cats={coachT:false,id:"cats",topicSlug:"cat-life-care" as const};
 const unassigned={coachT:false,id:"other"};
 const secondCat={coachT:false,id:"another-cat",topicSlug:"cat-life-care" as const};
 const rail=buildHomepagePodcastRail([unassigned,cats,founder,secondCat]);
 assert.equal(rail.length,10);
 assert.deepEqual(rail[0],{kind:"episode",episode:founder});
 assert.deepEqual(rail[5],{kind:"episode",episode:cats});
 assert.equal(rail.some(entry=>entry.kind==="topic"&&entry.topic.slug==="cat-life-care"),false);
 assert.deepEqual(rail.slice(8),[{kind:"episode",episode:unassigned},{kind:"episode",episode:secondCat}]);
});
test("explicit approved metadata maps to recruitment slots without guessing",()=>{
 assert.equal(resolvePodcastRecruitmentTopic(["podcast-topic:pet-nutrition"],["cat-life-care"]),"pet-nutrition");
 assert.equal(resolvePodcastRecruitmentTopic([],["vet-pet-health"]),"vet-pet-health");
 assert.equal(resolvePodcastRecruitmentTopic(["cats"],["unknown"]),null);
});

test("homepage play uses an available creator pick or the latest playable release",()=>{
 const latest:HomepageEpisode={id:"new",title:"Latest",show:"WAVE",image:null,duration:null,player:"https://www.youtube.com/embed/12345678901",href:"/new",sponsored:false,featured:false,newEpisode:false,coachT:true,creatorSlug:"coach-t",releasedAt:"2026-12-06"};
 const older={...latest,id:"old",featured:true,releasedAt:"2026-12-01"};
 const unavailable={...latest,id:"missing",player:null,releasedAt:"2026-12-07"};
 const catalog=[older,unavailable,latest];
 assert.equal(selectHomepageShows(catalog)[0].id,"new");
 assert.equal(selectHomepageShows(catalog,16,new Map([["coach-t","old"]]))[0].id,"old");
 assert.equal(selectHomepageShows(catalog,16,new Map([["coach-t","missing"]]))[0].id,"new");
});
