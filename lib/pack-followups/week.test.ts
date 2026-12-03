import assert from "node:assert/strict";
import { test } from "node:test";
import { dayShift,weekPreference,weekWindow,easternDayKey } from "./week";

test("weeks always begin Sunday and end Saturday",()=>{
 assert.deepEqual(weekWindow("2026-12-02"),{start:"2026-11-29",end:"2026-12-05",label:"Sunday–Saturday"});
 assert.deepEqual(weekWindow("2026-12-06"),{start:"2026-12-06",end:"2026-12-12",label:"Sunday–Saturday"});
 assert.deepEqual(weekWindow("2026-12-02",1),{start:"2026-12-06",end:"2026-12-12",label:"Sunday–Saturday"});
 assert.equal(dayShift("2026-12-31",1),"2027-01-01");
});
test("relative week questions",()=>{
 assert.equal(weekPreference("show next week"),1);
 assert.equal(weekPreference("last week"),-1);
 assert.equal(weekPreference("this week Sunday to Saturday"),0);
});
test("Eastern timezone controls the current business date",()=>{
 assert.equal(easternDayKey(new Date("2026-12-03T02:00:00.000Z")),"2026-12-02");
});
