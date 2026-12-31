import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/global_announcement_banner.dart';
import '../widgets/remote_app_modules_grid.dart';
import 'admission_enquiry_screen.dart';
import 'admissions_list_screen.dart';
import 'announcements_screen.dart';
import 'complaint_register_screen.dart';
import 'front_office_setup_screen.dart';
import 'gate_pass_screen.dart';
import 'messages_screen.dart';
import 'phone_call_log_screen.dart';
import 'postal_register_screen.dart';
import 'students_screen.dart';
import 'visitor_book_screen.dart';

/// Front Office — dashboard hub for the reception & enquiry desk.
///
/// Surfaces live KPIs (enquiries, visitors, calls, complaints), a postal /
/// follow-up strip, module shortcuts and the latest enquiries.
class FrontOfficeDashboardScreen extends StatefulWidget {
  const FrontOfficeDashboardScreen({super.key});

  @override
  State<FrontOfficeDashboardScreen> createState() =>
      _FrontOfficeDashboardScreenState();
}

class _FrontOfficeDashboardScreenState extends State<FrontOfficeDashboardScreen> {
  bool _loading = true;
  Map<String, dynamic> _dash = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final res = await ApiService.get('/api/front-office/dashboard');
    if (!mounted) return;
    setState(() {
      _dash = (res is Map && res['data'] is Map)
          ? Map<String, dynamic>.from(res['data'] as Map)
          : <String, dynamic>{};
      _loading = false;
    });
  }

  Map<String, dynamic> _map(dynamic v) =>
      v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};

  int _int(dynamic v) {
    if (v is int) return v;
    if (v is num) return v.toInt();
    return int.tryParse(v?.toString() ?? '') ?? 0;
  }

  String _fmtDate(dynamic raw) {
    if (raw == null) return '';
    final parsed = DateTime.tryParse(raw.toString());
    if (parsed == null) return '';
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    final local = parsed.toLocal();
    return '${local.day.toString().padLeft(2, '0')} ${months[local.month - 1]} ${local.year}';
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'NEW':
        return AppColors.indigo;
      case 'CONTACTED':
        return AppColors.sky;
      case 'FOLLOW_UP':
        return AppColors.amber;
      case 'CONVERTED':
        return AppColors.emerald;
      case 'CLOSED':
        return AppColors.muted;
      default:
        return AppColors.muted;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Front Office',
        subtitle: 'Reception & enquiry desk',
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              color: AppColors.navy,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: EdgeInsets.fromLTRB(
                    14, 14, 14, 24 + MediaQuery.of(context).padding.bottom),
                children: [
                  const GlobalAnnouncementBanner(
                    userRole: 'FRONT_OFFICE',
                    margin: EdgeInsets.only(bottom: 14),
                  ),
                  _buildKpis(),
                  const SizedBox(height: 12),
                  _buildStrip(),
                  const SizedBox(height: 20),
                  _sectionTitle('Modules'),
                  const SizedBox(height: 10),
                  _buildModules(),
                  const SizedBox(height: 20),
                  _sectionTitle('Recent Enquiries'),
                  const SizedBox(height: 10),
                  _buildRecent(),
                ],
              ),
            ),
    );
  }

  Widget _sectionTitle(String text) {
    return Text(
      text,
      style: GoogleFonts.outfit(
        color: AppColors.ink,
        fontSize: 15,
        fontWeight: FontWeight.w800,
      ),
    );
  }

  // ------------------------------------------------------------- KPIs -------
  Widget _buildKpis() {
    final enquiries = _map(_dash['enquiries']);
    final visitors = _map(_dash['visitors']);
    final calls = _map(_dash['calls']);
    final complaints = _map(_dash['complaints']);

    final tiles = [
      _Kpi('Admission Enquiries', _int(enquiries['total']),
          '${_int(enquiries['new'])} new', Icons.campaign_rounded, AppColors.indigo),
      _Kpi('Visitors Inside', _int(visitors['inside']), 'On campus',
          Icons.groups_rounded, AppColors.emerald),
      _Kpi('Calls Today', _int(calls['today']), 'Received today',
          Icons.call_rounded, AppColors.sky),
      _Kpi('Open Complaints', _int(complaints['open']), 'Awaiting action',
          Icons.report_problem_rounded, AppColors.rose),
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: tiles.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 10,
        mainAxisSpacing: 10,
        childAspectRatio: 1.24,
      ),
      itemBuilder: (_, i) => _kpiTile(tiles[i]),
    );
  }

  Widget _kpiTile(_Kpi d) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: AppRadius.rMd,
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.tinted(d.color),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: d.color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(d.icon, color: d.color, size: 19),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${d.value}',
                style: GoogleFonts.outfit(
                  color: AppColors.ink,
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                  height: 1.0,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                d.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(
                  color: AppColors.ink,
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 1),
              Text(
                d.hint,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(
                  color: AppColors.faded,
                  fontSize: 9.5,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------ STRIP -------
  Widget _buildStrip() {
    final enquiries = _map(_dash['enquiries']);
    final postal = _map(_dash['postal']);

    final items = [
      _Mini('Follow-ups', _int(enquiries['followUpsDueToday']), AppColors.amber),
      _Mini('Postal In', _int(postal['receivedThisMonth']), AppColors.sky),
      _Mini('Postal Out', _int(postal['dispatchedThisMonth']), AppColors.indigo),
      _Mini('Converted', _int(enquiries['converted']), AppColors.emerald),
    ];

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: AppRadius.rMd,
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.card,
      ),
      child: Row(
        children: [
          for (var i = 0; i < items.length; i++) ...[
            if (i > 0)
              Container(width: 1, height: 34, color: AppColors.borderSoft),
            Expanded(child: _miniTile(items[i])),
          ],
        ],
      ),
    );
  }

  Widget _miniTile(_Mini d) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          '${d.value}',
          style: GoogleFonts.outfit(
            color: d.color,
            fontSize: 18,
            fontWeight: FontWeight.w800,
            height: 1.0,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          d.label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          textAlign: TextAlign.center,
          style: GoogleFonts.outfit(
            color: AppColors.muted,
            fontSize: 10.5,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }

  // ---------------------------------------------------------- MODULES -------
  IconData _foModuleIcon(String slug) {
    switch (slug) {
      case 'admission-enquiry':
      case 'admissions':
        return Icons.school_rounded;
      case 'visitor-book':
        return Icons.menu_book_rounded;
      case 'phone-call-log':
        return Icons.phone_in_talk_rounded;
      case 'postal-receive':
        return Icons.mark_email_unread_rounded;
      case 'postal-dispatch':
        return Icons.send_rounded;
      case 'complaint-register':
        return Icons.gavel_rounded;
      case 'front-office-setup':
        return Icons.tune_rounded;
      case 'students':
        return Icons.groups_rounded;
      case 'gate-pass':
        return Icons.qr_code_scanner_rounded;
      case 'announcements':
        return Icons.campaign_rounded;
      case 'messages':
        return Icons.forum_rounded;
      default:
        return Icons.apps_rounded;
    }
  }

  Color _foModuleColor(String slug) {
    switch (slug) {
      case 'admission-enquiry':
      case 'admissions':
      case 'messages':
        return AppColors.indigo;
      case 'visitor-book':
        return AppColors.emerald;
      case 'phone-call-log':
      case 'students':
        return AppColors.sky;
      case 'postal-receive':
      case 'announcements':
      case 'gate-pass':
        return AppColors.amber;
      case 'postal-dispatch':
        return AppColors.teal;
      case 'complaint-register':
        return AppColors.rose;
      default:
        return AppColors.navy;
    }
  }

  void _openFoModule(String slug, String link) {
    final key = slug.isNotEmpty ? slug : link;
    Widget? target;
    switch (key) {
      case 'admission-enquiry':
        target = const AdmissionEnquiryScreen();
        break;
      case 'admissions':
        target = const AdmissionsListScreen();
        break;
      case 'visitor-book':
        target = const VisitorBookScreen();
        break;
      case 'phone-call-log':
        target = const PhoneCallLogScreen();
        break;
      case 'postal-receive':
        target = const PostalRegisterScreen(initialTab: 'RECEIVE');
        break;
      case 'postal-dispatch':
        target = const PostalRegisterScreen(initialTab: 'DISPATCH');
        break;
      case 'complaint-register':
        target = const ComplaintRegisterScreen();
        break;
      case 'front-office-setup':
        target = const FrontOfficeSetupScreen();
        break;
      case 'students':
        target = const StudentsScreen();
        break;
      case 'gate-pass':
        target = const GatePassScreen();
        break;
      case 'announcements':
        target = const AnnouncementsScreen();
        break;
      case 'messages':
        target = const MessagesScreen();
        break;
      default:
        break;
    }
    if (target != null) {
      Navigator.push(context, MaterialPageRoute(builder: (_) => target!)).then((_) => _load());
    }
  }

  Widget _buildModules() {
    return RemoteAppModulesGrid(
      scope: 'front_office',
      sectionTitle: '',
      iconResolver: _foModuleIcon,
      colorResolver: _foModuleColor,
      onOpenModule: _openFoModule,
      fallbackBuilder: (_) {
        final modules = <_Module>[
          _Module('Admission Enquiry', Icons.school_rounded, AppColors.indigo,
              () => const AdmissionEnquiryScreen()),
          _Module('Visitor Book', Icons.menu_book_rounded, AppColors.emerald,
              () => const VisitorBookScreen()),
          _Module('Phone Call Log', Icons.phone_in_talk_rounded, AppColors.sky,
              () => const PhoneCallLogScreen()),
          _Module('Postal Receive', Icons.mark_email_unread_rounded, AppColors.amber,
              () => const PostalRegisterScreen(initialTab: 'RECEIVE')),
          _Module('Postal Dispatch', Icons.send_rounded, AppColors.teal,
              () => const PostalRegisterScreen(initialTab: 'DISPATCH')),
          _Module('Complaint Register', Icons.gavel_rounded, AppColors.rose,
              () => const ComplaintRegisterScreen()),
          _Module('Front Office Setup', Icons.tune_rounded, AppColors.navy,
              () => const FrontOfficeSetupScreen()),
        ];

        return GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: modules.length,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            crossAxisSpacing: 10,
            mainAxisSpacing: 10,
            childAspectRatio: 1.75,
          ),
          itemBuilder: (_, i) => _moduleCard(modules[i]),
        );
      },
    );
  }

  Widget _moduleCard(_Module m) {
    return GestureDetector(
      onTap: () => Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => m.builder()),
      ),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: AppRadius.rMd,
          border: Border.all(color: AppColors.border),
          boxShadow: AppShadow.tinted(m.color, opacity: 0.08),
        ),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: m.color.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(m.icon, color: m.color, size: 21),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                m.label,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(
                  color: AppColors.ink,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  height: 1.15,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ----------------------------------------------------------- RECENT -------
  Widget _buildRecent() {
    final raw = _dash['recentEnquiries'];
    final items = raw is List
        ? raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList()
        : <Map<String, dynamic>>[];

    if (items.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 26, horizontal: 16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: AppRadius.rMd,
          border: Border.all(color: AppColors.border),
        ),
        child: Column(
          children: [
            const Icon(Icons.person_search_rounded, color: AppColors.indigo, size: 34),
            const SizedBox(height: 8),
            Text(
              'No enquiries yet',
              style: GoogleFonts.outfit(
                color: AppColors.ink,
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 3),
            Text(
              'Latest admission enquiries will appear here.',
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(
                color: AppColors.muted,
                fontSize: 12,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return Column(children: items.map(_enquiryCard).toList());
  }

  Widget _enquiryCard(Map<String, dynamic> e) {
    final status = (e['status'] ?? '').toString().trim().toUpperCase();
    final color = _statusColor(status);
    final name = (e['studentName'] ?? 'Unknown').toString();
    final type = (e['enquiryType'] ?? 'General enquiry').toString();
    final date = _fmtDate(e['createdAt']);

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: AppRadius.rMd,
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.card,
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: AppColors.indigoTint,
              borderRadius: BorderRadius.circular(13),
            ),
            child: const Icon(Icons.person_search_rounded,
                color: AppColors.indigo, size: 20),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    color: AppColors.ink,
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  type,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.poppins(
                    color: AppColors.muted,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              _pill(status.isEmpty ? 'NEW' : status, color),
              const SizedBox(height: 5),
              Text(
                date,
                style: GoogleFonts.outfit(
                  color: AppColors.faded,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _pill(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(
        text.replaceAll('_', ' '),
        style: GoogleFonts.outfit(
          fontSize: 10,
          fontWeight: FontWeight.w800,
          color: color,
        ),
      ),
    );
  }
}

class _Kpi {
  final String label;
  final int value;
  final String hint;
  final IconData icon;
  final Color color;
  const _Kpi(this.label, this.value, this.hint, this.icon, this.color);
}

class _Mini {
  final String label;
  final int value;
  final Color color;
  const _Mini(this.label, this.value, this.color);
}

class _Module {
  final String label;
  final IconData icon;
  final Color color;
  final Widget Function() builder;
  const _Module(this.label, this.icon, this.color, this.builder);
}
