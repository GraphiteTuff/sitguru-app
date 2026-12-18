import {test} from "node:test";
import assert from "node:assert/strict";
import {isPublishedPublic,publicExternalUrl,readsSearchTerm} from "../public-presentation";
test("public cards reject private, draft and future content",()=>{
 const row={status:"published",visibility:"public",published_at:"2026-12-01T00:00:00Z"} as const;
 const now=Date.parse("2026-12-03T00:00:00Z");
 assert.equal(isPublishedPublic(row,now),true);
 assert.equal(isPublishedPublic({...row,status:"draft"},now),false);
 assert.equal(isPublishedPublic({...row,visibility:"private"},now),false);
 assert.equal(isPublishedPublic({...row,published_at:"2027-01-01T00:00:00Z"},now),false);
});
test("external links reject executable and credential-bearing urls",()=>{
 assert.equal(publicExternalUrl("javascript:alert(1)"),null);
 assert.equal(publicExternalUrl("https://user:pass@example.com"),null);
 assert.equal(publicExternalUrl("https://example.com/book"),"https://example.com/book");
});
test("search strips logical filter syntax",()=>{
 assert.equal(readsSearchTerm("dog,or(title.ilike.%)"),"dog or title.ilike.");
 assert.equal(readsSearchTerm("x".repeat(500)).length,160);
});

import {READS_PUBLIC_NAV} from "../public-nav";
test("Creators is a direct public Reads navigation destination immediately after Overview",()=>{
 assert.deepEqual(READS_PUBLIC_NAV[0],["/reads","Overview"]);
 assert.deepEqual(READS_PUBLIC_NAV[1],["/reads/creators","Creators"]);
 assert.deepEqual(READS_PUBLIC_NAV[2],["/reads/podcasts","Podcasts"]);
 assert.equal(new Set(READS_PUBLIC_NAV.map(([href])=>href)).size,READS_PUBLIC_NAV.length);
 assert.ok(!READS_PUBLIC_NAV.some(([href])=>String(href).startsWith("/admin")||String(href).startsWith("/manager")||String(href).endsWith("/staff")));
});

import {COMMUNITY_SPOTLIGHTS,getSpotlight,searchSpotlights,spotlightHref} from "../community-spotlights";
test("Community Spotlight is public and preserves existing primary navigation",()=>{
 assert.ok(READS_PUBLIC_NAV.some(([href,label])=>href==="/reads/community-spotlight"&&label==="Community Spotlight"));
 assert.equal(new Set(COMMUNITY_SPOTLIGHTS.map(story=>story.slug)).size,COMMUNITY_SPOTLIGHTS.length);
});
test("Community Spotlight stories resolve, return searchable matches and have attributed secure sources",()=>{
 const camille=getSpotlight("camille-lasics");
 assert.ok(camille);
 assert.equal(spotlightHref(camille),"/reads/community-spotlight/camille-lasics");
 assert.ok(searchSpotlights("Camille Lasics").some(story=>story.slug===camille.slug));
 assert.ok(searchSpotlights("service dogs").some(story=>story.slug===camille.slug));
 assert.equal(searchSpotlights("no matching story").length,0);
 assert.equal(getSpotlight("unknown-story"),undefined);
 assert.ok(COMMUNITY_SPOTLIGHTS.every(story=>story.sources.length>0&&story.sourceNote&&story.sources.every(source=>new URL(source.href).protocol==="https:")));
});
