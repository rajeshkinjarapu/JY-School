import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';

class ExamStreamMeta {
  final String key;
  final String label;
  final String subtitle;
  final Color accentColor;
  final Color bgColor;
  final Color borderColor;
  final IconData icon;

  const ExamStreamMeta({
    required this.key,
    required this.label,
    required this.subtitle,
    required this.accentColor,
    required this.bgColor,
    required this.borderColor,
    required this.icon,
  });
}

const List<ExamStreamMeta> kExamStreams = [
  ExamStreamMeta(
    key: 'JEE',
    label: 'JEE Exams',
    subtitle: 'IIT-JEE & Ranks',
    accentColor: Color(0xFFD97706),
    bgColor: Color(0xFFFFF8EB),
    borderColor: Color(0xFFFDE68A),
    icon: Icons.star,
  ),
  ExamStreamMeta(
    key: 'BOARD_OBJECTIVE',
    label: 'Board Objective',
    subtitle: 'Objective / OMR',
    accentColor: Color(0xFF2563EB),
    bgColor: Color(0xFFEFF6FF),
    borderColor: Color(0xFFBFDBFE),
    icon: Icons.fact_check_rounded,
  ),
  ExamStreamMeta(
    key: 'NAVODAYA',
    label: 'Navodaya Model',
    subtitle: '3-Section JNVST',
    accentColor: Color(0xFF0891B2),
    bgColor: Color(0xFFECFEFF),
    borderColor: Color(0xFFA5F3FC),
    icon: Icons.school_rounded,
  ),
  ExamStreamMeta(
    key: 'FA',
    label: 'Formative Assessment',
    subtitle: 'FA-1 to FA-4',
    accentColor: Color(0xFF059669),
    bgColor: Color(0xFFECFDF5),
    borderColor: Color(0xFFA7F3D0),
    icon: Icons.assignment_turned_in_rounded,
  ),
  ExamStreamMeta(
    key: 'SA',
    label: 'Summative Assessment',
    subtitle: 'SA-1 & SA-2',
    accentColor: Color(0xFF5B21B6),
    bgColor: Color(0xFFF5F3FF),
    borderColor: Color(0xFFDDD6FE),
    icon: Icons.workspace_premium_rounded,
  ),
];

const Set<String> _kBuiltinTemplateNames = {
  'jee / iit–neet competitive model',
  'jee / iit-neet competitive model',
  'jee main / competitive exam',
  'jee exams',
  'board objective assessment',
  'board objective exam',
  'board objective',
  'navodaya model examination',
  'navodaya model',
  'formative assessment (fa)',
  'formative assessment',
  'summative assessment (sa)',
  'summative assessment',
};

// Shared in-memory cache of custom exam templates loaded from /api/exams/templates
List<Map<String, dynamic>> _cachedCustomTemplates = [];
final Map<String, Map<String, dynamic>> _customTemplateById = {};

Future<List<Map<String, dynamic>>> fetchCustomExamTemplates() async {
  try {
    final res = await ApiService.get('/api/exams/templates');
    List<dynamic> rawList = [];
    if (res is List) {
      rawList = res;
    } else if (res is Map && res['data'] is List) {
      rawList = res['data'] as List;
    }
    final customs = <Map<String, dynamic>>[];
    _customTemplateById.clear();
    for (final item in rawList) {
      if (item is Map) {
        final map = Map<String, dynamic>.from(item);
        final name = (map['name'] ?? '').toString().trim().toLowerCase();
        final id = (map['id'] ?? '').toString().trim();
        if (name.isNotEmpty && id.isNotEmpty && !_kBuiltinTemplateNames.contains(name)) {
          customs.add(map);
          _customTemplateById[id] = map;
        }
      }
    }
    _cachedCustomTemplates = customs;
    return customs;
  } catch (_) {
    return _cachedCustomTemplates;
  }
}

String resolveExamStreamCategory(dynamic ex) {
  final tplId = (ex?['templateId'] ?? '').toString().trim();
  if (tplId.isNotEmpty && _customTemplateById.containsKey(tplId)) {
    return 'TPL:$tplId';
  }
  final raw = (ex?['category'] ?? '').toString().trim().toUpperCase();
  if (raw == 'JEE' ||
      raw == 'BOARD_OBJECTIVE' ||
      raw == 'NAVODAYA' ||
      raw == 'FA' ||
      raw == 'SA') {
    return raw;
  }
  final name = (ex?['name'] ?? ex?['title'] ?? '').toString().toUpperCase();
  if (name.contains('JEE')) return 'JEE';
  if (name.contains('NAVODAYA')) return 'NAVODAYA';
  if (name.contains('BOARD') || name.contains('OBJECTIVE')) return 'BOARD_OBJECTIVE';
  if (RegExp(r'\bSA[-\s]?\d|\bSUMMATIVE').hasMatch(name)) return 'SA';
  return 'FA';
}

List<dynamic> filterExamsByStream(List<dynamic> exams, String? streamKey) {
  if (streamKey == null || streamKey.isEmpty) return exams;
  if (streamKey.startsWith('TPL:')) {
    final tplId = streamKey.substring(4);
    return exams.where((e) => (e?['templateId'] ?? '').toString().trim() == tplId).toList();
  }
  return exams.where((e) {
    final tplId = (e?['templateId'] ?? '').toString().trim();
    if (tplId.isNotEmpty && _customTemplateById.containsKey(tplId)) {
      return false; // Shown under its own custom template card
    }
    return resolveExamStreamCategory(e) == streamKey;
  }).toList();
}

ExamStreamMeta getStreamMeta(String key) {
  if (key.startsWith('TPL:')) {
    final tplId = key.substring(4);
    final tpl = _customTemplateById[tplId];
    final tplName = (tpl?['name'] ?? 'Custom Template').toString();
    return ExamStreamMeta(
      key: key,
      label: tplName,
      subtitle: 'Custom Template',
      accentColor: const Color(0xFFE11D48),
      bgColor: const Color(0xFFFFF1F2),
      borderColor: const Color(0xFFFECDD3),
      icon: Icons.star,
    );
  }
  return kExamStreams.firstWhere(
    (s) => s.key == key,
    orElse: () => kExamStreams.last,
  );
}

class ExamStreamSelectorGrid extends StatefulWidget {
  final List<dynamic> exams;
  final ValueChanged<String> onSelectStream;
  final String title;
  final String subtitle;

  const ExamStreamSelectorGrid({
    super.key,
    required this.exams,
    required this.onSelectStream,
    this.title = 'Select Exam Stream',
    this.subtitle = 'Choose an exam template category to continue',
  });

  @override
  State<ExamStreamSelectorGrid> createState() => _ExamStreamSelectorGridState();
}

class _ExamStreamSelectorGridState extends State<ExamStreamSelectorGrid> {
  List<Map<String, dynamic>> _customTemplates = [];

  @override
  void initState() {
    super.initState();
    _customTemplates = List<Map<String, dynamic>>.from(_cachedCustomTemplates);
    _loadTemplates();
  }

  Future<void> _loadTemplates() async {
    final customs = await fetchCustomExamTemplates();
    if (mounted) {
      setState(() {
        _customTemplates = customs;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final allStreams = <ExamStreamMeta>[
      ...kExamStreams,
      ..._customTemplates.map((tpl) {
        final id = (tpl['id'] ?? '').toString();
        final name = (tpl['name'] ?? 'Custom Template').toString();
        return ExamStreamMeta(
          key: 'TPL:$id',
          label: name,
          subtitle: 'Custom Template',
          accentColor: const Color(0xFFE11D48),
          bgColor: const Color(0xFFFFF1F2),
          borderColor: const Color(0xFFFECDD3),
          icon: Icons.star,
        );
      }),
    ];

    return SafeArea(
      bottom: true,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.title,
              style: GoogleFonts.outfit(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: const Color(0xFF1E1B4B),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              widget.subtitle,
              style: GoogleFonts.poppins(
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: const Color(0xFF64748B),
              ),
            ),
            const SizedBox(height: 16),
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: allStreams.length,
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                childAspectRatio: 1.22,
              ),
              itemBuilder: (context, index) {
                final stream = allStreams[index];
                final count = filterExamsByStream(widget.exams, stream.key).length;
                return InkWell(
                  borderRadius: BorderRadius.circular(20),
                  onTap: () => widget.onSelectStream(stream.key),
                  child: Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: stream.borderColor, width: 1.4),
                      boxShadow: [
                        BoxShadow(
                          color: stream.accentColor.withOpacity(0.08),
                          blurRadius: 14,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          height: 5,
                          decoration: BoxDecoration(
                            color: stream.accentColor,
                            borderRadius: const BorderRadius.only(
                              topLeft: Radius.circular(18),
                              topRight: Radius.circular(18),
                            ),
                          ),
                        ),
                        Expanded(
                          child: Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: stream.bgColor.withOpacity(0.55),
                              borderRadius: const BorderRadius.only(
                                bottomLeft: Radius.circular(18),
                                bottomRight: Radius.circular(18),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Container(
                                      width: 36,
                                      height: 36,
                                      decoration: BoxDecoration(
                                        color: stream.accentColor,
                                        borderRadius: BorderRadius.circular(11),
                                      ),
                                      child: Icon(stream.icon, color: Colors.white, size: 19),
                                    ),
                                    Text(
                                      '$count',
                                      style: GoogleFonts.outfit(
                                        fontSize: 22,
                                        fontWeight: FontWeight.w800,
                                        color: const Color(0xFF1E1B4B),
                                      ),
                                    ),
                                  ],
                                ),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      stream.label,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.outfit(
                                        fontSize: 13.5,
                                        fontWeight: FontWeight.w800,
                                        color: const Color(0xFF1E1B4B),
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '$count ${count == 1 ? 'Exam' : 'Exams'} • ${stream.subtitle}',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.poppins(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w600,
                                        color: const Color(0xFF64748B),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class ExamStreamDrillHeader extends StatelessWidget {
  final String category;
  final int examCount;
  final VoidCallback onBack;

  const ExamStreamDrillHeader({
    super.key,
    required this.category,
    required this.examCount,
    required this.onBack,
  });

  @override
  Widget build(BuildContext context) {
    final meta = getStreamMeta(category);
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 4),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: meta.borderColor),
        boxShadow: [
          BoxShadow(
            color: meta.accentColor.withOpacity(0.06),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          InkWell(
            onTap: onBack,
            borderRadius: BorderRadius.circular(10),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: const Color(0xFFF2EDFF),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.arrow_back, size: 15, color: Color(0xFF5B21B6)),
                  const SizedBox(width: 4),
                  Text(
                    'Change Type',
                    style: GoogleFonts.outfit(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF5B21B6),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 8),
          Flexible(
            child: Align(
              alignment: Alignment.centerRight,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: meta.bgColor,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: meta.borderColor),
                ),
                child: Text(
                  '${meta.label} ($examCount)',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: meta.accentColor,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
