import {
  employerDecision,
  universityCountsAsVerified,
} from "./approval-workflow";
import type { InternshipIntern } from "./types";

export function studyOpen(
  i: Pick<
    InternshipIntern,
    | "status"
    | "portalEnabled"
    | "isTest"
    | "approvalStatus"
    | "academicStartDate"
    | "academicEndDate"
    | "universityVerificationStatus"
  >,
  today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/New_York",
  }),
) {
  return (
    !i.isTest &&
    i.portalEnabled &&
    i.status === "active" &&
    employerDecision(i.approvalStatus) === "approved" &&
    universityCountsAsVerified(i.universityVerificationStatus) &&
    !!i.academicStartDate &&
    i.academicStartDate <= today &&
    (!i.academicEndDate || today <= i.academicEndDate)
  );
}
