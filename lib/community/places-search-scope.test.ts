import { test } from "node:test";
import assert from "node:assert/strict";
import { US_EVENT_STATES, statePlaceAnchor } from "./nationwide-markets";
import { parsePlaceRadius, placeRadiusMeters, validPlaceCoordinates, placeDistanceMeters, parsePlaceToggleFilters, writePlaceToggleFilters } from "./places-search-scope";
import { resolvePlacesCenter, searchPetFriendlyPlaces } from "./google-places";

test("all 50 states plus DC have a clearly labeled place discovery center", async () => {
  assert.equal(US_EVENT_STATES.length,51);
  for (const state of US_EVENT_STATES) {
    const anchor = statePlaceAnchor(state.code);
    assert.ok(anchor?.city);
    const center = await resolvePlacesCenter({state:state.code,radiusMiles:10});
    assert.equal(center?.label, `${anchor.city}, ${state.code}`);
    assert.equal(center?.radiusMeters,16093.44);
  }
  assert.equal(await resolvePlacesCenter({state:"not a state"}),null);
});
test("radius supports bounded options and valid coordinate pairs", () => {
  assert.equal(parsePlaceRadius("30"),30);
  assert.equal(parsePlaceRadius("9999"),20);
  assert.equal(parsePlaceRadius(null),20);
  assert.ok(placeRadiusMeters(30)<50000);
  assert.equal(validPlaceCoordinates(undefined,0),false);
  assert.equal(validPlaceCoordinates(100,-75),false);
  assert.equal(validPlaceCoordinates(39,-75),true);
  assert.equal(placeDistanceMeters({latitude:39,longitude:-75},{latitude:39,longitude:-75}),0);
});
test("ZIP resolution takes precedence over unrelated city or county anchors", async t => {
  t.mock.method(globalThis,"fetch",async () => new Response(JSON.stringify({places:[{"place name":"Anchorage","state abbreviation":"AK",latitude:"61.2",longitude:"-149.9"}]})));
  const center = await resolvePlacesCenter({county:"99501",city:"Philadelphia",state:"PA",radiusMiles:5});
  assert.equal(center?.label,"Anchorage, AK 99501");
  assert.equal(center?.latitude,61.2);
});
test("places search filters results by actual distance, pet policy and open status", async t => {
  const previous = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY="fixture-key";
  try {
    const base = {displayName:{text:"Local Dog Park"},types:["dog_park"],allowsDogs:true,location:{latitude:40,longitude:-75},currentOpeningHours:{openNow:true}};
    t.mock.method(globalThis,"fetch",async () => new Response(JSON.stringify({places:[
      {...base,id:"local"},
      {...base,id:"far",location:{latitude:42,longitude:-75}},
      {...base,id:"closed",currentOpeningHours:{openNow:false}},
      {...base,id:"not-dog-friendly",allowsDogs:false}
    ]})));
    const result=await searchPetFriendlyPlaces({latitude:40,longitude:-75,category:"dog_park",radiusMiles:5,openNow:true});
    assert.deepEqual(result.places.map(p=>p.googlePlaceId),["local"]);
  } finally {
    if(previous===undefined) delete process.env.GOOGLE_PLACES_API_KEY; else process.env.GOOGLE_PLACES_API_KEY=previous;
  }
});

test("shareable Places URLs restore every pet-friendly and opening-hours toggle", () => {
  const url = new URLSearchParams("view=places&state=WA&radius=10&highlyFriendly=true&dogsIndoors=true&outdoor=true&openNow=true");
  const toggles = parsePlaceToggleFilters(url);
  assert.deepEqual(toggles,{highlyFriendly:true,dogsIndoors:true,outdoor:true,openNow:true});
  writePlaceToggleFilters(url,{...toggles,openNow:false});
  assert.deepEqual(parsePlaceToggleFilters(url),{...toggles,openNow:false});
  assert.equal(url.get("state"),"WA");
  assert.equal(url.get("radius"),"10");
  assert.deepEqual(parsePlaceToggleFilters(new URLSearchParams()),{highlyFriendly:false,dogsIndoors:false,outdoor:false,openNow:false});
});
