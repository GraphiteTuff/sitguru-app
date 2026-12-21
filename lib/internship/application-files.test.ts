import { strict as assert } from "node:assert";
import { test } from "node:test";
import { applicationPath,canReviewFiles,canViewOwnHeadshot } from "./application-files";
import { canViewAssignedCohort } from "./manager-access";
test("private file paths and reviewer scope",()=>{
 const id="12345678-1234-4567-8888-123456789012";
 assert.equal(applicationPath(id,"resume"),"applications/"+id+".pdf");
 assert.equal(applicationPath(id,"headshot"),"applications/"+id+".png");
 assert.equal(applicationPath("../"+id,"resume"),null);
 assert.equal(applicationPath(id,"../private"),null);
 const m={role:"intern_manager",id:"a",canAccessAdmin:true};
 assert.equal(canReviewFiles(m,"b",true),false);
 assert.equal(canReviewFiles(m,"a",false),false);
 assert.equal(canReviewFiles(m,"a",true),true);
 assert.equal(canReviewFiles({...m,role:"intern"},"a",true),false);
 assert.equal(canReviewFiles({...m,isSuperUser:true},null,false),true);
});
test("manager workplace actors can open assigned cohort readiness",()=>{
 assert.equal(canViewAssignedCohort({kind:"manager"},true),true);
 assert.equal(canViewAssignedCohort({kind:"manager"},false),false);
 assert.equal(canViewAssignedCohort({kind:"admin",isSuperUser:true},false),true);
 assert.equal(canViewAssignedCohort({kind:"intern"},true),false);
});

test("linked interns can see their own headshot but not private application documents or another person's photo",()=>{
 assert.equal(canViewOwnHeadshot("headshot","owner","owner"),true);
 assert.equal(canViewOwnHeadshot("resume","owner","owner"),false);
 assert.equal(canViewOwnHeadshot("headshot","other","owner"),false);
 assert.equal(canViewOwnHeadshot("headshot",null,null),false);
 assert.equal(canViewOwnHeadshot("headshot","owner",null),false);
});
