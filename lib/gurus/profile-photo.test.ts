import assert from "node:assert/strict";
import { test } from "node:test";
import { getGuruDashboardPhotoUrls, getGuruProfilePhotoUrl } from "./profile-photo";

test("Guru upload is preferred and account photo is retained as a fallback", () => {
  assert.deepEqual(
    getGuruDashboardPhotoUrls(
      { image_url: "https://storage.example.com/guru.jpg" },
      { profile_photo_url: "https://storage.example.com/account.jpg" },
      { picture: "https://lh3.googleusercontent.com/avatar" },
    ),
    ["https://storage.example.com/guru.jpg", "https://storage.example.com/account.jpg", "https://lh3.googleusercontent.com/avatar"],
  );
});

test("missing Guru photo uses the same stored account photo as the header", () => {
  assert.deepEqual(getGuruDashboardPhotoUrls({}, { avatar_url: "/avatars/jason.webp" }), ["/avatars/jason.webp"]);
});

test("skips placeholder, empty, and invalid URLs and keeps provider identity fallback", () => {
  assert.deepEqual(getGuruDashboardPhotoUrls(
    { image_url: "/images/avatar-placeholder.png", avatar_url: " " },
    { profile_photo_url: "javascript:alert(1)", avatar_url: "/images/sitguru-logo.png" },
    { picture: "https://lh3.googleusercontent.com/real-avatar" },
    { avatar_url: "https://lh3.googleusercontent.com/real-avatar" },
  ), ["https://lh3.googleusercontent.com/real-avatar"]);
});

test("no real photo leaves an empty candidate list for the paw fallback", () => {
  assert.deepEqual(getGuruDashboardPhotoUrls(null, {}, { picture: "/images/default-avatar.png" }), []);
});

test("public profile photo selection remains independent", () => {
  assert.equal(getGuruProfilePhotoUrl({ image_url: "/images/avatar-placeholder.png" }), null);
  assert.equal(getGuruProfilePhotoUrl({ image_url: "/avatars/guru.webp" }), "/avatars/guru.webp");
});
