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
