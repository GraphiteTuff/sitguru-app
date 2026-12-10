import test from "node:test";
import assert from "node:assert/strict";
import { publicDirectoryIdentity, safeGuruSlug, cityLocation, locationFromSlug, stateCode, nationwideLocations, US_STATES, localGurus, indexableLocalPages, LOCAL_SERVICES, LOCAL_LOCATIONS, type DirectoryGuru } from "./local-care";
const profile={public_slug:"actual-guru",display_name:"Actual Guru",city:"Quakertown",state:"PA",is_public:true,is_public_visible:true,is_active:true,status:"active",public_status:"public",booking_status:"listed_only"};
test("only explicit genuine published identities are indexed",()=>{
  assert.equal(publicDirectoryIdentity(profile)?.slug,"actual-guru");
  for(const p of [{...profile,is_public:false},{...profile,is_demo:true},{...profile,is_test_account:true},{...profile,public_status:"private"},{...profile,profile_quality_status:"setup_in_progress"},{...profile,city:""},{...profile,public_slug:"",display_name:"person@example.com"},{...profile,is_public:null,is_public_visible:null,public_status:""}]) assert.equal(publicDirectoryIdentity(p),null);
  assert.equal(safeGuruSlug("dashboard"),null);
  assert.equal(safeGuruSlug("../foo"),null);
});
test("city and service filters exclude other states and undeclared services",()=>{
  const data:DirectoryGuru[]=[
    {slug:"actual-guru",name:"Actual Guru",city:"Quakertown",state:"Pennsylvania",services:["Dog Walking"],bookable:true},
    {slug:"other-state",name:"Other",city:"Quakertown",state:"NJ",services:["Dog Walking"],bookable:true},
    {slug:"no-services",name:"Other Guru",city:"Quakertown",state:"PA",services:[],bookable:false}
  ];
  const loc=LOCAL_LOCATIONS[0], walk=LOCAL_SERVICES[2], sitting=LOCAL_SERVICES[1];
  assert.deepEqual(localGurus(data,walk,loc).map(g=>g.slug),["actual-guru"]);
  assert.equal(localGurus(data,sitting,loc).length,0);
  const paths=indexableLocalPages(data).map(p=>p.path);
  assert.ok(paths.includes("/dog-walkers/quakertown-pa"));
  assert.ok(paths.includes("/pet-care/bucks-county-pa"));
  assert.ok(!paths.includes("/pet-sitters/quakertown-pa"));
});

test("nationwide markets automatically include genuine published cities and distinguish same-name cities",()=>{
 const data:DirectoryGuru[]=[
  {slug:"florida-guru",name:"Florida Guru",city:"St. Augustine",state:"Florida",services:["Dog Walking"],bookable:true},
  {slug:"california-guru",name:"California Guru",city:"San José",state:"CA",services:["Pet Sitting"],bookable:true},
  {slug:"ma-guru",name:"MA Guru",city:"Springfield",state:"Massachusetts",services:["Pet Sitting"],bookable:true},
  {slug:"il-guru",name:"IL Guru",city:"Springfield",state:"IL",services:["Dog Walking"],bookable:true}
 ];
 assert.equal(Object.keys(US_STATES).length,51);
 assert.equal(stateCode("Alaska"),"AK");
 assert.equal(stateCode("Puerto Rico"),null);
 assert.equal(cityLocation("St. Augustine","Florida")?.slug,"st-augustine-fl");
 assert.equal(cityLocation("San José","CA")?.slug,"san-jose-ca");
 assert.equal(locationFromSlug("jacksonville-fl")?.state,"FL");
 assert.equal(locationFromSlug("jacksonville-xx"),null);
 assert.equal(locationFromSlug("bad/path-fl"),null);
 assert.equal(cityLocation("123 Street","FL"),null);
 const markets=nationwideLocations(data,["anchorage-ak"]);
 assert.ok(markets.some(l=>l.slug==="anchorage-ak"));
 const fl=markets.find(l=>l.slug==="st-augustine-fl")!;
 assert.equal(localGurus(data,LOCAL_SERVICES[2],fl).length,1);
 const pages=indexableLocalPages(data).map(p=>p.path);
 assert.ok(pages.includes("/dog-walkers/st-augustine-fl"));
 assert.ok(pages.includes("/pet-sitters/san-jose-ca"));
 assert.ok(pages.includes("/pet-sitters/springfield-ma"));
 assert.ok(!pages.includes("/pet-sitters/springfield-il"));
 assert.ok(!pages.includes("/pet-care/anchorage-ak"));
});
