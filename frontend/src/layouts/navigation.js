import {
  LayoutDashboard,
  Users,
  BookOpen,
  CalendarRange,
  CalendarCheck,
  Layers,
  Library,
  BookOpenCheck,
  ClipboardList,
  PenLine,
  Award,
  UserCog,
  UsersRound,
  GraduationCap,
  Contact,
  Megaphone,
  Tags,
  ReceiptText,
  Wallet,
  ArrowUpRight,
  Building2,
  NotebookPen,
  FileBarChart,
  HandCoins,
  ScrollText,
  BadgePercent,
  UserRound,
  ChartColumn,
  FileSpreadsheet,
  Table2,
  CalendarDays,
  CalendarPlus,
  PartyPopper,
  CalendarClock,
  CalendarFold,
  Settings2,
  Bot,
  Sheet,
  IdCard,
} from "lucide-react";

/*
 * Sidebar navigation per role, in sections. A user holding several roles gets
 * every section; a link that appears twice is kept once. Paths must exist in
 * App.jsx with matching ProtectedRoute roles.
 */

// The school calendar. Everyone reads it; the management pages are per role.
const CALENDAR_VIEW = [
  { title: "Calendar", icon: CalendarDays, path: "/calendar" },
  { title: "Exam schedule", icon: CalendarClock, path: "/calendar/exams" },
  { title: "Academic calendar", icon: CalendarFold, path: "/calendar/academic" },
];
const CALENDAR_ADMIN = {
  label: "Calendar",
  items: [
    CALENDAR_VIEW[0],
    { title: "Events", icon: CalendarPlus, path: "/calendar/events" },
    { title: "Holidays", icon: PartyPopper, path: "/calendar/holidays" },
    CALENDAR_VIEW[1],
    CALENDAR_VIEW[2],
    { title: "Calendar settings", icon: Settings2, path: "/calendar/settings" },
  ],
};
const CALENDAR_TEACHER = {
  label: "Calendar",
  items: [CALENDAR_VIEW[0], { title: "My class events", icon: CalendarPlus, path: "/calendar/events" }, CALENDAR_VIEW[1], CALENDAR_VIEW[2]],
};
const CALENDAR_READER = { label: "Calendar", items: CALENDAR_VIEW };

const ADMIN = [
  { label: "Overview", items: [{ title: "Dashboard", icon: LayoutDashboard, path: "/admin/dashboard" }] },
  {
    label: "Academics",
    items: [
      { title: "Academic years", icon: CalendarRange, path: "/admin/academic-years" },
      { title: "Classes", icon: BookOpen, path: "/admin/classes" },
      { title: "Sections", icon: Layers, path: "/admin/sections" },
      { title: "Subjects", icon: Library, path: "/admin/subjects" },
      { title: "Class subjects", icon: BookOpenCheck, path: "/admin/class-subjects" },
      { title: "Teacher assignment", icon: UserCog, path: "/admin/teacher-assignment" },
    ],
  },
  {
    label: "People",
    items: [
      { title: "Students", icon: GraduationCap, path: "/admin/students" },
      { title: "Teachers & staff", icon: UsersRound, path: "/admin/teachers" },
      { title: "Parents", icon: Contact, path: "/admin/parents" },
      { title: "Promotions", icon: ArrowUpRight, path: "/admin/promotions" },
      { title: "ID cards", icon: IdCard, path: "/admin/id-cards" },
    ],
  },
  {
    label: "Exams & results",
    items: [
      { title: "Exams", icon: ClipboardList, path: "/admin/exams" },
      { title: "Exam admin (pilot)", icon: Table2, path: "/admin/exam-admin" },
      { title: "Marks entry", icon: PenLine, path: "/teacher/marks" },
      { title: "Marks ledger", icon: Sheet, path: "/exams/ledger" },
      { title: "Report cards", icon: Award, path: "/admin/report-cards" },
    ],
  },
  {
    label: "Finance",
    items: [
      { title: "Finance overview", icon: ChartColumn, path: "/finance/dashboard" },
      { title: "Collect fees", icon: HandCoins, path: "/finance/collect" },
      { title: "Student accounts", icon: Wallet, path: "/finance/accounts" },
      { title: "Transactions", icon: ScrollText, path: "/finance/transactions" },
      { title: "Discounts", icon: BadgePercent, path: "/finance/discounts" },
      { title: "Reports", icon: FileSpreadsheet, path: "/finance/reports" },
      { title: "Fee structures", icon: ReceiptText, path: "/admin/fee-structures" },
      { title: "Fee types", icon: Tags, path: "/admin/fee-types" },
    ],
  },
  { label: "Communication", items: [{ title: "Notices", icon: Megaphone, path: "/admin/notices" }] },
  {
    label: "Settings",
    items: [
      { title: "School settings", icon: Building2, path: "/admin/school-settings" },
      { title: "AI assistant", icon: Bot, path: "/admin/assistant" },
    ],
  },
];

const TEACHER = [
  {
    label: "Teaching",
    items: [
      { title: "Dashboard", icon: LayoutDashboard, path: "/teacher/dashboard" },
      { title: "My students", icon: GraduationCap, path: "/teacher/students" },
      { title: "Attendance", icon: CalendarCheck, path: "/teacher/attendance" },
      { title: "Assignments", icon: NotebookPen, path: "/teacher/assignments" },
      { title: "Marks entry", icon: PenLine, path: "/teacher/marks" },
      { title: "Notices", icon: Megaphone, path: "/teacher/notices" },
    ],
  },
];

const EXAM_OFFICER = [
  {
    label: "Exams",
    items: [
      { title: "Marks entry", icon: PenLine, path: "/teacher/marks" },
      { title: "Marks ledger", icon: Sheet, path: "/exams/ledger" },
      { title: "Students", icon: GraduationCap, path: "/staff/students" },
      { title: "Notices", icon: Megaphone, path: "/teacher/notices" },
    ],
  },
];

const ACCOUNTANT = [
  {
    label: "Finance",
    items: [
      { title: "Dashboard", icon: LayoutDashboard, path: "/finance/dashboard" },
      { title: "Collect fees", icon: HandCoins, path: "/finance/collect" },
      { title: "Student accounts", icon: Wallet, path: "/finance/accounts" },
      { title: "Transactions", icon: ScrollText, path: "/finance/transactions" },
      { title: "Discounts", icon: BadgePercent, path: "/finance/discounts" },
      { title: "Reports", icon: FileSpreadsheet, path: "/finance/reports" },
      { title: "Fee structures", icon: ReceiptText, path: "/accountant/fee-structures" },
      { title: "Fee types", icon: Tags, path: "/accountant/fee-types" },
      { title: "Students", icon: GraduationCap, path: "/staff/students" },
      { title: "Notices", icon: Megaphone, path: "/accountant/notices" },
    ],
  },
];

const STUDENT = [
  {
    label: "My school",
    items: [
      { title: "Dashboard", icon: LayoutDashboard, path: "/student/dashboard" },
      { title: "Attendance", icon: CalendarCheck, path: "/student/attendance" },
      { title: "Assignments", icon: NotebookPen, path: "/student/assignments" },
      { title: "Results", icon: FileBarChart, path: "/student/results" },
      { title: "Report card", icon: Award, path: "/student/report-card" },
      { title: "Fees", icon: Wallet, path: "/student/fees" },
      { title: "Notices", icon: Megaphone, path: "/student/notices" },
      { title: "My profile", icon: UserRound, path: "/student/profile" },
    ],
  },
];

const PARENT = [
  {
    label: "My children",
    items: [
      { title: "Dashboard", icon: LayoutDashboard, path: "/parent/dashboard" },
      { title: "Attendance", icon: CalendarCheck, path: "/parent/attendance" },
      { title: "Assignments", icon: NotebookPen, path: "/parent/assignments" },
      { title: "Results", icon: FileBarChart, path: "/parent/results" },
      { title: "Report card", icon: Award, path: "/parent/report-card" },
      { title: "Fees", icon: Wallet, path: "/parent/fees" },
      { title: "Notices", icon: Megaphone, path: "/parent/notices" },
      { title: "Child's profile", icon: UserRound, path: "/parent/profile" },
    ],
  },
];

/** Sections for this user. `hasRole("ADMIN")` is also true for SUPER_ADMIN. */
export const getNavSections = (hasRole) => {
  const sections = [];
  if (hasRole("ADMIN")) sections.push(...ADMIN, CALENDAR_ADMIN);
  if (hasRole("TEACHER")) sections.push(...TEACHER, CALENDAR_TEACHER);
  if (hasRole("EXAM_OFFICER") && !hasRole("TEACHER") && !hasRole("ADMIN")) sections.push(...EXAM_OFFICER);
  if (hasRole("ACCOUNTANT") && !hasRole("ADMIN")) sections.push(...ACCOUNTANT);
  if (hasRole("STUDENT")) sections.push(...STUDENT);
  if (hasRole("PARENT")) sections.push(...PARENT);
  // Everyone else reads the calendar (links already added above are kept once).
  sections.push(CALENDAR_READER);

  const seen = new Set();
  return sections
    .map((s) => ({
      ...s,
      items: s.items.filter((item) => {
        if (seen.has(item.path)) return false;
        seen.add(item.path);
        return true;
      }),
    }))
    .filter((s) => s.items.length > 0);
};

const ALL = [ADMIN, TEACHER, EXAM_OFFICER, ACCOUNTANT, STUDENT, PARENT, [CALENDAR_ADMIN]].flat();

/** Page title for a path, for breadcrumbs and the document title. */
export const titleForPath = (pathname) => {
  for (const section of ALL) {
    const hit = section.items.find((i) => i.path === pathname);
    if (hit) return { title: hit.title, section: section.label };
  }
  // A page under a menu item (/finance/accounts/12) takes that item's title.
  for (const section of ALL) {
    const parent = section.items.find((i) => pathname.startsWith(`${i.path}/`));
    if (parent) return { title: parent.title, section: section.label };
  }
  // Otherwise the last word of the path, skipping ids (/finance/receipts/42 -> "Receipts").
  const words = pathname.split("/").filter((w) => w && !/^\d+$/.test(w));
  const last = words.pop() || "dashboard";
  return {
    title: last.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    section: null,
  };
};

// "EXAM_OFFICER" -> "Exam officer"
export const formatRoleName = (role) =>
  String(role || "")
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
