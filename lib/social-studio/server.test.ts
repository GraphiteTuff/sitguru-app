import {test} from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {encrypt,decrypt,memberOrigin,studioConfig,makeState,validState,authUrl} from "./server";
test("encrypted credentials are bound to account and environment",()=>{
 const key=randomBytes(32), data=encrypt({token:"example"},key,"member-a:sandbox");
 assert.deepEqual(decrypt(data,key,"member-a:sandbox"),{token:"example"});
 assert.throws(()=>decrypt(data,key,"member-b:sandbox"));
 assert.throws(()=>decrypt(data,key,"member-a:production"));
 assert.throws(()=>decrypt(data,randomBytes(32),"member-a:sandbox"));
});
test("OAuth state is bound to a member and cannot be altered",()=>{
 const cfg={mode:"sandbox" as const,key:randomBytes(32),clientKey:"example",clientSecret:"unused",redirect:"https://example.com/callback",direct:true};
 const {state,cookie}=makeState("a",cfg);
 assert.equal(validState(state,cookie,"a",cfg),true);
 assert.equal(validState(state,cookie,"b",cfg),false);
 assert.equal(validState("bad",cookie,"a",cfg),false);
 assert.equal(new URL(authUrl(state,cfg)).searchParams.get("state"),state);
});
test("connection fails closed without explicit config",()=>{const old=process.env.SOCIAL_STUDIO_TIKTOK_ENABLED;delete process.env.SOCIAL_STUDIO_TIKTOK_ENABLED;try{assert.equal(studioConfig(),null);}finally{if(old!==undefined)process.env.SOCIAL_STUDIO_TIKTOK_ENABLED=old;}});
test("cookie write must originate from same site",()=>{
 assert.equal(memberOrigin(new Request("https://www.sitguru.com/api/social-studio",{headers:{origin:"https://www.sitguru.com"}})),true);
 assert.equal(memberOrigin(new Request("https://www.sitguru.com/api/social-studio",{headers:{origin:"https://evil.example"}})),false);
 assert.equal(memberOrigin(new Request("https://www.sitguru.com/api/social-studio")),false);
});
