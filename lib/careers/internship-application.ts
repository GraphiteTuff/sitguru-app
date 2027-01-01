export const INTERNSHIP_SEMESTERS = ["Spring 2027", "Summer 2027", "Fall 2027"] as const;
export const INTERNSHIP_FOCUS_AREAS = ["Campus Growth", "Social Media & Digital Marketing", "Community Growth", "Business Development"] as const;
export const INTERNSHIP_ACADEMIC_PATHS = ["Academic internship", "Senior capstone", "Practicum", "Applied learning course", "Discuss with academic advisor"] as const;
export const LOCAL_PROMOTION_OPTIONS = ["Interested in optional supervised local activities", "Remote activities only", "Not sure yet"] as const;

export function prepareInternshipApplication(data: FormData) {
  const value = (key: string) => String(data.get(key) ?? "").trim();
  const semester = INTERNSHIP_SEMESTERS.find((item) => item === value("semester"));
  const pathway = INTERNSHIP_ACADEMIC_PATHS.find((item) => item === value("pathway"));
  const name = value("name");
  const college = value("college");
  const major = value("major");
  const email = value("email");
  if (!semester || !pathway || !name || !college || !major || !email) return null;
  const future = semester !== "Spring 2027";
  const interests = INTERNSHIP_FOCUS_AREAS.filter((item) => data.getAll("focus").includes(item) && (future || item === "Social Media & Digital Marketing" || item === "Community Growth"));
  const local = LOCAL_PROMOTION_OPTIONS.find((item) => item === value("local"));
  const subject = `SitGuru internship application: ${semester}`;
  const body = [
    "Hello SitGuru team,",
    "",
    `Preferred semester: ${semester}`,
    `Name: ${name}`,
    `Email: ${email}`,
    `College or university: ${college}`,
    `Major: ${major}`,
    `Academic pathway: ${pathway}`,
    `Areas of interest: ${interests.join(", ") || "Open to discussion"}`,
    ...(future ? [`Local promotion preference: ${local || "Not specified"}`] : []),
    `Course, credit or project requirements: ${value("requirements") || "To be discussed"}`,
    `Learning goals: ${value("goals") || "To be discussed"}`,
    "",
    future ? "I understand that cohort availability and placement terms must be confirmed, and academic credit requires school approval." : "I understand Spring 2027 is unpaid, for academic credit only, fully remote and subject to school approval.",
    "",
    "Thank you!",
  ].join("\n");
  return { subject, body, href: `mailto:intern@sitguru.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
}
