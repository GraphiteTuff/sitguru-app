import assert from "node:assert/strict";
import test from "node:test";
import { isPubliclyVisibleGuruProfile } from "@/lib/gurus/public-visibility";

test("is_public_visible true wins over stale is_public false", () => {
  assert.equal(
    isPubliclyVisibleGuruProfile({
      slug: "destiny-frederick-1c302d77",
      is_public: false,
      is_public_visible: true,
      is_active: true,
      public_status: "public",
      status: "active",
      admin_status: "approved",
      booking_status: "bookable",
    }),
    true,
  );
});

test("hard-blocked statuses stay hidden", () => {
  assert.equal(
    isPubliclyVisibleGuruProfile({
      slug: "hidden-guru",
      is_public: true,
      is_public_visible: true,
      status: "suspended",
    }),
    false,
  );
});
