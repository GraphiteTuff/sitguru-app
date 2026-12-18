import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const read = (path) => readFileSync(path, "utf8");
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? walk(path) : [path];
});

test("route fallbacks all delegate to the shared sideways paw", () => {
  for (const path of walk("app").filter((path) => path.endsWith("/loading.tsx"))) {
    assert.match(read(path), /SitGuruPortalLoading/, path);
  }
  const portal = read("components/sitguru/SitGuruPortalLoading.tsx");
  const mark = read("components/sitguru/SitGuruLoadingMark.tsx");
  assert.match(portal, /<SitGuruLoadingMark variant="portal"/);
  assert.doesNotMatch(portal, /<PawIcon\b/);
  assert.match(mark, /<PawPrint\b/);
  assert.match(mark, /data-sitguru-loading-ring/);
  assert.match(mark, /motion-reduce:animate-none/);
});

test("a real loader suppresses the speculative global tap paw", () => {
  const tap = read("components/pawpulse/GlobalTapPawFeedback.tsx");
  const feedback = read("components/pawpulse/PawPulseProvider.tsx");
  const css = read("app/globals.css");
  assert.match(tap, /if \(hasVisiblePrimaryLoading\(\)\)/);
  assert.match(tap, /new MutationObserver\(suppressTap\)/);
  assert.match(tap, /<SitGuruLoadingMark variant="overlay"/);
  assert.match(feedback, /<SitGuruLoadingMark\s*\//);
  assert.match(feedback, /data-sitguru-action-loading/);
  assert.match(css, /body:has\(\[data-sitguru-portal-loading\], \[data-sitguru-action-loading\]\) \[data-sitguru-tap-paw\]/);
  assert.match(css, /svg\.animate-spin/);
  assert.match(css, /:not\(\[data-sitguru-loading-ring\]\)/);
  assert.match(read("public/images/sitguru-loading-mark.svg"), /cx="11" cy="4"/);
});

test("native in-app activity indicators use the shared branded mark", () => {
  const mark = read("sitguru-mobile/src/components/mobile/SitGuruLoadingIndicator.tsx");
  assert.match(mark, /<PawPrint\b/);
  assert.match(mark, /AccessibilityInfo\.isReduceMotionEnabled/);
  assert.match(mark, /animation\.stop\(\)/);
  for (const path of walk("sitguru-mobile/src").filter((path) => path.endsWith(".tsx"))) {
    assert.doesNotMatch(read(path), /<ActivityIndicator\b/, path);
  }
});
