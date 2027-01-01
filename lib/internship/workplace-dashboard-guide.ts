import type { TeamToolkitRole } from "../manager/shared-team-toolkit";

export const WORKPLACE_GUIDE_VERSION = "Spring 2027";

type GuideItem = {
  title: string;
  purpose: string;
  intern: string;
  manager: string;
  admin: string;
};

export const WORKPLACE_GUIDE_SECTIONS: readonly { title: string; items: readonly GuideItem[] }[] = [
  {
    "title": "Dashboard & assignments",
    "items": [
      {
        "title": "My Dashboard",
        "purpose": "daily starting point",
        "intern": "Open dashboard at the start of each work session. Review upcoming due dates, assigned priorities, messages and progress. Open the task that needs attention; flag anything missing.",
        "manager": "Review the cohort’s dashboard or assigned intern view. Identify overdue work, blocked tasks and unread check-ins; choose one next action per intern.",
        "admin": "Review aggregate readiness and workload; inspect individual records only when necessary for oversight. Correct access or configuration issues, not the intern’s learning evidence."
      },
      {
        "title": "My Assignments",
        "purpose": "assignment list and task details",
        "intern": "Open My Assignments; select the task. Read deliverable, rubric, due date and instructions. Ask your manager about unclear requirements. Begin only approved work and submit through the assigned task.",
        "manager": "Create or assign work with a clear brief, deadline, learning objective and success criteria. Monitor status; request revisions or approve completed work according to the workflow.",
        "admin": "Set assignment and assessment standards; monitor consistency across the cohort. Resolve permissions and assignment exceptions; avoid duplicating the manager’s assignments."
      },
      {
        "title": "My Work",
        "purpose": "drafts, submissions and feedback",
        "intern": "Keep drafts in the approved Microsoft workspace; link or upload the required artifact to the assignment/work area. Include a short summary and evidence. Reopen feedback, revise and resubmit if needed.",
        "manager": "Open submitted work; check requirements and evidence. Leave specific feedback and a next step. Review the revision; record approval only when criteria are met.",
        "admin": "Audit submission history, completion and record retention. Ensure approved work can be referenced in school reporting and the company playbook without exposing private records."
      },
      {
        "title": "My Grades",
        "purpose": "learning feedback",
        "intern": "Review your assessment and rubric when released. Compare feedback with the original task; use it to improve the next deliverable. Ask your manager for clarification if a score seems unclear.",
        "manager": "Evaluate against the agreed rubric; provide actionable comments. Release evaluations under the approved workflow; discuss learning progress, not just numbers.",
        "admin": "Maintain consistent evaluation standards and authorized access. Resolve disputes or school reporting needs; grades here are internship evaluations, not automatically official university grades."
      }
    ]
  },
  {
    "title": "Schedule, hours & milestones",
    "items": [
      {
        "title": "Calendar",
        "purpose": "deadlines and meetings",
        "intern": "Review the calendar before each week. Identify upcoming check-ins, due dates and events. Confirm availability and notify your manager early if a school conflict affects a deadline.",
        "manager": "Schedule or coordinate team check-ins, campaign deadlines and assignment reviews. Confirm availability; adjust due dates and communicate changes clearly.",
        "admin": "Review cohort start/end dates, school commitments and key milestones. Resolve schedule conflicts that require policy or resource decisions."
      },
      {
        "title": "My Hours",
        "purpose": "time and activity log",
        "intern": "Record actual time by date, assignment or activity with a useful description. Review total against 8–10 hours/week; submit according to the approved cadence, including credit-only hours.",
        "manager": "Check logged hours against work and academic expectations; follow up on missing or incorrect entries. Review and approve where authorized; escalate discrepancies.",
        "admin": "Oversee timekeeping and record integrity. Approve payable hours only for eligible paid engagements; credit-only records remain academic time, not payroll."
      },
      {
        "title": "My Check-Ins",
        "purpose": "weekly reflection",
        "intern": "Submit a brief update: hours, work completed, results, learning, blockers and next steps. Bring questions to the Friday discussion; record agreed actions.",
        "manager": "Read each check-in, provide coaching, resolve blockers and assign next steps. Escalate school or access issues promptly; follow up before the next meeting.",
        "admin": "Review recurring risks and cohort trends; address staffing, policy and platform problems. Use summaries for founder oversight without requiring redundant reports."
      },
      {
        "title": "My Milestones",
        "purpose": "learning progress",
        "intern": "Review milestones, badges and academic deliverables. Link completed evidence to the relevant milestone; ask your manager what remains. Celebrate earned achievements rather than marking work complete early.",
        "manager": "Confirm milestones reflect actual approved work. Tie assignment completion and feedback to learning objectives; help interns plan the next milestone.",
        "admin": "Set program milestones and badge criteria, ensure consistent application, and review final-project readiness across the cohort."
      }
    ]
  },
  {
    "title": "Growth Studio",
    "items": [
      {
        "title": "Campus Growth",
        "purpose": "campus-focused development",
        "intern": "Choose the assigned campus/area; research relevant student organizations, campus audiences, events and local pet businesses. Record opportunity, contact source and recommended next step. Link findings to your assignment.",
        "manager": "Assign territories and research objectives; review campus fit and lead quality. Approve outreach strategy and coordinate ownership to avoid contacting the same prospect twice.",
        "admin": "Set campus expansion priorities and access. Review aggregate growth and school relationships; approve institutional partnerships and policy-sensitive outreach."
      },
      {
        "title": "Community Studio",
        "purpose": "local outreach planning",
        "intern": "Find relevant community groups, pet-friendly events, providers and opportunities in your assigned market. Draft an audience-specific outreach plan; obtain approval before external contact.",
        "manager": "Review market research and proposed campaigns; prioritize bookable Gurus and relevant opportunities. Assign follow-up owners and approve compliant messaging.",
        "admin": "Set outreach rules, target markets and brand standards. Review campaign performance and address escalations or high-impact community partnerships."
      },
      {
        "title": "Pack Relationship Center",
        "purpose": "relationship and CRM record",
        "intern": "Search for an existing record before adding a lead. Record authorized business/public contact details, source, fit, status and notes; log actual interactions. Keep prospective contacts separate from registered members.",
        "manager": "Review lead quality, deduplicate, assign owners, confirm outreach history and coach personalized follow-ups. Keep the relationship record accurate as the conversation evolves.",
        "admin": "Oversee CRM permissions, privacy, retention and data quality. Review ownership and relationship outcomes; resolve duplicates or restricted-data issues."
      },
      {
        "title": "Pack Follow-Ups",
        "purpose": "next action and follow-through",
        "intern": "Create or record the next approved action for an assigned lead, with due date and context. Check pending follow-ups daily; after action, log the actual outcome and next step.",
        "manager": "Review overdue or high-priority follow-ups; assign owners and approve timing. Close resolved work or provide next action; escalate sensitive leads to Admin.",
        "admin": "Review overdue trends, stuck partnerships and policy exceptions. Ensure calendar/CRM reporting is consistent and escalation ownership is clear."
      }
    ]
  },
  {
    "title": "Social Studio",
    "items": [
      {
        "title": "Social Studio",
        "purpose": "authorized social workspace",
        "intern": "Open Social Studio to plan assigned posts and check content status. Use Create Content for drafts, share approved assets, and record publication links only after authorization.",
        "manager": "Coordinate the team content calendar and review drafts, approvals, channel access and published links. Assign follow-up work and monitor outcomes.",
        "admin": "Manage integration access and publishing policy. Review company-wide channel health, permissions, attribution and exceptions."
      },
      {
        "title": "Create Content",
        "purpose": "campaign drafts and assets",
        "intern": "Choose the assigned campaign and audience. Draft original copy, visual or video with a clear call to action; use the approved brand kit and authorized media. Submit for approval with link and proposed platform. Do not publish without authorization.",
        "manager": "Provide brief and audience; review brand voice, claims, accessibility, permissions and destination link. Approve or request edits; coordinate posting by authorized accounts and retain published URLs.",
        "admin": "Set brand standards and channel permissions. Oversee integrations, access, campaign attribution and publishing policy. Approve sensitive campaigns and budget changes."
      },
      {
        "title": "Reads & Media",
        "purpose": "creator and partner content",
        "intern": "Review approved articles, podcasts or creators relevant to the assignment. Research and draft a spotlight, caption or recommendation with accurate attribution. Do not upload third-party material without permission.",
        "manager": "Select relevant media/creator opportunities; review accuracy and permissions. Coordinate partner approvals, posting dates and campaign links.",
        "admin": "Oversee partner/creator agreements and access; approve publication rights, affiliate settings and sensitive promotional claims. Review results without exposing confidential terms."
      },
      {
        "title": "My Referral QR",
        "purpose": "personalized tracking link",
        "intern": "Open your assigned referral QR/link; verify it points to the intended SitGuru destination. Use only in an approved campaign or event. Record where and when it was used; track attributed activity separately from confirmed registrations.",
        "manager": "Verify the correct destination and tracked link for each intern or campaign. Approve use, coordinate event or post placement and review attributed results.",
        "admin": "Manage referral settings, link security and tracking integrity; audit attribution. Authorize any compensation policies separately and prevent unauthorized payouts."
      }
    ]
  },
  {
    "title": "Live Results",
    "items": [
      {
        "title": "Live Results",
        "purpose": "current campaign outcomes",
        "intern": "Review available results for your assigned work and period. Check the latest refresh, distinguish missing data from zero results, and link observations to your check-in.",
        "manager": "Review cohort results and source coverage; investigate discrepancies, coach on next steps and coordinate campaign adjustments.",
        "admin": "Review aggregate company results, sync health, attribution and definitions; authorize reporting or integration changes."
      },
      {
        "title": "My Metrics & Insights",
        "purpose": "personal activity and impact",
        "intern": "Choose the appropriate period and review your assigned work, outreach, content, referrals and recorded outcomes where available. Compare with goals; note missing data and identify one next action.",
        "manager": "Review each intern’s results against assignment objectives and workload. Compare consistent time periods; coach on quality, attribution and the next experiment rather than raw volume alone.",
        "admin": "Define metrics and reporting standards. Audit attribution, data coverage and consistency across portals; use results for planning rather than unsupported individual claims."
      },
      {
        "title": "Social Intelligence",
        "purpose": "channel performance",
        "intern": "Review platform status and available post metrics. Compare views, engagement and attributed visits using matching date ranges. Record where results are unavailable or stale; recommend an improvement.",
        "manager": "Review team content and channel coverage. Identify effective posts, gaps and opportunities; adjust the calendar. Distinguish provider analytics from manual or site-tagged events.",
        "admin": "Monitor provider integrations and permissions, sync health, spending limits and reporting accuracy. Resolve data gaps; validate before sharing company-level conclusions."
      },
      {
        "title": "Business Growth Report",
        "purpose": "marketplace and campaign outcomes",
        "intern": "Review assigned market or campaign performance. Summarize relevant membership changes, outreach, customer messages or conversion events when available. Connect the results to your academic project.",
        "manager": "Review trends across assigned markets and interns. Separate registrations from activated profiles, leads and bookings; use results to prioritize campaigns and coaching.",
        "admin": "Review company-wide growth, attribution, member roles, strategic goals and exceptions. Verify reliable baselines and decide resource allocation or reporting changes."
      }
    ]
  },
  {
    "title": "Learning Center",
    "items": [
      {
        "title": "Learning Center",
        "purpose": "learning hub",
        "intern": "Open the learning hub at onboarding and weekly. Locate required learning, school-aligned tasks and outstanding items. Start the next assigned module and confirm completion evidence.",
        "manager": "Assign relevant learning pathways; review progress and answer questions. Connect training to actual intern tasks and learning objectives.",
        "admin": "Set program curriculum and authorized access. Review completion and ensure materials support school requirements and company standards."
      },
      {
        "title": "Training",
        "purpose": "skill development",
        "intern": "Complete assigned lessons and required checks before performing related work. Record completion where supported; apply the lesson in your next assignment.",
        "manager": "Set learning deadlines and practical exercises. Review completion and understanding; give feedback before independent work.",
        "admin": "Maintain approved training, compliance and version control. Monitor cohort completion and replace outdated modules."
      },
      {
        "title": "Resources",
        "purpose": "reference library",
        "intern": "Find current brand guidance, approved templates, SOPs, academic references and approved links. Confirm version and use the correct template in submissions.",
        "manager": "Curate relevant resources and direct interns to the right template; flag outdated or confusing guidance.",
        "admin": "Own approved materials, access, confidentiality and retention. Publish or authorize updates and retire outdated guidance."
      },
      {
        "title": "Intern Toolkit",
        "purpose": "practical working tools",
        "intern": "Use assigned templates, link/asset guidance or permitted tools to complete work. Store the resulting artifact in the approved Microsoft workspace and connect it to the assignment.",
        "manager": "Demonstrate tools, provide approved templates, help troubleshoot and request needed access; review outputs for quality and security.",
        "admin": "Manage tool subscriptions, permissions and organization-wide standards. Approve new tools, templates and data-handling rules."
      },
      {
        "title": "Announcements",
        "purpose": "official team updates",
        "intern": "Read announcements at the start of the week and before deadlines. Follow updated instructions; acknowledge if requested and ask your manager about unclear changes.",
        "manager": "Communicate approved deadlines, training reminders and team updates. Confirm important messages were understood; route major announcements for approval.",
        "admin": "Publish or approve major policy, program and company announcements. Set audience and visibility rules; maintain reliable official communications."
      }
    ]
  },
  {
    "title": "Success Center & portfolio",
    "items": [
      {
        "title": "Success Center",
        "purpose": "guidance and support",
        "intern": "Open Success Center for instructions, FAQs and troubleshooting. Search for the relevant topic; message your manager if you cannot resolve an access or learning issue.",
        "manager": "Direct interns to the relevant guidance, answer task questions and escalate access or technical blockers. Flag gaps in training content.",
        "admin": "Maintain approved guidance and access controls. Review repeated support issues and authorize improvements without exposing confidential records."
      },
      {
        "title": "Messages",
        "purpose": "team communication",
        "intern": "Message your manager for task questions, feedback and blockers; use authorized channels for member or partner communications. Include assignment context and next action. Never send credentials or restricted member data.",
        "manager": "Respond to task issues, provide coaching and assign next steps. Move important decisions into the assignment or CRM record rather than leaving them only in chat.",
        "admin": "Handle escalations and account/access issues; oversee communication policies and authorized access. Avoid using individual messages for unrelated oversight."
      },
      {
        "title": "Portfolio overview",
        "purpose": "evidence of learning",
        "intern": "Review the portfolio regularly. Curate approved work and learning reflections, with objective, contribution, evidence and result. Distinguish individual from team work.",
        "manager": "Review portfolio completeness and evidence quality. Coach students on explaining their contribution, skills and outcomes; identify missing artifacts.",
        "admin": "Set portfolio and retention standards, approve external sharing policy and review aggregate completion for academic reporting."
      },
      {
        "title": "My Files",
        "purpose": "approved working documents",
        "intern": "Store work in the assigned Teams/SharePoint location using clear filenames and versions; link or upload approved work through My Files as available. Keep confidential data out of publicly shared portfolios.",
        "manager": "Check the file is accessible, correctly named, current and linked to the appropriate assignment. Review and approve work before reuse.",
        "admin": "Set storage, ownership, permissions, retention and backup policies. Ensure the organization retains authorized work across semesters and protects student/member data."
      },
      {
        "title": "Final Project",
        "purpose": "academic capstone and playbook",
        "intern": "Follow school requirements and your manager’s approved project scope. Build from documented assignments, research, results and learning reflections. Submit a draft and revise after feedback, then submit final work by the agreed deadline.",
        "manager": "Confirm individual project objectives, milestone schedule and rubric. Provide feedback on drafts; verify evidence and individual contribution, and identify approved insights for the shared playbook.",
        "admin": "Approve program-level standards and final reporting. Preserve approved, non-confidential findings in the company playbook; coordinate school documentation as authorized."
      }
    ]
  }
];

export function workplaceGuideForRole(role: TeamToolkitRole) {
  const roles: readonly TeamToolkitRole[] = role === "intern"
    ? ["intern"]
    : role === "manager" ? ["manager", "intern", "admin"] : ["admin", "manager", "intern"];
  return WORKPLACE_GUIDE_SECTIONS.map((section) => ({
    title: section.title,
    items: section.items.map((item) => ({
      title: item.title,
      purpose: item.purpose,
      instructions: roles.map((viewRole) => ({
        role: viewRole,
        text: item[viewRole],
      })),
    })),
  }));
}
