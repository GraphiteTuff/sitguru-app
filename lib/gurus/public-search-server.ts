import { applyFirstNamePrivacyOverride, FIRST_NAME_PRIVACY_REASON } from "./display-name";
import { NextResponse, type NextRequest } from "next/server";
import { publicDirectoryIdentity, type DirectoryGuru } from "@/lib/seo/local-care";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isRemovedGuruAccount } from "@/lib/gurus/removed-account";
import { findAuthMetadataAvatarUrl } from "@/lib/gurus/enrich-avatar-from-auth";
import { isUuid } from "@/lib/guru-gallery/policy";
import { getPublicGuruPhotoUrl as getGuruPhotoUrl, isUsablePublicPhotoUrl } from "@/lib/guru-gallery/universal";


const loadAccountAvatar = unstable_cache(
  findAuthMetadataAvatarUrl,
  ["public-guru-search-account-avatar"],
  { revalidate: 300 },
);

type GuruRow = {
  [key: string]: unknown;
  id?: string | number | null;
  user_id?: string | null;
  email?: string | null;
  phone?: string | null;
  phone_number?: string | null;
  phone_e164?: string | null;
  mobile?: string | null;
  mobile_phone?: string | null;
  contact_phone?: string | null;
  role?: string | null;
  user_role?: string | null;
  account_type?: string | null;
  slug?: string | null;
  public_slug?: string | null;
  profile_id?: string | null;
  guru_id?: string | number | null;
  name?: string | null;
  display_name?: string | null;
  full_name?: string | null;
  title?: string | null;
  bio?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  service_city?: string | null;
  service_state?: string | null;
  service_zip?: string | null;
  service_zip_code?: string | null;
  service_area?: string | null;
  status?: string | null;
  application_status?: string | null;
  admin_status?: string | null;
  public_status?: string | null;
  profile_quality_status?: string | null;
  booking_status?: string | null;
  source?: string | null;
  profile_source?: string | null;
  search_source?: string | null;
  is_public?: boolean | null;
  is_public_visible?: boolean | null;
  is_active?: boolean | null;
  is_bookable?: boolean | null;
  is_accepting_bookings?: boolean | null;
  accepting_bookings?: boolean | null;
  service_area_enabled?: boolean | null;
  service_radius_miles?: number | string | null;
  radius_miles?: number | string | null;
  service_latitude?: number | string | null;
  service_longitude?: number | string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  services?: string[] | null;
  hourly_rate?: number | null;
  rate?: number | null;
  experience_years?: number | null;
  is_verified?: boolean | null;
  rating_avg?: number | null;
  rating?: number | null;
  review_count?: number | null;
  profile_photo_url?: string | null;
  photo_url?: string | null;
  avatar_url?: string | null;
  image_url?: string | null;
};

type PublicSearchOverrideRow = {
  [key: string]: unknown;
  target_role?: string | null;
  email?: string | null;
  user_id?: string | null;
  source_id?: string | null;
  slug?: string | null;
  display_name?: string | null;
  is_public_visible?: boolean | null;
  is_bookable?: boolean | null;
  is_active?: boolean | null;
  is_accepting_bookings?: boolean | null;
  accepting_bookings?: boolean | null;
  admin_status?: string | null;
  public_status?: string | null;
  status?: string | null;
  application_status?: string | null;
  booking_status?: string | null;
  service_city?: string | null;
  service_state?: string | null;
  service_zip?: string | null;
  service_radius_miles?: number | string | null;
  service_latitude?: number | string | null;
  service_longitude?: number | string | null;
  services?: string[] | null;
  reason?: string | null;
};

type SourceLoadResult = {
  tableName: string;
  loaded: number;
  displayed: number;
  error?: string;
};

const SEARCH_SOURCE_TABLES = [
  "public_guru_search_profiles",
  "gurus",
  "profiles",
];

const PERMANENTLY_BLOCKED_GURU_IDS = new Set([
  "5d132f82-6899-42cf-9690-446a25320fc6",
  "b6c07540-0dc4-4307-91b6-46c8f5b3b816",
  "727cc66b-24b2-477b-b2f8-0fc9911fea1c",
  "7c6592d5-c43b-4a7d-8dbf-e3afc9c7858a",
  "81408cd6-6d90-4b2a-a21b-236417676907",
]);

const DEMO_GURU_NAMES = new Set([
  "avery johnson",
  "caleb brooks",
  "darius miller",
  "emma walsh",
  "jordan taylor",
  "marcus bennett",
  "maya reynolds",
  "nina patel",
  "olivia chen",
  "sofia martinez",
  "suzy q",
]);


const PLACEHOLDER_EMAIL_DOMAIN = "@placeholder.sitguru.local";

const LOCATION_MISSING_SETUP_PREVIEW_EMAILS = new Set([
  "elenitsa.vayos@gmail.com",
  "jaylagermany2@gmail.com",
  "kalilamnazeer@gmail.com",
  "jesusemiloreo@gmail.com",
  "orhoades1971@gmail.com",
]);

const FALLBACK_LOCATION_COORDINATES: Record<
  string,
  { latitude: number; longitude: number }
> = {
  "zip:11435": { latitude: 40.7029, longitude: -73.8111 },
  "city:jamaica:ny": { latitude: 40.7029, longitude: -73.8111 },
  "zip:23608": { latitude: 37.1526, longitude: -76.542 },
  "zip:23602": { latitude: 37.1132, longitude: -76.5179 },
  "zip:23517": { latitude: 36.8695, longitude: -76.2945 },
  "zip:23323": { latitude: 36.7634, longitude: -76.3397 },
  "city:newportnews:va": { latitude: 37.0871, longitude: -76.473 },
  "city:norfolk:va": { latitude: 36.8508, longitude: -76.2859 },
  "city:chesapeake:va": { latitude: 36.7682, longitude: -76.2875 },
  "zip:18951": { latitude: 40.4418, longitude: -75.3416 },
  "city:quakertown:pa": { latitude: 40.4418, longitude: -75.3416 },
  "zip:19512": { latitude: 40.3337, longitude: -75.6374 },
  "city:boyertown:pa": { latitude: 40.3337, longitude: -75.6374 },
  "zip:18944": { latitude: 40.372, longitude: -75.2927 },
  "city:perkasie:pa": { latitude: 40.372, longitude: -75.2927 },
  "zip:18901": { latitude: 40.3101, longitude: -75.1299 },
  "city:doylestown:pa": { latitude: 40.3101, longitude: -75.1299 },
  "zip:18917": { latitude: 40.3718, longitude: -75.2016 },
  "city:dublin:pa": { latitude: 40.3718, longitude: -75.2016 },
  "zip:18960": { latitude: 40.3537, longitude: -75.3049 },
  "city:sellersville:pa": { latitude: 40.3537, longitude: -75.3049 },
  "zip:18018": { latitude: 40.6259, longitude: -75.3705 },
  "zip:18020": { latitude: 40.6595, longitude: -75.3096 },
  "city:bethlehem:pa": { latitude: 40.6259, longitude: -75.3705 },
  "zip:18101": { latitude: 40.6023, longitude: -75.4714 },
  "zip:18102": { latitude: 40.6084, longitude: -75.4812 },
  "zip:18103": { latitude: 40.5773, longitude: -75.4547 },
  "zip:18104": { latitude: 40.6115, longitude: -75.5343 },
  "city:allentown:pa": { latitude: 40.6023, longitude: -75.4714 },
  "zip:18042": { latitude: 40.6884, longitude: -75.2207 },
  "city:easton:pa": { latitude: 40.6884, longitude: -75.2207 },
  "zip:19464": { latitude: 40.2454, longitude: -75.6496 },
  "city:pottstown:pa": { latitude: 40.2454, longitude: -75.6496 },
  "zip:19446": { latitude: 40.2415, longitude: -75.2838 },
  "city:lansdale:pa": { latitude: 40.2415, longitude: -75.2838 },
  "zip:19401": { latitude: 40.1215, longitude: -75.3399 },
  "city:norristown:pa": { latitude: 40.1215, longitude: -75.3399 },
  "zip:19440": { latitude: 40.2798, longitude: -75.2993 },
  "city:hatfield:pa": { latitude: 40.2798, longitude: -75.2993 },
  "zip:18964": { latitude: 40.3118, longitude: -75.3252 },
  "city:souderton:pa": { latitude: 40.3118, longitude: -75.3252 },
  "zip:18036": { latitude: 40.5115, longitude: -75.3905 },
  "city:coopersburg:pa": { latitude: 40.5115, longitude: -75.3905 },
  "zip:18049": { latitude: 40.5395, longitude: -75.4969 },
  "city:emmaus:pa": { latitude: 40.5395, longitude: -75.4969 },
  "city:philadelphia:pa": { latitude: 39.9526, longitude: -75.1652 },
};

function cleanString(value: unknown) {
  return String(value || "").trim();
}

function cleanZip(value: unknown) {
  return cleanString(value).replace(/\D/g, "").slice(0, 5);
}

function normalizeText(value: unknown) {
  return cleanString(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeStatus(value: unknown) {
  return cleanString(value).toLowerCase();
}

function slugify(value: unknown) {
  const slug = normalizeText(value).replace(/\s+/g, "-");
  return slug || "guru";
}

function isNegativeGuruStatus(value: unknown) {
  return [
    "inactive",
    "suspended",
    "rejected",
    "paused",
    "deleted",
    "archived",
    "not_approved",
    "not approved",
  ].includes(normalizeStatus(value));
}

function hasExplicitFalse(value: unknown) {
  return value === false || normalizeStatus(value) === "false";
}

function hasPositiveValue(value: unknown) {
  return (
    value === true ||
    [
      "true",
      "yes",
      "active",
      "approved",
      "bookable",
      "public",
      "visible",
    ].includes(normalizeStatus(value))
  );
}

function isValidEmail(value: unknown) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanString(value));
}

function isUsableEmail(value: unknown) {
  const email = normalizeStatus(value);

  if (!isValidEmail(email)) return false;

  return !(
    email.endsWith(PLACEHOLDER_EMAIL_DOMAIN) ||
    email.endsWith("@example.com") ||
    email.includes("placeholder") ||
    email.startsWith("paste_")
  );
}

function getGuruPhone(guru: GuruRow) {
  return cleanString(
    guru.phone_e164 ||
      guru.phone_number ||
      guru.phone ||
      guru.mobile_phone ||
      guru.mobile ||
      guru.contact_phone,
  );
}

function isUsablePhone(value: unknown) {
  const rawPhone = cleanString(value);
  const digits = rawPhone.replace(/\D/g, "");

  if (!rawPhone || /x{3}/i.test(rawPhone)) return false;
  if (digits.length < 10 || digits.length > 15) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  return true;
}

function hasUsableContact(guru: GuruRow) {
  return isUsableEmail(guru.email) || isUsablePhone(getGuruPhone(guru));
}

function isApprovedLocationMissingSetupPreview(guru: GuruRow) {
  if (!LOCATION_MISSING_SETUP_PREVIEW_EMAILS.has(normalizeStatus(guru.email))) {
    return false;
  }

  // These legacy exceptions are for location-missing setup only. A corrected
  // service area and explicit booking approval must release the old preview.
  const hasCompleteServiceLocation = Boolean(
    getGuruCity(guru) &&
      getGuruState(guru) &&
      getGuruZip(guru).length === 5,
  );

  return !(hasCompleteServiceLocation && isBookableSearchGuru(guru));
}

function parseServiceArea(value: unknown) {
  const raw = cleanString(value);

  if (!raw) {
    return {
      city: "",
      state: "",
      zip: "",
    };
  }

  const zip = cleanZip(raw);
  const withoutZip = raw
    .replace(/\b\d{5}(?:-\d{4})?\b/g, "")
    .replace(/[·|]/g, ",")
    .replace(/\s+/g, " ")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .trim();

  const commaParts = withoutZip
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (commaParts.length >= 2) {
    return {
      city: commaParts[0],
      state: commaParts[1],
      zip,
    };
  }

  const stateMatch = withoutZip.match(/\b([A-Za-z]{2})$/);

  if (stateMatch) {
    return {
      city: withoutZip.slice(0, stateMatch.index).trim(),
      state: stateMatch[1],
      zip,
    };
  }

  return {
    city: withoutZip,
    state: "",
    zip,
  };
}

function getGuruName(guru: GuruRow) {
  return cleanString(guru.display_name || guru.full_name || guru.name || "Guru");
}

function getGuruCity(guru: GuruRow) {
  const parsedServiceArea = parseServiceArea(guru.service_area);

  return cleanString(
    guru.service_city ||
      guru.city ||
      parsedServiceArea.city,
  );
}

function getGuruState(guru: GuruRow) {
  const parsedServiceArea = parseServiceArea(guru.service_area);

  return cleanString(
    guru.service_state ||
      guru.state ||
      parsedServiceArea.state,
  );
}

function getGuruRole(guru: GuruRow) {
  return normalizeStatus(guru.role || guru.user_role || guru.account_type);
}

function sourceRowLooksLikeGuru(tableName: string, guru: GuruRow) {
  if (tableName === "public_guru_search_profiles" || tableName === "gurus") {
    return true;
  }

  const role = getGuruRole(guru);
  const source = normalizeStatus(
    guru.source || guru.profile_source || guru.search_source,
  );

  return (
    role === "guru" ||
    role === "sitter" ||
    role.includes("guru") ||
    source.includes("guru") ||
    source.includes("sitter")
  );
}

function isSearchSuppressedGuru(guru: GuruRow) {
  const status = normalizeStatus(guru.status);
  const applicationStatus = normalizeStatus(guru.application_status);

  if (hasExplicitFalse(guru.is_public)) return true;
  if (hasExplicitFalse(guru.is_public_visible)) return true;
  if (hasExplicitFalse(guru.is_active)) return true;

  return isNegativeGuruStatus(status) || isNegativeGuruStatus(applicationStatus);
}

function isPublicSearchGuru(guru: GuruRow) {
  const status = normalizeStatus(guru.status);
  const applicationStatus = normalizeStatus(guru.application_status);
  const adminStatus = normalizeStatus(guru.admin_status);
  const publicStatus = normalizeStatus(guru.public_status);

  if (isSearchSuppressedGuru(guru)) return false;

  return (
    guru.is_public === true ||
    guru.is_public_visible === true ||
    publicStatus === "public" ||
    publicStatus === "visible" ||
    adminStatus === "approved" ||
    applicationStatus === "public" ||
    applicationStatus === "visible" ||
    applicationStatus === "bookable" ||
    status === "public" ||
    status === "visible" ||
    status === "bookable" ||
    status === "active"
  );
}

function isBookableSearchGuru(guru: GuruRow) {
  const status = normalizeStatus(guru.status);
  const applicationStatus = normalizeStatus(guru.application_status);
  const bookingStatus = normalizeStatus(guru.booking_status);
  const adminStatus = normalizeStatus(guru.admin_status);
  const qualityStatus = normalizeStatus(guru.profile_quality_status);

  if (!isPublicSearchGuru(guru)) return false;
  if (isPlaceholderSearchGuru(guru)) return false;
  if (adminStatus === "placeholder" || qualityStatus === "placeholder") return false;
  if (hasExplicitFalse(guru.is_accepting_bookings)) return false;
  if (hasExplicitFalse(guru.accepting_bookings)) return false;

  // Admin/is_bookable is authoritative. Do not let a stale listed_only status
  // (or profiles-merge residue) block an explicitly bookable Guru.
  if (guru.is_bookable === true) return true;

  if (hasExplicitFalse(guru.is_bookable)) return false;
  if (bookingStatus === "listed_only" || bookingStatus === "not_listed") return false;

  return (
    hasPositiveValue(guru.is_accepting_bookings) ||
    hasPositiveValue(guru.accepting_bookings) ||
    bookingStatus === "bookable" ||
    bookingStatus === "requestable" ||
    applicationStatus === "bookable" ||
    status === "bookable" ||
    (adminStatus === "approved" && qualityStatus === "bookable")
  );
}

function isDemoSearchGuru(guru: GuruRow) {
  const normalizedName = normalizeText(getGuruName(guru));

  if (!DEMO_GURU_NAMES.has(normalizedName)) return false;
  if (!getGuruCity(guru) || !getGuruState(guru)) return false;

  const email = normalizeStatus(guru.email);
  const qualityStatus = normalizeStatus(guru.profile_quality_status);
  const source = normalizeStatus(
    guru.source || guru.profile_source || guru.search_source,
  );

  return (
    !isValidEmail(email) ||
    email.endsWith("@example.com") ||
    email === "suzyq@gmail.com" ||
    qualityStatus.includes("demo") ||
    qualityStatus.includes("seed") ||
    qualityStatus.includes("fallback") ||
    source.includes("seed") ||
    source.includes("demo") ||
    source.includes("canonical")
  );
}

function isPlaceholderSearchGuru(guru: GuruRow) {
  const normalizedName = normalizeText(getGuruName(guru));
  const email = normalizeStatus(guru.email);
  const adminStatus = normalizeStatus(guru.admin_status);
  const publicStatus = normalizeStatus(guru.public_status);
  const qualityStatus = normalizeStatus(guru.profile_quality_status);
  const bookingStatus = normalizeStatus(guru.booking_status);
  const source = normalizeStatus(
    guru.source || guru.profile_source || guru.search_source,
  );

  return (
    DEMO_GURU_NAMES.has(normalizedName) ||
    email.endsWith(PLACEHOLDER_EMAIL_DOMAIN) ||
    adminStatus === "placeholder" ||
    publicStatus === "visible_placeholder" ||
    qualityStatus === "placeholder" ||
    qualityStatus.includes("demo") ||
    qualityStatus.includes("seed") ||
    source.includes("seed") ||
    source.includes("demo")
  );
}

function shouldDisplaySearchGuru(guru: GuruRow) {
  if (isBlockedGuruAccount(guru)) return false;

  if (isApprovedLocationMissingSetupPreview(guru)) {
    return true;
  }

  if (!hasBasicLocationSignal(guru)) return false;

  return (
    isPublicSearchGuru(guru) ||
    isDemoSearchGuru(guru) ||
    isLocationReadySetupGuru(guru)
  );
}

function getGuruZip(guru: GuruRow) {
  const parsedServiceArea = parseServiceArea(guru.service_area);

  return cleanZip(
    guru.service_zip ||
      guru.service_zip_code ||
      guru.zip_code ||
      parsedServiceArea.zip,
  );
}

function getGuruIdentityValues(guru: GuruRow) {
  return [
    guru.id,
    guru.user_id,
    guru.profile_id,
    guru.guru_id,
    guru.slug,
    guru.email,
  ]
    .map((value) => cleanString(value).toLowerCase())
    .filter(Boolean);
}

function isBlockedGuruAccount(guru: GuruRow) {
  return getGuruIdentityValues(guru).some((value) =>
    PERMANENTLY_BLOCKED_GURU_IDS.has(value),
  );
}

function hasBasicLocationSignal(guru: GuruRow) {
  return Boolean(
    getGuruZip(guru) ||
      (getGuruCity(guru) && getGuruState(guru)) ||
      hasCoordinates(guru),
  );
}

function isLocationReadySetupGuru(guru: GuruRow) {
  const status = normalizeStatus(guru.status);
  const applicationStatus = normalizeStatus(guru.application_status);
  const adminStatus = normalizeStatus(guru.admin_status);
  const publicStatus = normalizeStatus(guru.public_status);

  if (isBlockedGuruAccount(guru)) return false;
  if (isPlaceholderSearchGuru(guru)) return false;
  if (hasExplicitFalse(guru.is_active)) return false;

  if (
    isNegativeGuruStatus(status) ||
    isNegativeGuruStatus(applicationStatus) ||
    ["suspended", "rejected", "deleted", "archived"].includes(adminStatus)
  ) {
    return false;
  }

  if (["hidden", "private", "suppressed"].includes(publicStatus)) {
    return false;
  }

  return hasUsableContact(guru) && hasBasicLocationSignal(guru);
}

function hasCoordinates(guru: GuruRow) {
  const latitude = Number(guru.service_latitude || guru.latitude || guru.lat);
  const longitude = Number(guru.service_longitude || guru.longitude || guru.lng);

  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude !== 0 &&
    longitude !== 0
  );
}

function isGenericGuruName(value: unknown) {
  const normalized = normalizeText(value);

  return !normalized || ["guru", "pet care guru", "sitter", "pet sitter"].includes(normalized);
}

function getGuruDedupeKeys(guru: GuruRow) {
  const keys = new Set<string>();
  const email = normalizeStatus(guru.email);
  const userId = cleanString(guru.user_id);
  const slug = normalizeText(guru.slug);
  const name = normalizeText(getGuruName(guru));
  const city = normalizeText(getGuruCity(guru));
  const state = normalizeStatus(getGuruState(guru));
  const zip = getGuruZip(guru);
  const photo = normalizeText(getGuruPhotoUrl(guru));
  const source = normalizeStatus(guru.source || guru.profile_source || guru.search_source);
  const qualityStatus = normalizeStatus(guru.profile_quality_status);
  const shouldUseNameOnlyKey =
    source.includes("fallback") ||
    source.includes("orphan") ||
    qualityStatus.includes("fallback") ||
    qualityStatus.includes("orphan") ||
    !city ||
    !state ||
    !zip;

  if (isValidEmail(email)) keys.add(`email:${email}`);
  if (userId) keys.add(`user:${userId}`);
  if (slug && !isGenericGuruName(slug)) keys.add(`slug:${slug}`);

  if (name && !isGenericGuruName(name)) {
    if (city && state) keys.add(`name-location:${name}:${city}:${state}`);
    if (zip) keys.add(`name-zip:${name}:${zip}`);
    if (photo) keys.add(`name-photo:${name}:${photo}`);
    if (shouldUseNameOnlyKey) keys.add(`name:${name}`);
  }

  if (!keys.size && cleanString(guru.id)) keys.add(`id:${cleanString(guru.id)}`);

  return Array.from(keys);
}

function getGuruQualityScore(guru: GuruRow) {
  const source = normalizeStatus(guru.source || guru.profile_source || guru.search_source);
  const qualityStatus = normalizeStatus(guru.profile_quality_status);
  const radius = readNumber(guru.service_radius_miles || guru.radius_miles, 0) || 0;

  let score = 0;

  if (isBookableSearchGuru(guru)) score += 80;
  if (isPublicSearchGuru(guru)) score += 50;
  if (isValidEmail(guru.email)) score += 18;
  if (!isGenericGuruName(getGuruName(guru))) score += 12;
  if (getGuruZip(guru)) score += 10;
  if (getGuruCity(guru)) score += 8;
  if (getGuruState(guru)) score += 8;
  if (!hasBasicLocationSignal(guru)) score -= 40;
  if (getGuruPhotoUrl(guru)) score += 12;
  if (cleanString(guru.bio)) score += 12;
  if (Array.isArray(guru.services) && guru.services.length > 0) score += guru.services.length;
  if (readNumber(guru.hourly_rate || guru.rate, null) !== null) score += 8;
  if (radius > 0) score += 4;
  if (hasCoordinates(guru)) score += 8;
  if (guru.is_verified) score += 6;
  if (readNumber(guru.review_count, 0)) score += 4;
  if (source.includes("public_search") || source.includes("override")) score += 8;
  if (source.includes("profile fallback") || source.includes("fallback")) score -= 18;
  if (qualityStatus.includes("orphan")) score -= 25;
  if (qualityStatus.includes("fallback")) score -= 12;

  return score;
}

function chooseTextValue(primary: unknown, secondary: unknown) {
  const primaryText = cleanString(primary);
  if (primaryText) return primary;

  const secondaryText = cleanString(secondary);
  return secondaryText ? secondary : primary;
}

function chooseNumberValue(primary: unknown, secondary: unknown) {
  const primaryNumber = Number(primary);
  if (Number.isFinite(primaryNumber) && primaryNumber > 0) return primary;

  const secondaryNumber = Number(secondary);
  return Number.isFinite(secondaryNumber) && secondaryNumber > 0
    ? secondary
    : primary;
}

function chooseSearchBoolean(
  primary: unknown,
  secondary: unknown,
): boolean | null | undefined {
  if (primary === true || secondary === true) return true;
  if (primary === false && secondary === false) return false;
  if (typeof primary === "boolean") return primary;
  if (typeof secondary === "boolean") return secondary;
  return undefined;
}

function chooseBookingSafetyBoolean(
  primary: unknown,
  secondary: unknown,
): boolean | null | undefined {
  // Prefer true when merging duplicate search sources. Profiles often default
  // is_bookable=false and previously poisoned gurus.is_bookable=true.
  if (primary === true || secondary === true) return true;
  if (primary === false && secondary === false) return false;
  if (typeof primary === "boolean") return primary;
  if (typeof secondary === "boolean") return secondary;
  return undefined;
}

function chooseBookingStatusValue(primary: unknown, secondary: unknown) {
  const rank = (value: unknown) => {
    const status = normalizeStatus(value);
    if (status === "bookable") return 4;
    if (status === "requestable") return 3;
    if (status === "listed_only") return 2;
    if (status === "not_listed") return 1;
    return 0;
  };

  return rank(primary) >= rank(secondary) ? primary : secondary;
}

function mergeServices(primary?: string[] | null, secondary?: string[] | null) {
  const services = [...(primary || []), ...(secondary || [])]
    .map((service) => cleanString(service))
    .filter(Boolean);

  return Array.from(new Set(services));
}

function mergeDuplicateGuruRows(current: GuruRow, incoming: GuruRow): GuruRow {
  const currentScore = getGuruQualityScore(current);
  const incomingScore = getGuruQualityScore(incoming);
  const primary = incomingScore > currentScore ? incoming : current;
  const secondary = incomingScore > currentScore ? current : incoming;

  return {
    ...secondary,
    ...primary,
    id: chooseTextValue(primary.id, secondary.id) as string | number,
    user_id: chooseTextValue(primary.user_id, secondary.user_id) as string | null,
    profile_id: chooseTextValue(primary.profile_id, secondary.profile_id) as string | null,
    email: chooseTextValue(primary.email, secondary.email) as string | null,
    slug: chooseTextValue(primary.slug, secondary.slug) as string | null,
    display_name: chooseTextValue(primary.display_name, secondary.display_name) as string | null,
    full_name: chooseTextValue(primary.full_name, secondary.full_name) as string | null,
    name: chooseTextValue(primary.name, secondary.name) as string | null,
    title: chooseTextValue(primary.title, secondary.title) as string | null,
    bio: chooseTextValue(primary.bio, secondary.bio) as string | null,
    city: chooseTextValue(primary.city, secondary.city) as string | null,
    state: chooseTextValue(primary.state, secondary.state) as string | null,
    zip_code: chooseTextValue(primary.zip_code, secondary.zip_code) as string | null,
    service_city: chooseTextValue(primary.service_city, secondary.service_city) as string | null,
    service_state: chooseTextValue(primary.service_state, secondary.service_state) as string | null,
    service_zip: chooseTextValue(primary.service_zip, secondary.service_zip) as string | null,
    service_zip_code: chooseTextValue(primary.service_zip_code, secondary.service_zip_code) as string | null,
    profile_photo_url: chooseTextValue(primary.profile_photo_url, secondary.profile_photo_url) as string | null,
    photo_url: chooseTextValue(primary.photo_url, secondary.photo_url) as string | null,
    avatar_url: chooseTextValue(primary.avatar_url, secondary.avatar_url) as string | null,
    image_url: chooseTextValue(primary.image_url, secondary.image_url) as string | null,
    hourly_rate: chooseNumberValue(primary.hourly_rate, secondary.hourly_rate) as number | null,
    rate: chooseNumberValue(primary.rate, secondary.rate) as number | null,
    service_radius_miles: chooseNumberValue(primary.service_radius_miles, secondary.service_radius_miles) as string | number | null,
    radius_miles: chooseNumberValue(primary.radius_miles, secondary.radius_miles) as string | number | null,
    service_latitude: chooseNumberValue(primary.service_latitude, secondary.service_latitude) as string | number | null,
    service_longitude: chooseNumberValue(primary.service_longitude, secondary.service_longitude) as string | number | null,
    latitude: chooseNumberValue(primary.latitude, secondary.latitude) as string | number | null,
    longitude: chooseNumberValue(primary.longitude, secondary.longitude) as string | number | null,
    is_public: chooseSearchBoolean(primary.is_public, secondary.is_public),
    is_public_visible: chooseSearchBoolean(primary.is_public_visible, secondary.is_public_visible),
    is_active: chooseSearchBoolean(primary.is_active, secondary.is_active),
    is_bookable: chooseBookingSafetyBoolean(
      primary.is_bookable,
      secondary.is_bookable,
    ),
    is_accepting_bookings: chooseBookingSafetyBoolean(
      primary.is_accepting_bookings,
      secondary.is_accepting_bookings,
    ),
    accepting_bookings: chooseBookingSafetyBoolean(
      primary.accepting_bookings,
      secondary.accepting_bookings,
    ),
    booking_status: chooseBookingStatusValue(
      primary.booking_status,
      secondary.booking_status,
    ) as string | null,
    application_status: chooseTextValue(
      primary.application_status,
      secondary.application_status,
    ) as string | null,
    status: chooseTextValue(primary.status, secondary.status) as string | null,
    admin_status: chooseTextValue(
      primary.admin_status,
      secondary.admin_status,
    ) as string | null,
    public_status: chooseTextValue(
      primary.public_status,
      secondary.public_status,
    ) as string | null,
    profile_quality_status: chooseTextValue(
      primary.profile_quality_status,
      secondary.profile_quality_status,
    ) as string | null,
    services: mergeServices(primary.services, secondary.services),
  };
}

function dedupeGuruRows(gurus: GuruRow[]) {
  const mergedRows: GuruRow[] = [];
  const keyToIndex = new Map<string, number>();

  gurus.forEach((guru) => {
    const keys = getGuruDedupeKeys(guru);
    const existingIndex = keys
      .map((key) => keyToIndex.get(key))
      .find((index): index is number => typeof index === "number");

    if (existingIndex === undefined) {
      const nextIndex = mergedRows.length;
      mergedRows.push(guru);
      keys.forEach((key) => keyToIndex.set(key, nextIndex));
      return;
    }

    mergedRows[existingIndex] = mergeDuplicateGuruRows(
      mergedRows[existingIndex],
      guru,
    );

    getGuruDedupeKeys(mergedRows[existingIndex]).forEach((key) =>
      keyToIndex.set(key, existingIndex),
    );
  });

  return mergedRows;
}

function readNumber(value: unknown, fallback: number | null = null) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getOverrideKeysForGuru(guru: GuruRow) {
  return [
    normalizeStatus(guru.email) ? `email:${normalizeStatus(guru.email)}` : "",
    cleanString(guru.user_id) ? `user:${cleanString(guru.user_id)}` : "",
    cleanString(guru.id) ? `id:${cleanString(guru.id)}` : "",
  ].filter(Boolean);
}

function getOverrideKeysForRow(override: PublicSearchOverrideRow) {
  return [
    normalizeStatus(override.email)
      ? `email:${normalizeStatus(override.email)}`
      : "",
    cleanString(override.user_id) ? `user:${cleanString(override.user_id)}` : "",
    cleanString(override.source_id)
      ? `id:${cleanString(override.source_id)}`
      : "",
  ].filter(Boolean);
}

function buildOverrideMap(overrides: PublicSearchOverrideRow[]) {
  const overrideMap = new Map<string, PublicSearchOverrideRow>();

  overrides.forEach((override) => {
    getOverrideKeysForRow(override).forEach((key) => {
      overrideMap.set(key, override);
    });
  });

  return overrideMap;
}

function findOverrideForGuru(
  guru: GuruRow,
  overrideMap: Map<string, PublicSearchOverrideRow>,
) {
  for (const key of getOverrideKeysForGuru(guru)) {
    const override = overrideMap.get(key);
    if (override) return override;
  }

  return null;
}

function chooseOverrideString(
  overrideValue: unknown,
  currentValue: unknown,
  fallbackValue?: string | null,
) {
  const overrideText = cleanString(overrideValue);
  if (overrideText) return overrideText;

  const currentText = cleanString(currentValue);
  if (currentText) return currentText;

  return fallbackValue || null;
}

function applyOverrideToGuru(
  guru: GuruRow,
  overrideMap: Map<string, PublicSearchOverrideRow>,
): GuruRow {
  const override = findOverrideForGuru(guru, overrideMap);

  if (!override) return guru;
  // Name privacy does not create a listing or change booking/visibility flags.
  if (override.reason === FIRST_NAME_PRIVACY_REASON) {
    return applyFirstNamePrivacyOverride(guru, override);
  }

  const publicVisible =
    typeof override.is_public_visible === "boolean"
      ? override.is_public_visible
      : undefined;
  const bookable =
    typeof override.is_bookable === "boolean" ? override.is_bookable : undefined;
  const active =
    typeof override.is_active === "boolean" ? override.is_active : undefined;

  const acceptingBookings =
    typeof override.is_accepting_bookings === "boolean"
      ? override.is_accepting_bookings
      : typeof override.accepting_bookings === "boolean"
        ? override.accepting_bookings
        : bookable;

  return {
    ...guru,
    display_name: chooseOverrideString(override.display_name, guru.display_name),
    full_name: chooseOverrideString(
      override.display_name,
      guru.full_name,
      getGuruName(guru),
    ),
    slug: chooseOverrideString(override.slug, guru.slug),
    is_public: publicVisible ?? guru.is_public,
    is_public_visible: publicVisible ?? guru.is_public_visible,
    is_active: active ?? guru.is_active,
    is_bookable: bookable ?? guru.is_bookable,
    is_accepting_bookings: acceptingBookings ?? guru.is_accepting_bookings,
    accepting_bookings: acceptingBookings ?? guru.accepting_bookings,
    admin_status: chooseOverrideString(override.admin_status, guru.admin_status),
    public_status: chooseOverrideString(
      override.public_status,
      guru.public_status,
      publicVisible === true ? "public" : undefined,
    ),
    status: chooseOverrideString(
      override.status,
      guru.status,
      bookable === true ? "bookable" : publicVisible === true ? "active" : undefined,
    ),
    application_status: chooseOverrideString(
      override.application_status,
      guru.application_status,
      bookable === true ? "bookable" : publicVisible === true ? "public" : undefined,
    ),
    booking_status: chooseOverrideString(
      override.booking_status,
      guru.booking_status,
      bookable === true ? "bookable" : undefined,
    ),
    service_city: chooseOverrideString(override.service_city, guru.service_city),
    service_state: chooseOverrideString(override.service_state, guru.service_state),
    service_zip: chooseOverrideString(override.service_zip, guru.service_zip),
    service_zip_code: chooseOverrideString(
      override.service_zip,
      guru.service_zip_code,
    ),
    service_radius_miles:
      override.service_radius_miles ?? guru.service_radius_miles,
    radius_miles: override.service_radius_miles ?? guru.radius_miles,
    service_latitude: override.service_latitude ?? guru.service_latitude,
    service_longitude: override.service_longitude ?? guru.service_longitude,
    latitude: override.service_latitude ?? guru.latitude,
    longitude: override.service_longitude ?? guru.longitude,
    services:
      Array.isArray(override.services) && override.services.length > 0
        ? override.services
        : guru.services,
    search_source: "admin_visibility_override",
  };
}

function overrideToStandaloneGuru(override: PublicSearchOverrideRow): GuruRow {
  const displayName = cleanString(override.display_name || "Guru");
  const email = normalizeStatus(override.email);
  const fallbackId = email
    ? `override-${email.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}`
    : `override-${slugify(displayName)}`;
  const bookable = override.is_bookable === true;
  const publicVisible = override.is_public_visible !== false;

  return {
    id: cleanString(override.source_id) || cleanString(override.user_id) || fallbackId,
    user_id: cleanString(override.user_id) || null,
    email: email || null,
    role: "guru",
    slug: cleanString(override.slug) || slugify(displayName),
    display_name: displayName,
    full_name: displayName,
    name: displayName,
    title: "Pet Care Guru",
    city: cleanString(override.service_city) || null,
    state: cleanString(override.service_state) || null,
    zip_code: cleanZip(override.service_zip) || null,
    service_city: cleanString(override.service_city) || null,
    service_state: cleanString(override.service_state) || null,
    service_zip: cleanZip(override.service_zip) || null,
    service_zip_code: cleanZip(override.service_zip) || null,
    status: cleanString(override.status) || (bookable ? "bookable" : "active"),
    application_status:
      cleanString(override.application_status) || (bookable ? "bookable" : "public"),
    booking_status: cleanString(override.booking_status) || (bookable ? "bookable" : "listed_only"),
    admin_status: cleanString(override.admin_status) || "approved",
    public_status: cleanString(override.public_status) || "public",
    is_public: publicVisible,
    is_public_visible: publicVisible,
    is_active: override.is_active !== false,
    is_bookable: bookable,
    is_accepting_bookings:
      override.is_accepting_bookings ?? override.accepting_bookings ?? bookable,
    accepting_bookings:
      override.accepting_bookings ?? override.is_accepting_bookings ?? bookable,
    service_area_enabled: true,
    service_radius_miles: override.service_radius_miles || 25,
    radius_miles: override.service_radius_miles || 25,
    service_latitude: override.service_latitude || null,
    service_longitude: override.service_longitude || null,
    latitude: override.service_latitude || null,
    longitude: override.service_longitude || null,
    services:
      Array.isArray(override.services) && override.services.length > 0
        ? override.services
        : ["Dog Walking", "Pet Sitting", "Drop-In Visits"],
    search_source: "admin_override_standalone",
  };
}

/** SEO needs complete source coverage, not the interactive search's 500-row cap.
 * Fail closed on incomplete reads; never publish an incomplete directory.
 */
async function readDirectoryRows(table:string,role?:string){
 const rows:Record<string,unknown>[]=[];
 const size=500;
 // Bound work to protect the public route. If exceeded, signal unavailable rather than truncating.
 for(let offset=0;offset<100000;offset+=size){
  let query=supabaseAdmin.from(table).select("*").order("id",{ascending:true}).range(offset,offset+size-1);
  if(role)query=query.eq("target_role",role);
  const {data,error}=await query;
  if(error)return {data:null,error};
  const batch=(data||[]) as Record<string,unknown>[];
  rows.push(...batch);
  if(batch.length<size)return {data:rows,error:null};
 }
 throw Error("SEO directory source exceeded safe pagination limit: "+table);
}
async function loadPublicSearchOverrides(fullDirectory=false) {
  const { data, error } = fullDirectory ? await readDirectoryRows("sitguru_public_search_overrides","guru") : await supabaseAdmin
    .from("sitguru_public_search_overrides")
    .select("*")
    .eq("target_role", "guru")
    .limit(500);

  if (error) {
    if(fullDirectory)throw Error("Public search override source unavailable");
    if (
      error.code === "42P01" ||
      error.message.toLowerCase().includes("does not exist")
    ) {
      return [] as PublicSearchOverrideRow[];
    }

    console.warn("Public Guru search override table could not be read:", error.message);
    return [] as PublicSearchOverrideRow[];
  }

  return (data || []) as PublicSearchOverrideRow[];
}

function getGuruPublicSlug(guru: GuruRow) {
  return slugify(
    guru.public_slug ||
      guru.slug ||
      guru.display_name ||
      guru.full_name ||
      guru.name ||
      guru.email ||
      guru.id,
  );
}

function getGuruPublicIdentifier(guru: GuruRow) {
  return encodeURIComponent(getGuruPublicSlug(guru));
}

function getGuruProfileUrl(guru: GuruRow) {
  return `/guru/${getGuruPublicIdentifier(guru)}`;
}

function getGuruBookingUrl(guru: GuruRow, canBook: boolean) {
  return canBook ? `/book/${getGuruPublicIdentifier(guru)}` : null;
}

function getFallbackCoordinatesForGuru(guru: GuruRow) {
  const zip = getGuruZip(guru);
  if (zip && FALLBACK_LOCATION_COORDINATES[`zip:${zip}`]) {
    return FALLBACK_LOCATION_COORDINATES[`zip:${zip}`];
  }

  const city = normalizeText(getGuruCity(guru));
  const state = normalizeStatus(getGuruState(guru));
  if (city && state && FALLBACK_LOCATION_COORDINATES[`city:${city}:${state}`]) {
    return FALLBACK_LOCATION_COORDINATES[`city:${city}:${state}`];
  }

  return null;
}

function getGuruCoordinates(guru: GuruRow) {
  const latitude = Number(guru.service_latitude || guru.latitude || guru.lat);
  const longitude = Number(guru.service_longitude || guru.longitude || guru.lng);

  if (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude !== 0 &&
    longitude !== 0
  ) {
    return { latitude, longitude };
  }

  return getFallbackCoordinatesForGuru(guru);
}

function getPublicListingState(
  guru: GuruRow,
  canBook: boolean,
  isPlaceholder: boolean,
) {
  if (isPlaceholder) return "preview";
  if (canBook) return "bookable";

  const bookingStatus = normalizeStatus(guru.booking_status);

  if (
    bookingStatus === "listed_only" ||
    guru.is_public_visible === true ||
    guru.is_public === true
  ) {
    return "listed_only";
  }

  return "preview";
}

function getDisplayStatus(
  listingState: "bookable" | "listed_only" | "preview",
) {
  if (listingState === "bookable") return "Bookable";
  if (listingState === "listed_only") return "Booking opens soon";
  return "Profile Preview";
}

function normalizeGuruForPublicSearch(guru: GuruRow) {
  const isPlaceholder =
    isPlaceholderSearchGuru(guru) || isDemoSearchGuru(guru);
  const isApprovedLocationMissingPreview =
    isApprovedLocationMissingSetupPreview(guru);
  const canBook = isApprovedLocationMissingPreview
    ? false
    : isBookableSearchGuru(guru);
  const listingState = isApprovedLocationMissingPreview
    ? "preview"
    : getPublicListingState(
        guru,
        canBook,
        isPlaceholder,
      );
  const isListedOnly = listingState === "listed_only";
  const radius = isApprovedLocationMissingPreview
    ? null
    : readNumber(
        guru.service_radius_miles || guru.radius_miles,
        isPlaceholder ? 50 : 25,
      );
  // Always resolve map pins for listed/"opens soon" Gurus when location exists.
  // Location-missing preview accounts stay unmapped until they add a ZIP/city.
  const coordinates = getGuruCoordinates(guru);
  const publicSlug = getGuruPublicSlug(guru);
  const profileUrl = getGuruProfileUrl(guru);
  const bookingUrl = getGuruBookingUrl(guru, canBook);
  const profilePhotoUrl = getGuruPhotoUrl(guru) || null;

  return {
    id: guru.id,
    user_id: guru.user_id,
    profile_id: guru.profile_id,
    guru_id: guru.guru_id,
    slug: guru.slug || publicSlug,
    public_slug: guru.public_slug || publicSlug,
    display_name: guru.display_name || guru.full_name || guru.name || "Guru",
    full_name: guru.full_name || guru.display_name || guru.name || "Guru",
    title: guru.title || "Pet Care Guru",
    bio: guru.bio || null,
    city: guru.city || guru.service_city || null,
    state: guru.state || guru.service_state || null,
    zip_code: guru.zip_code || guru.service_zip || guru.service_zip_code || null,
    service_city: guru.service_city || guru.city || null,
    service_state: guru.service_state || guru.state || null,
    service_zip: guru.service_zip || guru.service_zip_code || guru.zip_code || null,
    service_zip_code: guru.service_zip_code || guru.service_zip || guru.zip_code || null,
    status: isPlaceholder || isApprovedLocationMissingPreview
      ? "active"
      : guru.status || (canBook ? "bookable" : "active"),
    application_status: isPlaceholder || isApprovedLocationMissingPreview
      ? "preview"
      : guru.application_status || (canBook ? "bookable" : "public"),
    booking_status: isPlaceholder || isApprovedLocationMissingPreview
      ? "listed_only"
      : canBook
        ? "bookable"
        : "listed_only",
    admin_status:
      guru.admin_status ||
      (isPlaceholder
        ? "placeholder"
        : isApprovedLocationMissingPreview
          ? "more_info_needed"
          : "approved"),
    public_status: isApprovedLocationMissingPreview
      ? "visible_setup_in_progress"
      : guru.public_status || "public",
    profile_quality_status:
      guru.profile_quality_status ||
      (isPlaceholder
        ? "placeholder"
        : isApprovedLocationMissingPreview
          ? "setup_in_progress"
          : canBook
            ? "bookable"
            : "public"),
    is_public: true,
    is_public_visible: true,
    is_active: isPlaceholder ? true : guru.is_active ?? true,
    is_bookable: canBook,
    is_accepting_bookings: canBook,
    accepting_bookings: canBook,
    can_show_in_search: true,
    can_view_profile: true,
    can_book: canBook,
    is_placeholder: isPlaceholder,
    is_listed_only: isListedOnly,
    public_listing_state: listingState,
    profile_url: profileUrl,
    booking_url: bookingUrl,
    display_status: getDisplayStatus(listingState),
    booking_button_label: canBook ? "Book now" : "Booking opens soon",
    booking_button_disabled: !canBook,
    booking_button_variant: canBook ? "primary" : "subdued",
    booking_message: canBook
      ? "This Guru is accepting booking requests."
      : isListedOnly
        ? "This Guru is visible while finishing setup and is not accepting bookings yet."
        : "This profile is available for preview only.",
    has_service_location: !isApprovedLocationMissingPreview,
    location_status: isApprovedLocationMissingPreview
      ? "coming_soon"
      : "ready",
    location_display: isApprovedLocationMissingPreview
      ? "Location coming soon"
      : [getGuruCity(guru), getGuruState(guru), getGuruZip(guru)]
          .filter(Boolean)
          .join(" "),
    map_ready: Boolean(coordinates),
    service_area_enabled: isApprovedLocationMissingPreview
      ? false
      : guru.service_area_enabled ?? true,
    service_radius_miles: isApprovedLocationMissingPreview
      ? null
      : Math.max(Number(radius || 25), isPlaceholder ? 50 : 1),
    radius_miles: isApprovedLocationMissingPreview
      ? null
      : Math.max(Number(radius || 25), isPlaceholder ? 50 : 1),
    service_latitude: coordinates?.latitude ?? guru.service_latitude ?? guru.latitude ?? guru.lat ?? null,
    service_longitude: coordinates?.longitude ?? guru.service_longitude ?? guru.longitude ?? guru.lng ?? null,
    latitude: coordinates?.latitude ?? guru.latitude ?? guru.service_latitude ?? guru.lat ?? null,
    longitude: coordinates?.longitude ?? guru.longitude ?? guru.service_longitude ?? guru.lng ?? null,
    lat: coordinates?.latitude ?? guru.lat ?? guru.latitude ?? guru.service_latitude ?? null,
    lng: coordinates?.longitude ?? guru.lng ?? guru.longitude ?? guru.service_longitude ?? null,
    map_latitude: coordinates?.latitude ?? null,
    map_longitude: coordinates?.longitude ?? null,
    hourly_rate: guru.hourly_rate || guru.rate || null,
    rate: guru.rate || guru.hourly_rate || null,
    experience_years: guru.experience_years || null,
    is_verified: Boolean(guru.is_verified),
    rating_avg: guru.rating_avg || guru.rating || null,
    rating: guru.rating || guru.rating_avg || null,
    review_count: guru.review_count || 0,
    profile_photo_url: profilePhotoUrl,
    photo_url: isUsablePublicPhotoUrl(guru.photo_url) ? guru.photo_url : profilePhotoUrl,
    avatar_url: isUsablePublicPhotoUrl(guru.avatar_url) ? guru.avatar_url : profilePhotoUrl,
    image_url: isUsablePublicPhotoUrl(guru.image_url) ? guru.image_url : profilePhotoUrl,
    services: Array.isArray(guru.services) && guru.services.length > 0
      ? guru.services
      : ["Dog Walking", "Pet Sitting", "Drop-In Visits"],
    search_source:
      guru.search_source ||
      (isPlaceholder
        ? "placeholder_search"
        : isApprovedLocationMissingPreview
          ? "approved_location_missing_preview"
          : "public_search"),
  };
}

async function loadGuruRowsFromTable(
  tableName: string,
  overrideMap: Map<string, PublicSearchOverrideRow>,
  fullDirectory=false,
): Promise<{ rows: GuruRow[]; result: SourceLoadResult }> {
  const { data, error } = fullDirectory?await readDirectoryRows(tableName):await supabaseAdmin
    .from(tableName)
    .select("*")
    .limit(500);

  if (error) {
    const message = error.message || `Could not read ${tableName}`;
    console.warn(`Public Guru search could not read ${tableName}:`, message);
    return {
      rows: [],
      result: {
        tableName,
        loaded: 0,
        displayed: 0,
        error: message,
      },
    };
  }

  const loadedRows = ((data || []) as GuruRow[])
    .filter((guru) => sourceRowLooksLikeGuru(tableName, guru))
    .filter((guru) => !isRemovedGuruAccount(guru))
    .map((guru) =>
      tableName === "profiles" && !guru.profile_id && typeof guru.id === "string"
        ? { ...guru, profile_id: guru.id }
        : guru,
    )
    .map((guru) => applyOverrideToGuru(guru, overrideMap));
  const displayRows = loadedRows.filter(shouldDisplaySearchGuru);

  return {
    rows: displayRows,
    result: {
      tableName,
      loaded: loadedRows.length,
      displayed: displayRows.length,
    },
  };
}

async function withAccountAvatar(guru: GuruRow): Promise<GuruRow> {
  if (isPlaceholderSearchGuru(guru) || getGuruPhotoUrl(guru)) {
    return guru;
  }
  const userId = [guru.user_id, guru.profile_id].find(
    (id): id is string => Boolean(id && isUuid(id)),
  );
  if (!userId) return guru;

  const avatar = await loadAccountAvatar(userId).catch(() => null);
  return avatar && isUsablePublicPhotoUrl(avatar) ? { ...guru, avatar_url: avatar } : guru;
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const debug = url.searchParams.get("debug") === "1";
    const { visibleGurus, overrides, standaloneOverrideRows, sourceResults } = await loadVisiblePublicSearchRows();
    const gurusWithPhotos = await Promise.all(visibleGurus.map(withAccountAvatar));
    const normalizedGurus = gurusWithPhotos
      .map(normalizeGuruForPublicSearch)
      .sort((a, b) => {
        const rank = (guru: {
          can_book?: boolean;
          is_listed_only?: boolean;
          is_placeholder?: boolean;
        }) => {
          if (guru.can_book) return 0;
          if (guru.is_listed_only && !guru.is_placeholder) return 1;
          return 2;
        };

        const rankDifference = rank(a) - rank(b);
        if (rankDifference !== 0) return rankDifference;

        return String(a.display_name || "").localeCompare(
          String(b.display_name || ""),
        );
      });

    return NextResponse.json(
      {
        gurus: normalizedGurus,
        count: normalizedGurus.length,
        ...(debug
          ? {
              debug: {
                overrides_loaded: overrides.length,
                standalone_overrides_displayed: standaloneOverrideRows.length,
                can_book_count: normalizedGurus.filter((guru) => guru.can_book).length,
                setup_visible_count: normalizedGurus.filter(
                  (guru) =>
                    guru.is_listed_only === true &&
                    guru.is_placeholder !== true,
                ).length,
                listed_only_count: normalizedGurus.filter(
                  (guru) => guru.is_listed_only && !guru.is_placeholder,
                ).length,
                placeholder_count: normalizedGurus.filter(
                  (guru) => guru.is_placeholder,
                ).length,
                approved_location_missing_preview_count: normalizedGurus.filter(
                  (guru) =>
                    guru.search_source ===
                    "approved_location_missing_preview",
                ).length,
                mapped_count: normalizedGurus.filter(
                  (guru) => guru.map_latitude && guru.map_longitude,
                ).length,
                source_results: sourceResults,
              },
            }
          : {}),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Public Guru search route failed:", error);

    return NextResponse.json(
      {
        gurus: [],
        count: 0,
        error: "Could not load Guru search results.",
      },
      { status: 500 },
    );
  }
}

/** Shared public search source, including administrative overrides and removal checks. */
async function loadVisiblePublicSearchRows(fullDirectory=false) {
    const overrides = await loadPublicSearchOverrides(fullDirectory);
    const overrideMap = buildOverrideMap(overrides);
    const sourceResults: SourceLoadResult[] = [];
    let guruRows: GuruRow[] = [];

    for (const tableName of SEARCH_SOURCE_TABLES) {
      const { rows, result } = await loadGuruRowsFromTable(tableName, overrideMap, fullDirectory);
      sourceResults.push(result);
      guruRows = [...guruRows, ...rows];
    }

    const standaloneOverrideRows = overrides
      .filter((override) => override.reason !== FIRST_NAME_PRIVACY_REASON)
      .map(overrideToStandaloneGuru)
      .map((guru) => applyOverrideToGuru(guru, overrideMap))
      .filter(shouldDisplaySearchGuru)
      .filter((guru) => !isRemovedGuruAccount(guru));

    guruRows = [...guruRows, ...standaloneOverrideRows];

    const visibleGurus = dedupeGuruRows(guruRows)
      .filter((guru) => !isRemovedGuruAccount(guru));

  return { visibleGurus, overrides, standaloneOverrideRows, sourceResults };
}

/** Only publish a narrow projection of genuinely public, location-ready, non-demo profiles. */
export const loadSeoGuruDirectory = cache(async (): Promise<DirectoryGuru[]> => {
  const { visibleGurus, sourceResults } = await loadVisiblePublicSearchRows(true);
  // A database outage must not turn into persistent empty/noindex pages.
  if (!sourceResults.some(source => !source.error) || sourceResults.some(source=>["gurus","profiles"].includes(source.tableName)&&source.error)) throw new Error("Public Guru sources unavailable or incomplete");
  const bySlug = new Map<string, DirectoryGuru>();
  const duplicateSlugs = new Set<string>();
  for (const guru of visibleGurus) {
    if (!isPublicSearchGuru(guru) || isSearchSuppressedGuru(guru) ||
        isBlockedGuruAccount(guru) || isPlaceholderSearchGuru(guru) ||
        isDemoSearchGuru(guru) || isApprovedLocationMissingSetupPreview(guru)) continue;
    const identity = publicDirectoryIdentity(guru);
    if (!identity || duplicateSlugs.has(identity.slug)) continue;
    if (bySlug.has(identity.slug)) {
      bySlug.delete(identity.slug);
      duplicateSlugs.add(identity.slug);
      continue;
    }
    // Do not use the public-search API's default service labels for SEO.
    const services = Array.isArray(guru.services) ? guru.services.filter((v): v is string => typeof v === "string" && Boolean(v.trim())) : [];
    bySlug.set(identity.slug, { ...identity, services, bookable: isBookableSearchGuru(guru) });
  }
  return [...bySlug.values()].sort((a,b) => a.name.localeCompare(b.name));
});
