import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Toaster, LoadingBlock, buttonClasses } from "./components/ui";
import { TooltipProvider } from "./components/shadcn/tooltip";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";

// Lazy loading for better performance
const Login = React.lazy(() => import("./pages/Login"));

// Public product site (navbar + footer shell; pages load inside it)
const PublicLayout = React.lazy(() => import("./layouts/PublicLayout"));
const PublicHome = React.lazy(() => import("./pages/public/Home"));
const PublicFeatures = React.lazy(() => import("./pages/public/Features"));
const PublicPortals = React.lazy(() => import("./pages/public/Portals"));
const PublicTour = React.lazy(() => import("./pages/public/Tour"));
const PublicPricing = React.lazy(() => import("./pages/public/Pricing"));
const PublicContact = React.lazy(() => import("./pages/public/Contact"));

// Admin Pages
const AdminDashboard = React.lazy(() => import("./pages/admin/Dashboard"));
const AcademicYears = React.lazy(() => import("./pages/admin/AcademicYears"));
const Classes = React.lazy(() => import("./pages/admin/Classes"));
const Sections = React.lazy(() => import("./pages/admin/Sections"));
const Subjects = React.lazy(() => import("./pages/admin/Subjects"));
const ClassSubjects = React.lazy(() => import("./pages/admin/ClassSubjects"));
const Exams = React.lazy(() => import("./pages/admin/Exams"));
// React-admin pilot: its own chunk, so Material UI loads only on these routes.
const ExamAdmin = React.lazy(() => import("./examAdmin/ExamAdminModule"));
const TeacherAssignment = React.lazy(
  () => import("./pages/admin/TeacherAssignment"),
);
const AdminParents = React.lazy(() => import("./pages/admin/Parents"));
const AdminStudents = React.lazy(() => import("./pages/admin/Students"));
const AdminTeachers = React.lazy(() => import("./pages/admin/Teachers"));
const AdminReportCards = React.lazy(() => import("./pages/admin/ReportCards"));
const ExamRoutine = React.lazy(() => import("./pages/admin/ExamRoutine"));
const AdmitCards = React.lazy(() => import("./pages/admin/AdmitCards"));
const IdCards = React.lazy(() => import("./pages/admin/IdCards"));
const MarksLedger = React.lazy(() => import("./pages/exams/MarksLedger"));
const AdminNotices = React.lazy(() => import("./pages/admin/Notices"));
const SchoolSettings = React.lazy(() => import("./pages/admin/SchoolSettings"));
const AssistantSettings = React.lazy(() => import("./pages/admin/AssistantSettings"));
const AdminFeeTypes = React.lazy(() => import("./pages/admin/FeeTypes"));
const AdminFeeStructures = React.lazy(
  () => import("./pages/admin/FeeStructures"),
);
// Finance (shared by ADMIN and ACCOUNTANT; docs/plans/finance-and-portals.md)
const FinanceDashboard = React.lazy(() => import("./pages/finance/Dashboard"));
const FinanceReports = React.lazy(() => import("./pages/finance/Reports"));
const FinanceCollect = React.lazy(() => import("./pages/finance/Collect"));
const FinanceAccounts = React.lazy(() => import("./pages/finance/Accounts"));
const FinanceAccountDetail = React.lazy(() => import("./pages/finance/AccountDetail"));
const FinanceTransactions = React.lazy(() => import("./pages/finance/Transactions"));
const FinanceDiscounts = React.lazy(() => import("./pages/finance/Discounts"));
const FinanceReceipt = React.lazy(() => import("./pages/finance/Receipt"));
const FinanceBills = React.lazy(() => import("./pages/finance/Bills"));
const ChangePassword = React.lazy(() => import("./pages/account/ChangePassword"));
const LoginSlips = React.lazy(() => import("./pages/admin/LoginSlips"));
const FinanceDaybook = React.lazy(() => import("./pages/finance/Daybook"));

// School calendar (every role; management pages are role-checked below and by the API)
const CalendarOverview = React.lazy(() => import("./pages/calendar/Overview"));
const CalendarEvents = React.lazy(() => import("./pages/calendar/Events"));
const CalendarHolidays = React.lazy(() => import("./pages/calendar/Holidays"));
const CalendarExamSchedule = React.lazy(() => import("./pages/calendar/ExamSchedule"));
const CalendarAcademic = React.lazy(() => import("./pages/calendar/AcademicCalendar"));
const CalendarSettings = React.lazy(() => import("./pages/calendar/Settings"));
const CalendarPrint = React.lazy(() => import("./pages/calendar/Print"));
// Printable statement and bill: one module, a wrapper per role (pages/finance/FeePrintPages.jsx)
const feePrint = (name) => React.lazy(() => import("./pages/finance/FeePrintPages").then((m) => ({ default: m[name] })));
const StaffStatement = feePrint("StaffStatement");
const StaffBill = feePrint("StaffBill");
const StudentStatement = feePrint("StudentStatement");
const StudentBill = feePrint("StudentBill");
const ParentStatement = feePrint("ParentStatement");
const ParentBill = feePrint("ParentBill");
const AdminPromotions = React.lazy(() => import("./pages/admin/Promotions"));

// Teacher Pages
const TeacherDashboard = React.lazy(() => import("./pages/teacher/Dashboard"));
const TeacherAttendance = React.lazy(
  () => import("./pages/teacher/Attendance"),
);
const TeacherAssignments = React.lazy(
  () => import("./pages/teacher/Assignments"),
);
const MarksEntry = React.lazy(() => import("./pages/teacher/MarksEntry"));
const MyStudents = React.lazy(() => import("./pages/teacher/MyStudents"));

// Student Pages
const StudentDashboard = React.lazy(() => import("./pages/student/Dashboard"));
const StudentAssignments = React.lazy(
  () => import("./pages/student/Assignments"),
);
const StudentResults = React.lazy(() => import("./pages/student/Results"));
const StudentReportCard = React.lazy(
  () => import("./pages/student/ReportCard"),
);
const StudentFees = React.lazy(() => import("./pages/student/Fees"));
const StudentAttendance = React.lazy(() => import("./pages/student/Attendance"));
const StudentProfile = React.lazy(() => import("./pages/student/Profile"));

// Parent Pages
const ParentDashboard = React.lazy(() => import("./pages/parent/Dashboard"));
const ParentAttendance = React.lazy(() => import("./pages/parent/Attendance"));
const ParentResults = React.lazy(() => import("./pages/parent/Results"));
const ParentReportCard = React.lazy(() => import("./pages/parent/ReportCard"));
const ParentFees = React.lazy(() => import("./pages/parent/Fees"));
const ParentAssignments = React.lazy(() => import("./pages/parent/Assignments"));
const ParentChildProfile = React.lazy(() => import("./pages/parent/Profile"));

// Shared Pages
const NoticesView = React.lazy(() => import("./pages/shared/NoticesView"));

// Error pages (403 / 404) and the route-level loading screen
const ErrorScreen = ({ code, title, message, children }) => (
  <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-6">
    <div className="w-full max-w-md text-center">
      <p className="text-sm font-semibold text-brand-600">{code}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-3 text-sm text-slate-500">{message}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{children}</div>
    </div>
  </div>
);

const NotFound = () => (
  <ErrorScreen code="404" title="Page not found" message="The page you're looking for doesn't exist or has moved.">
    <Link to="/dashboard" className={buttonClasses()}>Back to dashboard</Link>
  </ErrorScreen>
);

// Reached when a signed-in user opens a page their role does not allow (403).
const Unauthorized = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <ErrorScreen code="403" title="Access denied" message="Your account doesn't have access to this page.">
      <Link to="/dashboard" className={buttonClasses()}>Back to dashboard</Link>
      {user && (
        <button type="button" className={buttonClasses({ variant: "secondary" })} onClick={handleLogout}>
          Log out
        </button>
      )}
    </ErrorScreen>
  );
};

const LoadingFallback = () => (
  <div className="flex min-h-[60dvh] items-center justify-center">
    <LoadingBlock text="" />
  </div>
);

function App() {
  return (
    <Router>
      <AuthProvider>
        <TooltipProvider delayDuration={150}>
        <Toaster />
        <React.Suspense fallback={<LoadingFallback />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route element={<PublicLayout />}>
              <Route path="/" element={<PublicHome />} />
              <Route path="/features" element={<PublicFeatures />} />
              <Route path="/portals" element={<PublicPortals />} />
              <Route path="/tour" element={<PublicTour />} />
              <Route path="/pricing" element={<PublicPricing />} />
              <Route path="/contact" element={<PublicContact />} />
            </Route>

            {/* Admin Routes */}
            <Route
              element={
                <ProtectedRoute roles={["ADMIN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/academic-years" element={<AcademicYears />} />
              <Route path="/admin/classes" element={<Classes />} />
              <Route path="/admin/sections" element={<Sections />} />
              <Route path="/admin/subjects" element={<Subjects />} />
              <Route path="/admin/class-subjects" element={<ClassSubjects />} />
              <Route path="/admin/exams" element={<Exams />} />
              <Route path="/admin/exams/:id/routine" element={<ExamRoutine />} />
              <Route path="/admin/exams/:id/admit-cards" element={<AdmitCards />} />
              <Route path="/admin/exam-admin/*" element={<ExamAdmin />} />
              <Route
                path="/admin/teacher-assignment"
                element={<TeacherAssignment />}
              />
              <Route path="/admin/parents" element={<AdminParents />} />
              <Route path="/admin/students" element={<AdminStudents />} />
              <Route path="/admin/teachers" element={<AdminTeachers />} />
              <Route
                path="/admin/report-cards"
                element={<AdminReportCards />}
              />
              <Route path="/admin/notices" element={<AdminNotices />} />
              <Route
                path="/admin/school-settings"
                element={<SchoolSettings />}
              />
              <Route path="/admin/assistant" element={<AssistantSettings />} />
              <Route path="/admin/fee-types" element={<AdminFeeTypes />} />
              <Route
                path="/admin/fee-structures"
                element={<AdminFeeStructures />}
              />
              {/* The old fee payments page became Finance -> Student accounts. */}
              <Route path="/admin/fee-payments" element={<Navigate to="/finance/accounts" replace />} />
              <Route
                path="/admin/promotions"
                element={<AdminPromotions />}
              />
              {/* Temporary passwords for a class, printed four to a page */}
              <Route path="/admin/login-slips" element={<LoginSlips />} />
              {/* Student ID cards, credit-card size, ten to a page */}
              <Route path="/admin/id-cards" element={<IdCards />} />
            </Route>

            {/* Teacher-only routes: these pages call endpoints scoped to the
                caller's own TeacherSubject assignments (e.g. GET
                /teachers/my-students is isTeacher on the backend). */}
            <Route
              element={
                <ProtectedRoute roles={["TEACHER"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
              <Route
                path="/teacher/attendance"
                element={<TeacherAttendance />}
              />
              <Route
                path="/teacher/assignments"
                element={<TeacherAssignments />}
              />
              <Route path="/teacher/students" element={<MyStudents />} />
            </Route>

            {/* Shared staff routes: marks entry and notices also work for
                exam officers and admins. */}
            <Route
              element={
                <ProtectedRoute roles={["TEACHER", "EXAM_OFFICER", "ADMIN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/teacher/notices" element={<NoticesView />} />
              <Route path="/teacher/marks" element={<MarksEntry />} />
            </Route>

            {/* Exam officers and admins: the class marks ledger */}
            <Route
              element={
                <ProtectedRoute roles={["EXAM_OFFICER", "ADMIN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/exams/ledger" element={<MarksLedger />} />
            </Route>

            {/* Student Routes */}
            <Route
              element={
                <ProtectedRoute roles={["STUDENT"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/notices" element={<NoticesView />} />
              <Route
                path="/student/assignments"
                element={<StudentAssignments />}
              />
              <Route path="/student/results" element={<StudentResults />} />
              <Route
                path="/student/report-card"
                element={<StudentReportCard />}
              />
              <Route path="/student/fees" element={<StudentFees />} />
              <Route path="/student/attendance" element={<StudentAttendance />} />
              <Route path="/student/profile" element={<StudentProfile />} />
              {/* Same receipt page as the finance screens; the API returns only the student's own receipts. */}
              <Route path="/student/receipts/:id" element={<FinanceReceipt />} />
              <Route path="/student/fees/statement" element={<StudentStatement />} />
              <Route path="/student/fees/bill" element={<StudentBill />} />
            </Route>

            {/* Parent Routes */}
            <Route
              element={
                <ProtectedRoute roles={["PARENT"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/parent/dashboard" element={<ParentDashboard />} />
              <Route path="/parent/notices" element={<NoticesView />} />
              <Route path="/parent/attendance" element={<ParentAttendance />} />
              <Route path="/parent/results" element={<ParentResults />} />
              <Route
                path="/parent/report-card"
                element={<ParentReportCard />}
              />
              <Route path="/parent/fees" element={<ParentFees />} />
              <Route path="/parent/assignments" element={<ParentAssignments />} />
              <Route path="/parent/profile" element={<ParentChildProfile />} />
              {/* Same receipt page as the finance screens; the API returns only a linked child's receipts. */}
              <Route path="/parent/receipts/:id" element={<FinanceReceipt />} />
              <Route path="/parent/fees/statement" element={<ParentStatement />} />
              <Route path="/parent/fees/bill" element={<ParentBill />} />
            </Route>

            {/* Accountant Routes */}
            <Route
              element={
                <ProtectedRoute roles={["ACCOUNTANT", "ADMIN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/accountant/dashboard" element={<Navigate to="/finance/dashboard" replace />} />
              <Route path="/finance/dashboard" element={<FinanceDashboard />} />
              <Route path="/finance/reports" element={<FinanceReports />} />
              <Route path="/finance/collect" element={<FinanceCollect />} />
              <Route path="/finance/accounts" element={<FinanceAccounts />} />
              <Route path="/finance/accounts/:studentId" element={<FinanceAccountDetail />} />
              <Route path="/finance/transactions" element={<FinanceTransactions />} />
              <Route path="/finance/discounts" element={<FinanceDiscounts />} />
              <Route path="/finance/receipts/:id" element={<FinanceReceipt />} />
              <Route path="/finance/accounts/:studentId/statement" element={<StaffStatement />} />
              <Route path="/finance/accounts/:studentId/bill" element={<StaffBill />} />
              <Route path="/finance/bills" element={<FinanceBills />} />
              <Route path="/finance/daybook" element={<FinanceDaybook />} />
              <Route path="/accountant/fee-types" element={<AdminFeeTypes />} />
              <Route
                path="/accountant/fee-structures"
                element={<AdminFeeStructures />}
              />
              <Route path="/accountant/fee-payments" element={<Navigate to="/finance/accounts" replace />} />
              <Route path="/accountant/notices" element={<NoticesView />} />
            </Route>

            {/* Read-only student directory for exam officers and accountants */}
            <Route
              element={
                <ProtectedRoute roles={["EXAM_OFFICER", "ACCOUNTANT"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route
                path="/staff/students"
                element={<AdminStudents readOnly />}
              />
            </Route>

            {/* School calendar: everyone reads it; what each person sees is decided by the API */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/calendar" element={<CalendarOverview />} />
              <Route path="/calendar/exams" element={<CalendarExamSchedule />} />
              <Route path="/calendar/academic" element={<CalendarAcademic />} />
              <Route path="/calendar/print/:kind" element={<CalendarPrint />} />
            </Route>
            <Route
              element={
                <ProtectedRoute roles={["ADMIN", "TEACHER"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/calendar/events" element={<CalendarEvents />} />
            </Route>
            <Route
              element={
                <ProtectedRoute roles={["ADMIN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/calendar/holidays" element={<CalendarHolidays />} />
              <Route path="/calendar/settings" element={<CalendarSettings />} />
            </Route>

            {/* Your own password (every role). Standalone: also where a user lands after
                signing in with a password an admin set, before anything else works. */}
            <Route
              path="/account/password"
              element={
                <ProtectedRoute>
                  <ChangePassword />
                </ProtectedRoute>
              }
            />

            {/* Dashboard Redirect Logic */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<RoleBasedDashboard />} />
            </Route>

            {/* Error Routes */}
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </React.Suspense>
        </TooltipProvider>
      </AuthProvider>
    </Router>
  );
}

// Role-based dashboard redirect
function RoleBasedDashboard() {
  const { user, hasRole } = useAuth();

  // Safety check - redirect to unauthorized if no user or no roles
  if (!user || !user.roles || user.roles.length === 0) {
    return <Navigate to="/unauthorized" replace />;
  }

  // hasRole("ADMIN") is also true for SUPER_ADMIN.
  if (hasRole("ADMIN")) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  if (user.roles.includes("ACCOUNTANT")) {
    return <Navigate to="/accountant/dashboard" replace />;
  }
  if (user.roles.includes("EXAM_OFFICER")) {
    return <Navigate to="/teacher/marks" replace />;
  }
  if (user.roles.includes("TEACHER")) {
    return <Navigate to="/teacher/dashboard" replace />;
  }
  if (user.roles.includes("STUDENT")) {
    return <Navigate to="/student/dashboard" replace />;
  }
  if (user.roles.includes("PARENT")) {
    return <Navigate to="/parent/dashboard" replace />;
  }

  // Fallback for unknown roles - redirect to unauthorized
  return <Navigate to="/unauthorized" replace />;
}

export default App;
