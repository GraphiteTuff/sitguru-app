import { strict as assert } from "node:assert";
import { test } from "node:test";
import { parseInternPortalIdentity } from "./portal-access";

test("portal identity shares an intern's canonical avatar but ignores fields from non-intern responses", () => {
  const url = "/api/internship/records/12345678-1234-4567-8888-123456789012/headshot";
  assert.deepEqual(parseInternPortalIdentity({ intern: true, avatarUrl: url }), { intern: true, avatarUrl: url });
  assert.deepEqual(parseInternPortalIdentity({ intern: false, avatarUrl: url }), { intern: false, avatarUrl: "" });
  assert.deepEqual(parseInternPortalIdentity({ intern: true, avatarUrl: 12 }), { intern: true, avatarUrl: "" });
  assert.deepEqual(parseInternPortalIdentity(null), { intern: false, avatarUrl: "" });
});
