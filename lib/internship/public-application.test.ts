import assert from "node:assert/strict";
import test from "node:test";
import { INTERNSHIP_SEMESTERS, prepareInternshipApplication } from "../careers/internship-application";

test("public internship draft preserves the chosen semester and academic pathway", () => {
  for (const semester of INTERNSHIP_SEMESTERS) {
    const data = new FormData();
    for (const [key, value] of Object.entries({
      semester,
      name: "Test Student",
      email: "test@example.invalid",
      college: "Test College",
      major: "Marketing",
      pathway: "Senior capstone",
      local: "Remote activities only",
      goals: "Campaigns & growth?",
    })) data.set(key, value);
    data.append("focus", "Campus Growth");
    data.append("focus", "Social Media & Digital Marketing");
    const draft = prepareInternshipApplication(data);
    assert.ok(draft);
    assert.ok(draft.subject.includes(semester));
    assert.ok(draft.href.startsWith("mailto:intern@sitguru.com?"));
    assert.equal(decodeURIComponent(draft.href.split("&body=")[1]), draft.body);
    assert.ok(draft.body.includes("Senior capstone"));
    assert.ok(draft.body.includes("Campaigns & growth?"));
    assert.equal(draft.body.includes("Campus Growth"), semester !== "Spring 2027");
    assert.equal(draft.body.includes("Local promotion preference"), semester !== "Spring 2027");
    assert.equal(draft.body.includes("unpaid, for academic credit only"), semester === "Spring 2027");
    data.delete("semester");
    assert.equal(prepareInternshipApplication(data), null);
    data.set("semester", "Winter 2027");
    assert.equal(prepareInternshipApplication(data), null);
  }
});

test("a draft requires contact, college, field of study and academic pathway", () => {
  const data = new FormData();
  data.set("semester", "Summer 2027");
  assert.equal(prepareInternshipApplication(data), null);
});
