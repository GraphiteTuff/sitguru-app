import test from "node:test";
import assert from "node:assert/strict";
import { publicDirectoryIdentity, safeGuruSlug, localGurus, indexableLocalPages, LOCAL_SERVICES, LOCAL_LOCATIONS, directoryLocations, makeCityLocation, parseLocalLocation, resolveDirectoryLocation, STATE_LOCATIONS, type DirectoryGuru } from "./local-care";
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

test("nationwide discovery supports every state and DC without inventing local supply",()=>{
 assert.equal(STATE_LOCATIONS.length,51);
 assert.equal(new Set(STATE_LOCATIONS.map(l=>l.state)).size,51);
 const gurus:DirectoryGuru[]=[
  {slug:"fl-guru",name:"Florida Guru",city:"Jacksonville",state:"Florida",services:["Pet Sitting"],bookable:true},
  {slug:"or-guru",name:"Oregon Guru",city:"Portland",state:"OR",services:["Dog Walking"],bookable:true},
  {slug:"me-guru",name:"Maine Guru",city:"Portland",state:"Maine",services:["Pet Sitting"],bookable:true},
  {slug:"hi-guru",name:"Hawaii Guru",city:"Honolulu",state:"HI",services:["Boarding"],bookable:true},
 ];
 const paths=indexableLocalPages(gurus).map(p=>p.path);
 assert.ok(paths.includes("/pet-sitters/jacksonville-fl"));
 assert.ok(paths.includes("/dog-walkers/portland-or"));
 assert.ok(paths.includes("/pet-sitters/portland-me"));
 assert.ok(paths.includes("/dog-boarding/honolulu-hi"));
 assert.ok(paths.includes("/pet-sitters/us-state-fl"));
 assert.ok(!paths.includes("/pet-sitters/portland-or"));
 assert.ok(!paths.includes("/pet-care/us-state-ak"));
 assert.equal(makeCityLocation("St. Augustine","Florida")?.slug,"st-augustine-fl");
 assert.equal(makeCityLocation("Coeur d'Alene","Idaho")?.slug,"coeur-dalene-id");
 assert.equal(makeCityLocation("Dallas","XX"),null);
 assert.equal(makeCityLocation("123 Main Street","TX"),null);
 assert.equal(parseLocalLocation("fake-city-xx"),null);
 assert.equal(resolveDirectoryLocation("unlisted-city-ca",gurus),null);
 assert.ok(directoryLocations(gurus).some(l=>l.slug==="us-state-dc"));
 assert.equal(localGurus(gurus,LOCAL_SERVICES[0],parseLocalLocation("portland-me")!).length,1);
});
