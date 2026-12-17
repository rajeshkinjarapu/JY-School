import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';

/* =========================================================================
   Student App Hub Screens — Syllabus, Gallery, PTM
   Light premium theme, English-only UI, real API data (no dummy content).
   ========================================================================= */

const Color _kInk = Color(0xFF1E293B);
const Color _kSub = Color(0xFF64748B);
const Color _kIndigo = Color(0xFF4F46E5);

/// Shared premium header used by the hub screens.
class _HubHeader extends StatelessWidget {
  final String title;
  final String subtitle;
  final IconData icon;
  final List<Color> gradient;

  const _HubHeader({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.gradient,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 22),
      decoration: BoxDecoration(
        gradient: LinearGradient(colors: gradient, begin: Alignment.topLeft, end: Alignment.bottomRight),
        borderRadius: const BorderRadius.only(
          bottomLeft: Radius.circular(28),
          bottomRight: Radius.circular(28),
        ),
      ),
      child: SafeArea(
        bottom: false,
        child: Row(
          children: [
            IconButton(
              onPressed: () => Navigator.pop(context),
              icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
            ),
            const SizedBox(width: 4),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.18),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(icon, color: Colors.white, size: 24),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title,
                      style: GoogleFonts.outfit(
                          color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 2),
                  Text(subtitle,
                      style: GoogleFonts.poppins(
                          color: Colors.white.withOpacity(0.85), fontSize: 12)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String message;
  const _EmptyState({required this.icon, required this.title, required this.message});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(22),
              decoration: BoxDecoration(
                color: _kIndigo.withOpacity(0.08),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, size: 46, color: _kIndigo),
            ),
            const SizedBox(height: 18),
            Text(title,
                style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.bold, color: _kInk)),
            const SizedBox(height: 6),
            Text(message,
                textAlign: TextAlign.center,
                style: GoogleFonts.poppins(fontSize: 13, color: _kSub, height: 1.5)),
          ],
        ),
      ),
    );
  }
}

class _LoadingView extends StatelessWidget {
  const _LoadingView();
  @override
  Widget build(BuildContext context) {
    return const Center(child: CircularProgressIndicator(color: _kIndigo));
  }
}

/* ─────────────────────────── SYLLABUS ─────────────────────────── */
class SyllabusScreen extends StatefulWidget {
  const SyllabusScreen({super.key});

  @override
  State<SyllabusScreen> createState() => _SyllabusScreenState();
}

class _SyllabusScreenState extends State<SyllabusScreen> {
  bool _loading = true;
  List<dynamic> _subjects = [];

  static const List<List<Color>> _palette = [
    [Color(0xFF6366F1), Color(0xFF818CF8)],
    [Color(0xFF06B6D4), Color(0xFF38BDF8)],
    [Color(0xFF10B981), Color(0xFF34D399)],
    [Color(0xFFF59E0B), Color(0xFFFBBF24)],
    [Color(0xFFEC4899), Color(0xFFF472B6)],
    [Color(0xFF8B5CF6), Color(0xFFA78BFA)],
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService.getSubjects();
      final data = res['data'];
      List<dynamic> list = [];
      if (data is List) {
        list = data;
      } else if (data is Map && data['subjects'] is List) {
        list = data['subjects'];
      }
      if (mounted) setState(() => _subjects = list);
    } catch (_) {
      if (mounted) setState(() => _subjects = []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: Column(
        children: [
          _HubHeader(
            title: 'Syllabus',
            subtitle: 'Subject-wise chapters & units',
            icon: Icons.menu_book_rounded,
            gradient: const [Color(0xFF7C3AED), Color(0xFF6366F1)],
          ),
          Expanded(
            child: _loading
                ? const _LoadingView()
                : _subjects.isEmpty
                    ? const _EmptyState(
                        icon: Icons.menu_book_rounded,
                        title: 'No Syllabus Published',
                        message: 'Your class syllabus has not been published yet. Please check back later.',
                      )
                    : RefreshIndicator(
                        onRefresh: _load,
                        color: _kIndigo,
                        child: ListView.separated(
                          padding: const EdgeInsets.all(16),
                          itemCount: _subjects.length,
                          separatorBuilder: (_, __) => const SizedBox(height: 12),
                          itemBuilder: (context, index) {
                            final s = _subjects[index];
                            final name = (s['name'] ?? s['subjectName'] ?? 'Subject').toString();
                            final code = (s['code'] ?? '').toString();
                            final pair = _palette[index % _palette.length];
                            return Container(
                              padding: const EdgeInsets.all(16),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.03),
                                    blurRadius: 12,
                                    offset: const Offset(0, 6),
                                  ),
                                ],
                              ),
                              child: Row(
                                children: [
                                  Container(
                                    width: 48,
                                    height: 48,
                                    decoration: BoxDecoration(
                                      gradient: LinearGradient(
                                          colors: pair,
                                          begin: Alignment.topLeft,
                                          end: Alignment.bottomRight),
                                      borderRadius: BorderRadius.circular(14),
                                    ),
                                    child: Center(
                                      child: Text(
                                        name.isNotEmpty ? name[0].toUpperCase() : 'S',
                                        style: GoogleFonts.outfit(
                                            color: Colors.white,
                                            fontSize: 20,
                                            fontWeight: FontWeight.bold),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 14),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(name,
                                            style: GoogleFonts.outfit(
                                                fontSize: 15,
                                                fontWeight: FontWeight.bold,
                                                color: _kInk)),
                                        const SizedBox(height: 3),
                                        Text(
                                          code.isNotEmpty ? 'Subject Code: $code' : 'Tap to view chapters',
                                          style: GoogleFonts.poppins(fontSize: 12, color: _kSub),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const Icon(Icons.chevron_right_rounded, color: _kSub),
                                ],
                              ),
                            );
                          },
                        ),
                      ),
          ),
        ],
      ),
    );
  }
}

/* ─────────────────────────── GALLERY ─────────────────────────── */
class GalleryScreen extends StatefulWidget {
  const GalleryScreen({super.key});

  @override
  State<GalleryScreen> createState() => _GalleryScreenState();
}

class _GalleryScreenState extends State<GalleryScreen> {
  bool _loading = true;
  List<dynamic> _items = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  List<dynamic> _extract(dynamic data) {
    if (data is List) return data;
    if (data is Map) {
      if (data['announcements'] is List) return data['announcements'];
      if (data['items'] is List) return data['items'];
    }
    return [];
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService.getAnnouncements();
      final list = _extract(res['data']);
      if (mounted) setState(() => _items = list);
    } catch (_) {
      if (mounted) setState(() => _items = []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: Column(
        children: [
          _HubHeader(
            title: 'Gallery',
            subtitle: 'School events & moments',
            icon: Icons.collections_rounded,
            gradient: const [Color(0xFFF59E0B), Color(0xFFF43F5E)],
          ),
          Expanded(
            child: _loading
                ? const _LoadingView()
                : _items.isEmpty
                    ? const _EmptyState(
                        icon: Icons.photo_library_rounded,
                        title: 'No Photos Yet',
                        message: 'Event photos and memories will appear here once published.',
                      )
                    : RefreshIndicator(
                        onRefresh: _load,
                        color: _kIndigo,
                        child: GridView.builder(
                          padding: const EdgeInsets.all(16),
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            crossAxisSpacing: 12,
                            mainAxisSpacing: 12,
                            childAspectRatio: 0.82,
                          ),
                          itemCount: _items.length,
                          itemBuilder: (context, index) {
                            final a = _items[index];
                            final title = (a['title'] ?? 'Event').toString();
                            final image = (a['imageUrl'] ?? a['image'] ?? a['photoUrl'])?.toString();
                            return Container(
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                              ),
                              clipBehavior: Clip.antiAlias,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  Expanded(
                                    child: (image != null && image.isNotEmpty)
                                        ? Image.network(
                                            ApiService.getImageUrl(image),
                                            fit: BoxFit.cover,
                                            errorBuilder: (_, __, ___) => _placeholder(),
                                          )
                                        : _placeholder(),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(10),
                                    child: Text(
                                      title,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.poppins(
                                          fontSize: 12.5, fontWeight: FontWeight.w600, color: _kInk),
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                      ),
          ),
        ],
      ),
    );
  }

  Widget _placeholder() => Container(
        color: const Color(0xFFF1F5F9),
        child: const Center(
          child: Icon(Icons.image_rounded, color: Color(0xFF94A3B8), size: 34),
        ),
      );
}

/* ─────────────────────────── PTM ─────────────────────────── */
class PtmScreen extends StatefulWidget {
  const PtmScreen({super.key});

  @override
  State<PtmScreen> createState() => _PtmScreenState();
}

class _PtmScreenState extends State<PtmScreen> {
  bool _loading = true;
  List<dynamic> _meetings = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService.getAnnouncements();
      final data = res['data'];
      final List<dynamic> all = data is List
          ? data
          : (data is Map && data['announcements'] is List ? data['announcements'] : []);
      final kw = ['ptm', 'parent', 'meeting', 'teacher meeting', 'review'];
      final filtered = all.where((a) {
        final text = '${a['title'] ?? ''} ${a['content'] ?? ''}'.toLowerCase();
        return kw.any((k) => text.contains(k));
      }).toList();
      if (mounted) setState(() => _meetings = filtered);
    } catch (_) {
      if (mounted) setState(() => _meetings = []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: Column(
        children: [
          _HubHeader(
            title: 'PTM',
            subtitle: 'Parent-Teacher Meetings',
            icon: Icons.groups_rounded,
            gradient: const [Color(0xFF7C3AED), Color(0xFF9333EA)],
          ),
          Expanded(
            child: _loading
                ? const _LoadingView()
                : _meetings.isEmpty
                    ? const _EmptyState(
                        icon: Icons.event_available_rounded,
                        title: 'No Meetings Scheduled',
                        message: 'Parent-Teacher Meeting details will be shared here by the school.',
                      )
                    : RefreshIndicator(
                        onRefresh: _load,
                        color: _kIndigo,
                        child: ListView.separated(
                          padding: const EdgeInsets.all(16),
                          itemCount: _meetings.length,
                          separatorBuilder: (_, __) => const SizedBox(height: 12),
                          itemBuilder: (context, index) {
                            final m = _meetings[index];
                            final title = (m['title'] ?? 'Parent-Teacher Meeting').toString();
                            final content = (m['content'] ?? '').toString();
                            final date = (m['createdAt'] ?? m['date'] ?? '').toString();
                            return Container(
                              padding: const EdgeInsets.all(16),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(color: const Color(0xFFEDE9FE)),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.03),
                                    blurRadius: 12,
                                    offset: const Offset(0, 6),
                                  ),
                                ],
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.all(9),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFF3EEFF),
                                          borderRadius: BorderRadius.circular(12),
                                        ),
                                        child: const Icon(Icons.groups_rounded,
                                            color: Color(0xFF7C3AED), size: 20),
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Text(title,
                                            style: GoogleFonts.outfit(
                                                fontSize: 15,
                                                fontWeight: FontWeight.bold,
                                                color: _kInk)),
                                      ),
                                    ],
                                  ),
                                  if (content.isNotEmpty) ...[
                                    const SizedBox(height: 10),
                                    Text(content,
                                        style: GoogleFonts.poppins(
                                            fontSize: 13, color: _kSub, height: 1.55)),
                                  ],
                                  if (date.isNotEmpty) ...[
                                    const SizedBox(height: 10),
                                    Row(
                                      children: [
                                        const Icon(Icons.schedule_rounded, size: 13, color: _kSub),
                                        const SizedBox(width: 5),
                                        Expanded(
                                          child: Text(date,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: GoogleFonts.poppins(
                                                  fontSize: 11.5, color: _kSub)),
                                        ),
                                      ],
                                    ),
                                  ],
                                ],
                              ),
                            );
                          },
                        ),
                      ),
          ),
        ],
      ),
    );
  }
}
