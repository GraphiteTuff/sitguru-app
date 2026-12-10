import test from "node:test";
import assert from "node:assert/strict";
import {eventSignature,isSignedEvent} from "./signature";
test("only a valid server signature with matching data is accepted",()=>{
 const row={id:"one",event_name:"ai_search_landing",source:"chatgpt",created_at:"2026-12-10T12:00:00.000Z",session_id:"session",metadata:{evidence:"referrer",nested:{z:2,a:1}}};
 const signature=eventSignature(row,"key");
 const signed={...row,metadata:{...row.metadata,signature}};
 assert.ok(isSignedEvent(signed,"key"));
 assert.ok(isSignedEvent({...signed,created_at:"2026-12-10T12:00:00+00:00",metadata:{signature,nested:{a:1,z:2},evidence:"referrer"}},"key"));
 assert.equal(isSignedEvent({...signed,id:"other"},"key"),false);
 assert.equal(isSignedEvent({...signed,source:"gemini"},"key"),false);
 assert.equal(isSignedEvent(signed,"different"),false);
 assert.equal(isSignedEvent(row,"key"),false);
});
