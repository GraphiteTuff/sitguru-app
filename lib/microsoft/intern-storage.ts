import { sharePointFolderName } from "@/lib/admin/growth/work-routing";

/** Canonical Microsoft 365 library for intern assignment files. */
export const INTERN_PROJECTS_DOCUMENTS_URL =
  "https://sitgurullc.sharepoint.com/sites/SitGuruMarketingCommunityGrowth/Shared%20Documents/Intern%20Projects";

const KNOWN_INTERN_FOLDERS: Record<string, { name: string; id: string }> = {
  "lola uhl": { name: "03 Lola Uhl", id: "01Y2LU7M4ZVXAUBFGEWZEILESOJRQO5D4M" },
  "ryan manibo": { name: "02 Ryan Manibo", id: "01Y2LU7M6EFF2VUSP73VAKSXR6ACEVBCC7" },
};

const LOLA_TREND_TITLE = "pet trend research & sitguru content ideas";
const LOLA_TREND_FOLDER_ID = "01Y2LU7M3JBENJE6TWXBEK4EUP2RP6QX4G";

function normalize(value: string) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function encodedPart(part: string) {
  return encodeURIComponent(part);
}

export function expectedInternFolder(internName: string) {
  const known = KNOWN_INTERN_FOLDERS[normalize(internName)];
  const internFolder = known?.name || sharePointFolderName(internName);
  return {
    internFolder,
    internId: known?.id || "",
    url: `${INTERN_PROJECTS_DOCUMENTS_URL}/${encodedPart(internFolder)}`,
  };
}

export function expectedInternAssignmentFolder(internName: string, title: string) {
  const intern = expectedInternFolder(internName);
  const assignmentFolder = sharePointFolderName(title);
  const url = `${intern.url}/${encodedPart(assignmentFolder)}`;
  const knownFolderId =
    normalize(internName) === "lola uhl" && normalize(title) === LOLA_TREND_TITLE
      ? LOLA_TREND_FOLDER_ID
      : "";
  return {
    internFolder: intern.internFolder,
    internId: intern.internId,
    assignmentFolder,
    knownFolderId,
    url,
  };
}

export function isMicrosoft365StorageUrl(value: string | null | undefined) {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" && url.hostname === "sitgurullc.sharepoint.com";
  } catch {
    return false;
  }
}

export function internStoredWorkHref(input: {
  internName: string;
  title: string;
  workUrl?: string | null;
  folderUrl?: string | null;
}) {
  const workUrl = String(input.workUrl || "").trim();
  if (isMicrosoft365StorageUrl(workUrl)) return workUrl;
  const folderUrl = String(input.folderUrl || "").trim();
  if (isMicrosoft365StorageUrl(folderUrl)) return folderUrl;
  return expectedInternAssignmentFolder(input.internName, input.title).url;
}
