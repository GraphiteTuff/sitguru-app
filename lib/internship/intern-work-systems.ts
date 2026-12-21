/**
 * Where Marketing & Community Growth internship work happens.
 * Official academic/internship records stay in SitGuru Intern Portal.
 */

export const INTERN_WORK_SYSTEMS = [
  {
    id: "intern-portal",
    label: "SitGuru Intern Portal",
    role: "Where internship work is done. Official records stay here.",
    uses: [
      "Assignments and drafts",
      "Hours",
      "Weekly check-ins",
      "Academic milestones",
      "Evidence",
      "Manager reviews",
      "University requirements",
      "Final internship project progress",
    ],
    href: "/intern",
    external: false,
  },
  {
    id: "teams",
    label: "Microsoft Teams",
    role: "Questions, team communication, updates, collaboration, meetings",
    uses: [
      "Questions",
      "Team communication",
      "Updates",
      "Collaboration",
      "Meetings",
    ],
    href: null,
    external: true,
  },
  {
    id: "planner",
    label: "Planner",
    role: "Optional manager tracking. Interns complete assigned work in SitGuru.",
    uses: [
      "Manager task mirror",
      "Owners",
      "Deadlines",
      "Status",
    ],
    href: null,
    external: true,
  },
  {
    id: "sharepoint",
    label: "SharePoint",
    role: "Microsoft 365 storage for assignment files saved from SitGuru",
    uses: [
      "Saved assignment work",
      "Research files",
      "Presentations",
      "Supporting documents",
      "Approved project materials",
    ],
    href: null,
    external: true,
  },
  {
    id: "onenote",
    label: "OneNote",
    role: "Shared brainstorming and collaborative working knowledge",
    uses: [
      "Shared brainstorming",
      "Meeting notes",
      "Lessons learned",
      "Collaborative working knowledge",
    ],
    href: null,
    external: true,
  },
] as const;

export const INTERN_WORKFLOW_STEPS = [
  "Understand the assignment",
  "Complete the work in SitGuru",
  "Save supporting evidence to Microsoft 365",
  "Ask questions early when blocked",
  "Submit for manager review",
  "Make revisions if requested",
  "Document results and learning",
  "Connect the work to the final internship project",
] as const;

export const INTERN_COLLABORATION_EXPECTATIONS = [
  "Respect each intern’s university schedule and approved availability",
  "Do not expect another intern to be online constantly",
  "Communicate clearly",
  "Share useful research and learning",
  "Give credit for another person’s work or ideas",
  "Ask before changing someone else’s work",
  "Use the appropriate Teams channel when discussion should remain visible to the team",
  "Escalate blockers early",
] as const;

export const INTERN_MANAGER_SUPPORT = [
  "Day-to-day guidance",
  "Work review",
  "Coaching",
  "Feedback",
  "Priority clarification",
  "Help removing blockers",
] as const;

export const INTERN_WORK_SYSTEMS_IMPORTANT =
  "Do not place official internship hours, confidential evaluations, university records, or private performance feedback in OneNote. Those stay in the SitGuru Intern Portal.";
