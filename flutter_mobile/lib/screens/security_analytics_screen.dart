import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Trends & Analytics — a 7-day roll-up of gate activity and incident
/// severity, built entirely from the offline store.
/// Security_Officer_App_Plan.md §4.4.
class SecurityAnalyticsScreen extends StatefulWidget {
  const SecurityAnalyticsScreen({super.key});

  @override
  State<SecurityAnalyticsScreen> createState() =>
      _SecurityAnalyticsScreenState();
}

class _SecurityAnalyticsScreenState extends State<SecurityAnalyticsScreen> {
  bool _loading = true;
  List<VisitorEntry> _visitors = [];
  List<IncidentEntry> _incidents = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final visitors = await SecurityOpsService.loadVisitors();
    final incidents = await SecurityOpsService.loadIncidents();
    if (!mounted) return;
    setState(() {
      _visitors = visitors;
      _incidents = incidents;
      _loading = false;
    });
  }

  // ------------------------------------------------------------- derived ----
  DateTime get _today {
    final n = DateTime.now();
    return DateTime(n.year, n.month, n.day);
  }

  DateTime get _windowStart => _today.subtract(const Duration(days: 6));

  bool _inWindow(DateTime d) => !d.toLocal().isBefore(_windowStart);

  int get _visitorsToday {
    final t = _today;
    return _visitors.where((v) {
      final d = v.checkedInAt.toLocal();
      return d.year == t.year && d.month == t.month && d.day == t.day;
    }).length;
  }

  int get _insideNow => _visitors.where((v) => v.isInside).length;

  int get _incidents7d =>
      _incidents.where((i) => _inWindow(i.createdAt)).length;

  int get _high7d => _incidents
      .where((i) => _inWindow(i.createdAt) && i.severity == IncidentSeverity.high)
      .length;

  /// Daily buckets for the last 7 days (oldest → newest).
  List<_DayBucket> get _dailyActivity {
    final t = _today;
    final buckets = <_DayBucket>[];
    for (var i = 6; i >= 0; i--) {
      final day = t.subtract(Duration(days: i));
      final next = day.add(const Duration(days: 1));
      bool within(DateTime d) {
        final l = d.toLocal();
        return !l.isBefore(day) && l.isBefore(next);
      }

      buckets.add(
        _DayBucket(
          day: day,
          visitors: _visitors.where((v) => within(v.checkedInAt)).length,
          incidents: _incidents.where((x) => within(x.createdAt)).length,
        ),
      );
    }
    return buckets;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Trends & Analytics',
        subtitle: 'Last 7 days',
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: EdgeInsets.fromLTRB(
                  14, 16, 14, 24 + MediaQuery.of(context).padding.bottom),
              children: [
                _buildKpis(),
                const SizedBox(height: 18),
                _sectionLabel('Daily activity'),
                const SizedBox(height: 10),
                _activityCard(),
                const SizedBox(height: 22),
                _sectionLabel('Incidents by severity'),
                const SizedBox(height: 10),
                if (_incidents.isEmpty) _emptyIncidents() else _severityCard(),
              ],
            ),
    );
  }

  Widget _sectionLabel(String text) {
    return Text(
      text,
      style: AppText.heading(size: 15),
    );
  }

  // ---------------------------------------------------------------- KPIs ----
  Widget _buildKpis() {
    final tiles = <_Kpi>[
      _Kpi('Visitors today', _visitorsToday, Icons.today_rounded,
          AppColors.indigo),
      _Kpi('Inside now', _insideNow, Icons.groups_rounded, AppColors.emerald),
      _Kpi('Incidents (7d)', _incidents7d, Icons.report_problem_rounded,
          AppColors.sky),
      _Kpi('High severity (7d)', _high7d, Icons.warning_amber_rounded,
          AppColors.rose),
    ];
    return Row(
      children: [
        for (var i = 0; i < tiles.length; i++) ...[
          if (i > 0) const SizedBox(width: 8),
          Expanded(child: _kpiTile(tiles[i])),
        ],
      ],
    );
  }

  Widget _kpiTile(_Kpi d) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.rMd,
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.tinted(d.color),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(d.icon, color: d.color, size: 19),
          const SizedBox(height: 8),
          Text(
            '${d.value}',
            style: AppText.heading(size: 19),
          ),
          const SizedBox(height: 2),
          Text(
            d.label,
            maxLines: 2,
            style: AppText.body(
                size: 10.5, color: AppColors.muted, weight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------- activity chart ---
  Widget _activityCard() {
    final buckets = _dailyActivity;
    final peak = buckets.fold<int>(0, (p, b) => b.total > p ? b.total : p);
    final maxY = peak == 0 ? 4.0 : peak * 1.25;

    return Container(
      padding: const EdgeInsets.fromLTRB(8, 18, 16, 8),
      decoration: AppDecor.card(),
      child: SizedBox(
        height: 220,
        child: BarChart(
          BarChartData(
            alignment: BarChartAlignment.spaceAround,
            maxY: maxY,
            barTouchData: BarTouchData(
              enabled: true,
              touchTooltipData: BarTouchTooltipData(
                getTooltipColor: (_) => AppColors.navy,
                getTooltipItem: (group, groupIndex, rod, rodIndex) =>
                    BarTooltipItem(
                  '${buckets[groupIndex].shortLabel}: ${rod.toY.toInt()}',
                  GoogleFonts.poppins(
                      color: Colors.white,
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600),
                ),
              ),
            ),
            titlesData: FlTitlesData(
              show: true,
              bottomTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  reservedSize: 28,
                  getTitlesWidget: (value, meta) {
                    final i = value.toInt();
                    if (i < 0 || i >= buckets.length) {
                      return const SizedBox.shrink();
                    }
                    return Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        buckets[i].shortLabel,
                        style: AppText.label(size: 11, color: AppColors.muted),
                      ),
                    );
                  },
                ),
              ),
              leftTitles:
                  const AxisTitles(sideTitles: SideTitles(showTitles: false)),
              topTitles:
                  const AxisTitles(sideTitles: SideTitles(showTitles: false)),
              rightTitles:
                  const AxisTitles(sideTitles: SideTitles(showTitles: false)),
            ),
            gridData: FlGridData(
              show: true,
              drawVerticalLine: false,
              horizontalInterval: maxY / 4,
              getDrawingHorizontalLine: (_) =>
                  const FlLine(color: AppColors.border, strokeWidth: 1),
            ),
            borderData: FlBorderData(show: false),
            barGroups: [
              for (var i = 0; i < buckets.length; i++)
                BarChartGroupData(
                  x: i,
                  barRods: [
                    BarChartRodData(
                      toY: buckets[i].total.toDouble(),
                      color: AppColors.indigo,
                      width: 16,
                      borderRadius: const BorderRadius.vertical(
                          top: Radius.circular(6)),
                    ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }

  // ---------------------------------------------------------- severity ------
  Widget _severityCard() {
    var low = 0, medium = 0, high = 0;
    for (final i in _incidents) {
      switch (i.severity) {
        case IncidentSeverity.low:
          low++;
        case IncidentSeverity.medium:
          medium++;
        case IncidentSeverity.high:
          high++;
      }
    }
    final peak = [low, medium, high].fold<int>(0, (p, v) => v > p ? v : p);

    return Container(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 18),
      decoration: AppDecor.card(),
      child: Column(
        children: [
          _severityRow('Low', low, AppColors.sky, peak),
          const SizedBox(height: 14),
          _severityRow('Medium', medium, AppColors.amber, peak),
          const SizedBox(height: 14),
          _severityRow('High', high, AppColors.rose, peak),
        ],
      ),
    );
  }

  Widget _severityRow(String label, int count, Color color, int peak) {
    return Row(
      children: [
        SizedBox(
          width: 62,
          child: Text(
            label,
            style: AppText.body(
                size: 12.5, color: AppColors.ink, weight: FontWeight.w700),
          ),
        ),
        Expanded(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(AppRadius.pill),
            child: Container(
              height: 12,
              color: AppColors.borderSoft,
              child: FractionallySizedBox(
                alignment: Alignment.centerLeft,
                widthFactor: peak == 0 ? 0 : count / peak,
                child: Container(color: color),
              ),
            ),
          ),
        ),
        SizedBox(
          width: 34,
          child: Text(
            '$count',
            textAlign: TextAlign.right,
            style: AppText.heading(size: 13, color: color),
          ),
        ),
      ],
    );
  }

  Widget _emptyIncidents() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
      decoration: AppDecor.card(),
      child: Column(
        children: [
          const Icon(Icons.verified_rounded,
              color: AppColors.emerald, size: 34),
          const SizedBox(height: 10),
          Text(
            'No incidents recorded',
            style: AppText.heading(size: 14),
          ),
          const SizedBox(height: 4),
          Text(
            'All clear — no incident reports in the store yet.',
            textAlign: TextAlign.center,
            style: AppText.body(size: 12, color: AppColors.muted),
          ),
        ],
      ),
    );
  }
}

class _Kpi {
  final String label;
  final int value;
  final IconData icon;
  final Color color;
  const _Kpi(this.label, this.value, this.icon, this.color);
}

class _DayBucket {
  _DayBucket({required this.day, required this.visitors, required this.incidents});

  final DateTime day;
  final int visitors;
  final int incidents;

  int get total => visitors + incidents;

  static const List<String> _weekdays = [
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun',
  ];

  String get shortLabel => _weekdays[day.weekday - 1];
}
