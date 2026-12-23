import 'package:flutter/material.dart';

import '../screens/students_screen.dart';
import '../screens/teachers_screen.dart';
import '../screens/classes_screen.dart';
import '../screens/finance_screen.dart';
import '../screens/student_fee_search_screen.dart';
import '../screens/exams_screen.dart';
import '../screens/progress_card_screen.dart';
import '../screens/student_exams_dashboard_screen.dart';
import '../screens/student_finance_dashboard_screen.dart';
import '../screens/homework_screen.dart';
import '../screens/teacher_homework_screen.dart';
import '../screens/messages_screen.dart';
import '../screens/announcements_screen.dart';
import '../screens/attendance_screen.dart';
import '../screens/teacher_attendance_screen.dart';
import '../screens/staff_attendance_dashboard_screen.dart';
import '../screens/hr/hr_hub_screen.dart';
import '../screens/transport_screen.dart';
import '../screens/fee_reminder_search_screen.dart';
import '../screens/leave_screen.dart';
import '../screens/leave_dashboard_screen.dart';
import '../screens/timetable_screen.dart';
import '../screens/student_timetable_screen.dart';
import '../screens/gate_pass_screen.dart';
import '../screens/student_gate_pass_screen.dart';
import '../screens/student_hostel_screen.dart';
import '../screens/warden_hostel_screen.dart';
import '../screens/mess_scanner_screen.dart';
import '../screens/inventory_screen.dart';
import '../screens/teacher_gate_pass_screen.dart';
import '../screens/events_screen.dart';
import '../screens/salary_screen.dart';
import '../screens/admissions_list_screen.dart';
import '../screens/admission_registration_screen.dart';
import '../screens/student_address_collection_screen.dart';
import '../screens/results_screen.dart';
import '../screens/question_papers_screen.dart';
import '../screens/answer_keys_screen.dart';
import '../screens/marks_upload_screen.dart';
import '../screens/subjects_screen.dart';
import '../screens/fee_installment_report_screen.dart';
import '../screens/transactions_screen.dart';
import '../screens/admin_app_installs_screen.dart';
import '../screens/competitive_exams_list_screen.dart';
import '../screens/student_feedback_screen.dart';
import '../screens/teacher_talent_test_screen.dart';
import '../screens/examination_dashboard_screen.dart';
import '../screens/teacher_finance_hub_screen.dart';
import '../screens/teacher_quiz_hub_screen.dart';
import '../screens/profile_screen.dart';
import '../screens/notifications_screen.dart';
import '../screens/campus_directory_screen.dart';
import '../screens/security_visitor_screen.dart';
import '../screens/security_incident_screen.dart';
import '../screens/security_emergency_screen.dart';
import '../screens/security_manual_entry_screen.dart';
import '../screens/security_offline_queue_screen.dart';
import '../screens/security_watchlist_screen.dart';
import '../screens/security_broadcast_screen.dart';
import '../screens/security_lockdown_screen.dart';
import '../screens/security_shift_screen.dart';
import '../screens/security_analytics_screen.dart';
import '../screens/security_cctv_screen.dart';
import '../screens/front_office_dashboard_screen.dart';
import '../screens/admission_enquiry_screen.dart';
import '../screens/visitor_book_screen.dart';
import '../screens/phone_call_log_screen.dart';
import '../screens/postal_register_screen.dart';
import '../screens/complaint_register_screen.dart';
import '../screens/front_office_setup_screen.dart';

class AppFeatureMeta {
  final String key;
  final String title;
  final String? subtitle;
  final IconData icon;
  final String? assetIcon;
  final Color color;
  final Widget Function(String role, Map<String, dynamic> user) pageBuilder;

  const AppFeatureMeta({
    required this.key,
    required this.title,
    this.subtitle,
    required this.icon,
    this.assetIcon,
    required this.color,
    required this.pageBuilder,
  });
}

class FeatureRegistry {
  static AppFeatureMeta? resolve(String key, String role, Map<String, dynamic> user) {
    final isTeacher = role == 'TEACHER';
    final isStudent = role == 'STUDENT';

    switch (key) {
      case 'mark_attendance':
        return AppFeatureMeta(
          key: key,
          title: 'Mark Attendance',
          icon: Icons.how_to_reg_rounded,
          assetIcon: 'app icons/mark attendance.png',
          color: const Color(0xFF10B981),
          pageBuilder: (_, __) => const TeacherAttendanceScreen(),
        );
      case 'my_attendance':
      case 'attendance':
        return AppFeatureMeta(
          key: key,
          title: isStudent ? 'My Attendance' : 'Attendance',
          subtitle: 'Daily check-in logs',
          icon: Icons.calendar_month_rounded,
          assetIcon: 'app icons/mark attendance.png',
          color: const Color(0xFF6366F1),
          pageBuilder: (_, __) => const AttendanceScreen(),
        );
      case 'teacher_attendance':
        return AppFeatureMeta(
          key: key,
          title: 'Staff Attendance',
          subtitle: 'Faculty attendance & logs',
          icon: Icons.co_present_rounded,
          assetIcon: 'app icons/mark attendance.png',
          color: const Color(0xFF4F46E5),
          pageBuilder: (_, __) => const StaffAttendanceDashboardScreen(currentRoute: 'staff_attendance'),
        );
      case 'hr_dashboard':
      case 'hr_hub':
        return AppFeatureMeta(
          key: key,
          title: 'Staff HR',
          subtitle: 'HR suite & workforce',
          icon: Icons.badge_rounded,
          assetIcon: 'app icons/teachers.png',
          color: const Color(0xFF4F46E5),
          pageBuilder: (_, __) => const HrHubScreen(),
        );
      case 'my_students':
      case 'students':
        return AppFeatureMeta(
          key: key,
          title: isTeacher ? 'My Students' : 'Students',
          icon: Icons.groups_rounded,
          assetIcon: 'app icons/my studens.png',
          color: const Color(0xFF8B5CF6),
          pageBuilder: (_, __) => const StudentsScreen(),
        );
      case 'teachers':
        return AppFeatureMeta(
          key: key,
          title: 'Teachers',
          icon: Icons.person_pin_rounded,
          assetIcon: 'app icons/teachers.png',
          color: const Color(0xFFEA4335),
          pageBuilder: (_, __) => const TeachersScreen(),
        );
      case 'classes':
        return AppFeatureMeta(
          key: key,
          title: 'Classes',
          icon: Icons.school_rounded,
          assetIcon: 'app icons/classes.png',
          color: const Color(0xFF34A853),
          pageBuilder: (_, __) => ClassesScreen(),
        );
      case 'timetable':
        return AppFeatureMeta(
          key: key,
          title: 'Timetable',
          subtitle: 'Your weekly classes',
          icon: Icons.schedule_rounded,
          assetIcon: 'app icons/timetable.png',
          color: const Color(0xFF6366F1),
          pageBuilder: (_, __) => isStudent ? const StudentTimetableScreen() : const TimetableScreen(),
        );
      case 'marks_entry':
        return AppFeatureMeta(
          key: key,
          title: 'Marks Entry',
          icon: Icons.edit_note_rounded,
          assetIcon: 'app icons/marks entry.png',
          color: const Color(0xFFF97316),
          pageBuilder: (_, __) => const MarksUploadScreen(),
        );
      case 'results':
        return AppFeatureMeta(
          key: key,
          title: 'Results',
          icon: Icons.fact_check_rounded,
          assetIcon: 'app icons/results.png',
          color: const Color(0xFF10B981),
          pageBuilder: (_, __) => const ResultsScreen(),
        );
      case 'exams':
      case 'exam_results':
        return AppFeatureMeta(
          key: key,
          title: 'Exams',
          subtitle: 'Grades & Admit Cards',
          icon: Icons.quiz_rounded,
          assetIcon: 'app icons/results.png',
          color: const Color(0xFFF59E0B),
          pageBuilder: (_, u) => isStudent ? StudentExamsDashboardScreen(user: u) : const ExamsScreen(),
        );
      case 'progress_cards':
        return AppFeatureMeta(
          key: key,
          title: 'Progress Cards',
          icon: Icons.emoji_events_rounded,
          assetIcon: 'app icons/progress card.png',
          color: const Color(0xFFD946EF),
          pageBuilder: (_, __) => const ProgressCardScreen(),
        );
      case 'fee_reminder':
        return AppFeatureMeta(
          key: key,
          title: 'Fee Reminder',
          icon: Icons.notifications_active_rounded,
          assetIcon: 'app icons/fee remainder.png',
          color: const Color(0xFF14B8A6),
          pageBuilder: (_, __) => const FeeReminderSearchScreen(),
        );
      case 'fee_status':
      case 'fees_collect':
        return AppFeatureMeta(
          key: key,
          title: isStudent ? 'Fees' : 'Fee Collection',
          subtitle: 'Dues & invoices',
          icon: Icons.currency_rupee_rounded,
          assetIcon: 'app icons/collect fee.png',
          color: const Color(0xFF10B981),
          pageBuilder: (_, u) => isStudent ? StudentFinanceDashboardScreen(user: u) : const FinanceScreen(),
        );
      case 'student_fees':
        return AppFeatureMeta(
          key: key,
          title: 'Student Fees',
          icon: Icons.receipt_long_outlined,
          assetIcon: 'app icons/collect fee.png',
          color: const Color(0xFFFF56A5),
          pageBuilder: (_, __) => const StudentFeeSearchScreen(),
        );
      case 'fee_installments':
        return AppFeatureMeta(
          key: key,
          title: 'Installments',
          icon: Icons.receipt_long_rounded,
          assetIcon: 'app icons/installments.png',
          color: const Color(0xFF00ACC1),
          pageBuilder: (_, __) => const FeeInstallmentReportScreen(),
        );
      case 'transactions':
        return AppFeatureMeta(
          key: key,
          title: 'Transactions',
          icon: Icons.sync_alt_rounded,
          assetIcon: 'app icons/transactions.png',
          color: const Color(0xFFFF7043),
          pageBuilder: (_, __) => const TransactionsScreen(),
        );
      case 'homework':
        return AppFeatureMeta(
          key: key,
          title: 'Home Work',
          icon: Icons.edit_document,
          assetIcon: 'app icons/home work.png',
          color: const Color(0xFFEAB308),
          pageBuilder: (_, __) => isTeacher ? const TeacherHomeworkScreen() : const HomeworkScreen(),
        );
      case 'leave_apply':
      case 'leave_approvals':
        return AppFeatureMeta(
          key: key,
          title: key == 'leave_approvals' ? 'Leave Approvals' : 'Leave Apply',
          icon: Icons.time_to_leave_rounded,
          assetIcon: 'app icons/leave apply.png',
          color: const Color(0xFF3B82F6),
          pageBuilder: (_, __) => isTeacher ? const LeaveDashboardScreen() : const LeaveScreen(),
        );
      case 'talent_test':
        return AppFeatureMeta(
          key: key,
          title: 'Talent Test',
          icon: Icons.emoji_events_rounded,
          color: const Color(0xFF4F46E5),
          pageBuilder: (_, __) => const TeacherTalentTestScreen(initialTab: 0),
        );
      case 'online_exam':
        return AppFeatureMeta(
          key: key,
          title: 'Online Exam',
          icon: Icons.quiz_rounded,
          assetIcon: 'app icons/online exam.png',
          color: const Color(0xFF2563EB),
          pageBuilder: (_, __) => CompetitiveExamsListScreen(isStaff: !isStudent),
        );
      case 'teacher_salary':
      case 'salary':
        return AppFeatureMeta(
          key: key,
          title: isTeacher ? 'My Salary' : 'Salary & Payroll',
          icon: Icons.monetization_on_rounded,
          assetIcon: 'app icons/my salary.png',
          color: const Color(0xFF059669),
          pageBuilder: (_, __) => const SalaryScreen(),
        );
      case 'admissions':
        return AppFeatureMeta(
          key: key,
          title: 'Admissions',
          icon: Icons.person_add_alt_1_rounded,
          assetIcon: 'app icons/admissions.png',
          color: const Color(0xFF4F46E5),
          pageBuilder: (_, __) => isTeacher ? const AdmissionRegistrationScreen() : const AdmissionsListScreen(),
        );
      case 'question_papers':
        return AppFeatureMeta(
          key: key,
          title: 'Question Papers',
          icon: Icons.description_rounded,
          assetIcon: 'app icons/question papers.png',
          color: const Color(0xFFF59E0B),
          pageBuilder: (_, __) => const QuestionPapersScreen(),
        );
      case 'answer_keys':
        return AppFeatureMeta(
          key: key,
          title: 'Answer Keys',
          icon: Icons.vpn_key_rounded,
          assetIcon: 'app icons/answer key.png',
          color: const Color(0xFF10B981),
          pageBuilder: (_, __) => const AnswerKeysScreen(),
        );
      case 'subjects':
        return AppFeatureMeta(
          key: key,
          title: 'Subjects',
          icon: Icons.menu_book_rounded,
          assetIcon: 'app icons/subjects.png',
          color: const Color(0xFF7CB342),
          pageBuilder: (_, __) => const SubjectsScreen(),
        );
      case 'address_data':
        return AppFeatureMeta(
          key: key,
          title: 'Address Data',
          icon: Icons.location_on_rounded,
          assetIcon: 'app icons/address data.png',
          color: const Color(0xFF10B981),
          pageBuilder: (_, __) => StudentAddressCollectionScreen(),
        );
      case 'student_feedback':
        return AppFeatureMeta(
          key: key,
          title: 'Student Feedback',
          icon: Icons.rate_review_rounded,
          color: const Color(0xFF4F46E5),
          pageBuilder: (_, __) => const StudentFeedbackScreen(),
        );
      case 'gate_pass':
        return AppFeatureMeta(
          key: key,
          title: 'Gate Pass',
          icon: Icons.exit_to_app_rounded,
          assetIcon: 'app icons/gate pass.png',
          color: const Color(0xFF8B5CF6),
          pageBuilder: (_, __) => isStudent
              ? const StudentGatePassScreen()
              : (isTeacher ? const TeacherGatePassScreen() : const GatePassScreen()),
        );
      case 'school_events':
        return AppFeatureMeta(
          key: key,
          title: 'School Events',
          icon: Icons.festival_rounded,
          assetIcon: 'app icons/overview.png',
          color: const Color(0xFFD946EF),
          pageBuilder: (_, __) => const EventsScreen(),
        );
      case 'transport':
        return AppFeatureMeta(
          key: key,
          title: 'Transport',
          icon: Icons.directions_bus_rounded,
          assetIcon: 'app icons/overview.png',
          color: const Color(0xFF6366F1),
          pageBuilder: (_, __) => const TransportScreen(),
        );
      case 'app_installs':
        return AppFeatureMeta(
          key: key,
          title: 'App Installs',
          icon: Icons.install_mobile_rounded,
          assetIcon: 'app icons/app installs.png',
          color: const Color(0xFF673AB7),
          pageBuilder: (_, __) => const AdminAppInstallsScreen(),
        );
      case 'announcements':
        return AppFeatureMeta(
          key: key,
          title: 'Notices',
          icon: Icons.campaign_rounded,
          color: const Color(0xFF0EA5E9),
          pageBuilder: (_, __) => const AnnouncementsScreen(),
        );
      case 'messages':
        return AppFeatureMeta(
          key: key,
          title: 'Messages',
          icon: Icons.chat_rounded,
          assetIcon: 'app icons/messaging.png',
          color: const Color(0xFF14B8A6),
          pageBuilder: (_, __) => const MessagesScreen(),
        );
      case 'competitive_quiz':
        return AppFeatureMeta(
          key: key,
          title: 'CBT Exams',
          icon: Icons.quiz_rounded,
          color: const Color(0xFF0EA5E9),
          pageBuilder: (_, __) => isTeacher ? const TeacherQuizHubScreen() : CompetitiveExamsListScreen(isStaff: false),
        );
      case 'tab_finance':
        return AppFeatureMeta(
          key: key,
          title: 'Finance',
          icon: Icons.account_balance_wallet_rounded,
          color: const Color(0xFFF59E0B),
          pageBuilder: (_, u) => isTeacher
              ? const TeacherFinanceHubScreen()
              : (isStudent ? StudentFinanceDashboardScreen(user: u) : const FinanceScreen()),
        );
      case 'tab_exam':
        return AppFeatureMeta(
          key: key,
          title: 'Exam',
          icon: Icons.assignment_rounded,
          color: const Color(0xFF10B981),
          pageBuilder: (_, u) => isStudent ? StudentExamsDashboardScreen(user: u) : const ExaminationDashboardScreen(),
        );
      case 'tab_quiz':
        return AppFeatureMeta(
          key: key,
          title: 'Quiz',
          icon: Icons.quiz_rounded,
          color: const Color(0xFF0EA5E9),
          pageBuilder: (_, __) => isTeacher ? const TeacherQuizHubScreen() : const CompetitiveExamsListScreen(isStaff: false),
        );
      case 'tab_transport':
        return AppFeatureMeta(
          key: key,
          title: 'Transport',
          icon: Icons.directions_bus_rounded,
          color: const Color(0xFFEC4899),
          pageBuilder: (_, __) => const TransportScreen(),
        );
      case 'tab_directory':
        return AppFeatureMeta(
          key: key,
          title: 'Members',
          icon: Icons.contact_page_rounded,
          color: const Color(0xFF0F766E),
          pageBuilder: (_, __) => const CampusDirectoryScreen(),
        );
      case 'tab_scan':
        return AppFeatureMeta(
          key: key,
          title: 'Scan',
          icon: Icons.qr_code_scanner_rounded,
          color: const Color(0xFFD97706),
          pageBuilder: (_, __) => const GatePassScreen(initialTab: 4, showInternalNav: false),
        );
      case 'tab_alerts':
        return AppFeatureMeta(
          key: key,
          title: 'Alerts',
          icon: Icons.notifications_rounded,
          color: const Color(0xFFE11D48),
          pageBuilder: (_, __) => const NotificationsScreen(),
        );
      case 'tab_profile':
        return AppFeatureMeta(
          key: key,
          title: 'Profile',
          icon: Icons.person_rounded,
          color: const Color(0xFF4F46E5),
          pageBuilder: (_, __) => const ProfileScreen(showDrawer: false),
        );
      case 'visitor_management':
        return AppFeatureMeta(
          key: key,
          title: 'Visitors',
          subtitle: 'Check-in & badges',
          icon: Icons.how_to_reg_rounded,
          color: const Color(0xFF0F766E),
          pageBuilder: (_, __) => const SecurityVisitorScreen(),
        );
      case 'incident_report':
        return AppFeatureMeta(
          key: key,
          title: 'Incident Report',
          subtitle: 'Log & escalate',
          icon: Icons.report_rounded,
          color: const Color(0xFFE11D48),
          pageBuilder: (_, __) => const SecurityIncidentScreen(),
        );
      case 'emergency_sos':
        return AppFeatureMeta(
          key: key,
          title: 'Emergency',
          subtitle: 'SOS & quick call',
          icon: Icons.sos_rounded,
          color: const Color(0xFFDC2626),
          pageBuilder: (_, __) => const SecurityEmergencyScreen(),
        );
      case 'manual_entry':
        return AppFeatureMeta(
          key: key,
          title: 'Manual Entry',
          subtitle: 'Scan fallback',
          icon: Icons.edit_note_rounded,
          color: const Color(0xFF0284C7),
          pageBuilder: (_, __) => const SecurityManualEntryScreen(),
        );
      case 'offline_queue':
        return AppFeatureMeta(
          key: key,
          title: 'Offline Queue',
          subtitle: 'Pending sync',
          icon: Icons.cloud_off_rounded,
          color: const Color(0xFF64748B),
          pageBuilder: (_, __) => const SecurityOfflineQueueScreen(),
        );
      case 'watchlist':
        return AppFeatureMeta(
          key: key,
          title: 'Watch-list',
          subtitle: 'Monitor & block',
          icon: Icons.visibility_rounded,
          color: const Color(0xFFD97706),
          pageBuilder: (_, __) => const SecurityWatchlistScreen(),
        );
      case 'broadcast_inbox':
        return AppFeatureMeta(
          key: key,
          title: 'Broadcasts',
          subtitle: 'Admin announcements',
          icon: Icons.campaign_rounded,
          color: const Color(0xFF0284C7),
          pageBuilder: (_, __) => const SecurityBroadcastScreen(),
        );
      case 'lockdown':
        return AppFeatureMeta(
          key: key,
          title: 'Lockdown',
          subtitle: 'Mustering & control',
          icon: Icons.lock_rounded,
          color: const Color(0xFFE11D48),
          pageBuilder: (_, __) => const SecurityLockdownScreen(),
        );
      case 'shift_handover':
        return AppFeatureMeta(
          key: key,
          title: 'Shift & Handover',
          subtitle: 'Roster & duties',
          icon: Icons.badge_rounded,
          color: const Color(0xFF0F766E),
          pageBuilder: (_, __) => const SecurityShiftScreen(),
        );
      case 'analytics':
        return AppFeatureMeta(
          key: key,
          title: 'Analytics',
          subtitle: 'Trends & insights',
          icon: Icons.insights_rounded,
          color: const Color(0xFF4F46E5),
          pageBuilder: (_, __) => const SecurityAnalyticsScreen(),
        );
      case 'cctv':
        return AppFeatureMeta(
          key: key,
          title: 'CCTV & Gates',
          subtitle: 'Camera status',
          icon: Icons.videocam_rounded,
          color: const Color(0xFF334155),
          pageBuilder: (_, __) => const SecurityCctvScreen(),
        );
      case 'front_office_dashboard':
        return AppFeatureMeta(
          key: key,
          title: 'Front Office',
          subtitle: 'Reception dashboard',
          icon: Icons.support_agent_rounded,
          color: const Color(0xFF0F766E),
          pageBuilder: (_, __) => const FrontOfficeDashboardScreen(),
        );
      case 'admission_enquiry':
        return AppFeatureMeta(
          key: key,
          title: 'Admission Enquiry',
          subtitle: 'Enquiry desk',
          icon: Icons.person_search_rounded,
          color: const Color(0xFF4F46E5),
          pageBuilder: (_, __) => const AdmissionEnquiryScreen(),
        );
      case 'visitor_book':
        return AppFeatureMeta(
          key: key,
          title: 'Visitor Book',
          subtitle: 'Check-in & badges',
          icon: Icons.how_to_reg_rounded,
          color: const Color(0xFF0F766E),
          pageBuilder: (_, __) => const VisitorBookScreen(),
        );
      case 'phone_call_log':
        return AppFeatureMeta(
          key: key,
          title: 'Phone Call Log',
          subtitle: 'Reception calls',
          icon: Icons.call_rounded,
          color: const Color(0xFF0284C7),
          pageBuilder: (_, __) => const PhoneCallLogScreen(),
        );
      case 'postal_receive':
        return AppFeatureMeta(
          key: key,
          title: 'Postal Receive',
          subtitle: 'Inward register',
          icon: Icons.mark_email_unread_rounded,
          color: const Color(0xFF059669),
          pageBuilder: (_, __) => const PostalRegisterScreen(initialTab: 'RECEIVE'),
        );
      case 'postal_dispatch':
        return AppFeatureMeta(
          key: key,
          title: 'Postal Dispatch',
          subtitle: 'Outward register',
          icon: Icons.outbox_rounded,
          color: const Color(0xFFD97706),
          pageBuilder: (_, __) => const PostalRegisterScreen(initialTab: 'DISPATCH'),
        );
      case 'complaint_register':
        return AppFeatureMeta(
          key: key,
          title: 'Complaint Register',
          subtitle: 'Grievances',
          icon: Icons.report_problem_rounded,
          color: const Color(0xFFE11D48),
          pageBuilder: (_, __) => const ComplaintRegisterScreen(),
        );
      case 'front_office_setup':
        return AppFeatureMeta(
          key: key,
          title: 'Front Office Setup',
          subtitle: 'Master data',
          icon: Icons.tune_rounded,
          color: const Color(0xFF64748B),
          pageBuilder: (_, __) => const FrontOfficeSetupScreen(),
        );
      case 'hostel':
        return AppFeatureMeta(
          key: key,
          title: isStudent ? 'My Hostel' : 'Hostel',
          subtitle: 'Room, attendance & outpass',
          icon: Icons.hotel_rounded,
          color: const Color(0xFF0284C7),
          pageBuilder: (_, __) => const StudentHostelScreen(),
        );
      case 'hostel_warden':
        return AppFeatureMeta(
          key: key,
          title: 'Hostel Warden',
          subtitle: 'Roll call & outpasses',
          icon: Icons.hotel_rounded,
          color: const Color(0xFF00114F),
          pageBuilder: (_, __) => WardenHostelScreen(initialTab: role == 'SECURITY' ? 3 : 0),
        );
      case 'mess_scanner':
        return AppFeatureMeta(
          key: key,
          title: 'Mess Scanner',
          subtitle: 'Scan meal QR cards',
          icon: Icons.restaurant_menu_rounded,
          color: const Color(0xFF059669),
          pageBuilder: (_, __) => const MessScannerScreen(),
        );
      case 'inventory':
        return AppFeatureMeta(
          key: key,
          title: 'Inventory',
          subtitle: 'Stock & asset QR scan',
          icon: Icons.inventory_2_rounded,
          color: const Color(0xFF0E2666),
          pageBuilder: (_, __) => const InventoryScreen(),
        );
      default:
        return null;
    }
  }
}
