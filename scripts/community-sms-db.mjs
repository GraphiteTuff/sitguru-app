import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const id = "11111111-1111-1111-1111-111111111111";
await db.exec(`create schema auth;create role anon;create role authenticated;create role service_role bypassrls;
create table auth.users(id uuid primary key,phone text,phone_confirmed_at timestamptz,banned_until timestamptz,deleted_at timestamptz);
create table profiles(id uuid,role text,first_name text,last_name text,full_name text,is_active bool,is_archived bool,is_demo bool,is_test_account bool,suspended_at timestamptz,deleted_at timestamptz,deactivated_at timestamptz);
create table gurus(user_id uuid,is_active bool);create table ambassadors(user_id uuid,archived_at timestamptz);
create table partners(owner_user_id uuid);create table creator_network_profiles(owner_user_id uuid);
create table internship_interns(user_id uuid,portal_enabled bool,status text);
create table notification_preferences(user_id uuid unique,sms_enabled bool,sms_consent_at timestamptz,sms_opted_out_at timestamptz,transactional_enabled bool,updated_at timestamptz);
grant all on notification_preferences to service_role;
insert into auth.users values('${id}','12025550123',now());
insert into profiles(id,role) values('${id}','customer');`);
await db.exec(
  fs.readFileSync(
    "supabase/migrations/" + "20261220093000_community_sms.sql",
    "utf8",
  ),
);
await db.exec("set role authenticated");
await assert.rejects(db.query("select * from community_sms_directory"));
await db.exec("reset role;set role service_role");
const row = async () =>
  (await db.query("select * from community_sms_directory")).rows[0];
const choice = async (a, b, k) =>
  db.query("select community_sms_choice($1,$2,$3,$4,$5)", [
    id,
    "+12025550123",
    a,
    b,
    k,
  ]);
assert.equal((await row()).service, false);
await choice(true, false, "settings-v1");
assert.equal((await row()).service, true);
assert.equal((await row()).promotions, false);
await db.exec(
  `insert into community_sms(member,phone,author,body,state) values ('${id}','+12025550123','A','Hi','queued')`,
);
await choice(false, false, "STOP");
assert.equal((await row()).service, false);
assert.equal(
  (await db.query("select state from community_sms")).rows[0].state,
  "cancelled",
);
await assert.rejects(choice(true, true, "settings-v1"));
await choice(false, false, "START");
assert.equal((await row()).service, false);
await choice(false, true, "settings-v1");
assert.equal((await row()).promotions, true);
await db.exec("reset role;update auth.users set phone='12025550124'");
assert.equal((await row()).promotions, false);
console.log("Database policy and consent checks passed");
await db.close();
