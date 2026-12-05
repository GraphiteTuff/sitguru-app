import test from "node:test";
import assert from "node:assert/strict";
import {publicHttps,validCreatorSlug,episodeMedia,creatorVisitUrl} from "./model";
test("creator URL input rejects credentials, private and non-HTTPS URLs",()=>{
 for(const v of ["javascript:alert(1)","http://example.org","https://localhost","https://127.0.0.1/x","https://[::1]","https://foo.internal","https://user:pw@example.org","https://example.org:444","https://example.org\\@evil.org"])assert.equal(publicHttps(v),null,v);
 assert.equal(publicHttps("https://example.org/store"),"https://example.org/store");
});
test("reserved slug paths cannot become creator profiles",()=>{for(const s of ["studio","staff","auth","brand-kit","sign-in","../admin","a"])assert.equal(validCreatorSlug(s),false);assert.equal(validCreatorSlug("coach-t"),true);});
test("episode media restricts embeds to supported platforms",()=>{
 assert.deepEqual(episodeMedia("https://youtu.be/abcdefghijk"),{youtube:"abcdefghijk",embed:null});
 assert.equal(episodeMedia("https://open.spotify.com/episode/123abc").embed,"https://open.spotify.com/embed/episode/123abc");
 assert.equal(episodeMedia("https://fake.example.org/embed/123abc").embed,null);
 assert.equal(episodeMedia("https://example.org/podcast.mp3?token=private").embed,null);
});
test("creator links target the SitGuru tracking endpoint",()=>assert.equal(creatorVisitUrl("coach-t","qr"),"https://www.sitguru.com/api/creators/visit/coach-t?via=qr"));
