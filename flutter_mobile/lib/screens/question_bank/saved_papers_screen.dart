import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';

import '../../services/api_service.dart';
import 'question_paper_generator_screen.dart';
import 'mcq_paper_generator_screen.dart';

class SavedPapersScreen extends StatefulWidget {
  final String? paperId;

  const SavedPapersScreen({super.key, this.paperId});

  @override
  State<SavedPapersScreen> createState() => _SavedPapersScreenState();
}

class _SavedPapersScreenState extends State<SavedPapersScreen> {
  List<dynamic> _papers = [];
  bool _isLoading = true;
  String? _error;
  String _search = '';
  String _selectedSubject = 'All';
  String _selectedType = 'All'; // All | Written | MCQ

  final TextEditingController _searchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _fetchPapers();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetchPapers() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final res = await ApiService.get('/api/generated-papers');
      if (!mounted) return;
      if (res is List) {
        setState(() {
          _papers = res;
          _isLoading = false;
        });
      } else if (res is Map && res['data'] is List) {
        setState(() {
          _papers = res['data'] as List;
          _isLoading = false;
        });
      } else {
        setState(() {
          _papers = [];
          _isLoading = false;
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Failed to load saved papers. Please try again.';
        _isLoading = false;
      });
    }
  }

  bool _isMcqPaper(Map<String, dynamic> paper) {
    final content = (paper['content'] ?? '').toString();
    return content.startsWith('<!--MCQ_DATA_V2-->');
  }

  void _openPaper(Map<String, dynamic> paper) {
    final id = (paper['id'] ?? '').toString();
    final isMcq = _isMcqPaper(paper);
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => isMcq
            ? McqPaperGeneratorScreen(paperId: id)
            : QuestionPaperGeneratorScreen(paperId: id),
      ),
    ).then((_) => _fetchPapers());
  }

  Future<void> _duplicatePaper(Map<String, dynamic> paper) async {
    try {
      final res = await ApiService.post('/api/generated-papers', {
        'examName': '${paper['examName'] ?? 'Untitled Paper'} (Copy)',
        'examClass': paper['examClass'] ?? '',
        'examSubject': paper['examSubject'] ?? '',
        'examDate': paper['examDate'] ?? '',
        'time': paper['time'] ?? '',
        'instructions': paper['instructions'] ?? '',
        'content': paper['content'] ?? '',
      });
      if (!mounted) return;
      if (res != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Paper duplicated successfully!', style: GoogleFonts.poppins()),
            backgroundColor: const Color(0xFF10B981),
            behavior: SnackBarBehavior.floating,
          ),
        );
        _fetchPapers();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to duplicate paper.', style: GoogleFonts.poppins()),
            backgroundColor: const Color(0xFFEF4444),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Error duplicating paper.', style: GoogleFonts.poppins()),
          backgroundColor: const Color(0xFFEF4444),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<void> _confirmDelete(Map<String, dynamic> paper) async {
    final id = (paper['id'] ?? '').toString();
    final name = (paper['examName'] ?? 'this paper').toString();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: Text(
          'Delete Saved Paper?',
          style: GoogleFonts.outfit(fontWeight: FontWeight.bold, color: const Color(0xFF0F172A)),
        ),
        content: Text(
          'Are you sure you want to permanently delete "$name"?',
          style: GoogleFonts.poppins(fontSize: 13.5, color: const Color(0xFF475569)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text('Cancel', style: GoogleFonts.poppins(color: const Color(0xFF64748B))),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFE11D48),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            child: Text('Delete', style: GoogleFonts.poppins(fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      final res = await ApiService.delete('/api/generated-papers/$id');
      if (!mounted) return;
      if (res != null) {
        setState(() {
          _papers.removeWhere((p) => (p['id'] ?? '').toString() == id);
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Paper deleted.', style: GoogleFonts.poppins()),
            backgroundColor: const Color(0xFF10B981),
            behavior: SnackBarBehavior.floating,
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Only Admin can delete papers.', style: GoogleFonts.poppins()),
            backgroundColor: const Color(0xFFEF4444),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Failed to delete paper.', style: GoogleFonts.poppins()),
          backgroundColor: const Color(0xFFEF4444),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  void _showNewPaperSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        bottom: true,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: const Color(0xFFE2E8F0),
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Create New Paper',
                style: GoogleFonts.outfit(
                  fontSize: 19,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 14),
              _newPaperTile(
                title: 'Question Paper Generator',
                subtitle: 'Board & descriptive exam papers with sections and AI',
                icon: Icons.description_rounded,
                color: const Color(0xFF2563EB),
                onTap: () {
                  Navigator.pop(ctx);
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => const QuestionPaperGeneratorScreen()),
                  ).then((_) => _fetchPapers());
                },
              ),
              const SizedBox(height: 10),
              _newPaperTile(
                title: 'MCQ Paper Generator',
                subtitle: 'Objective multiple-choice papers with dual columns',
                icon: Icons.list_alt_rounded,
                color: const Color(0xFF059669),
                onTap: () {
                  Navigator.pop(ctx);
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => const McqPaperGeneratorScreen()),
                  ).then((_) => _fetchPapers());
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _newPaperTile({
    required String title,
    required String subtitle,
    required IconData icon,
    required Color color,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: color.withOpacity(0.06),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: color.withOpacity(0.2)),
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: Colors.white, size: 22),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: GoogleFonts.outfit(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  Text(
                    subtitle,
                    style: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF64748B)),
                  ),
                ],
              ),
            ),
            Icon(Icons.chevron_right_rounded, color: color),
          ],
        ),
      ),
    );
  }

  String _formatDate(dynamic raw) {
    if (raw == null || raw.toString().trim().isEmpty) return '—';
    try {
      final dt = DateTime.parse(raw.toString()).toLocal();
      return DateFormat('dd MMM yyyy').format(dt);
    } catch (_) {
      return raw.toString();
    }
  }

  Color _subjectAccent(String subject) {
    final s = subject.toLowerCase();
    if (s.contains('math')) return const Color(0xFF2563EB);
    if (s.contains('phy')) return const Color(0xFF4F46E5);
    if (s.contains('chem')) return const Color(0xFFE11D48);
    if (s.contains('bio') || s.contains('sci')) return const Color(0xFF059669);
    if (s.contains('eng')) return const Color(0xFFD97706);
    if (s.contains('soc') || s.contains('hist')) return const Color(0xFF9333EA);
    if (s.contains('tel')) return const Color(0xFF0D9488);
    if (s.contains('hin')) return const Color(0xFFEA580C);
    return const Color(0xFF334155);
  }

  @override
  Widget build(BuildContext context) {
    final subjects = <String>{'All'};
    for (final p in _papers) {
      final sub = (p['examSubject'] ?? '').toString().trim();
      if (sub.isNotEmpty) subjects.add(sub);
    }
    final subjectList = subjects.toList()..sort((a, b) => a == 'All' ? -1 : b == 'All' ? 1 : a.compareTo(b));

    final filtered = _papers.where((raw) {
      final p = Map<String, dynamic>.from(raw as Map);
      final name = (p['examName'] ?? '').toString().toLowerCase();
      final subj = (p['examSubject'] ?? '').toString();
      final cls = (p['examClass'] ?? '').toString().toLowerCase();
      final q = _search.trim().toLowerCase();
      final matchesSearch = q.isEmpty || name.contains(q) || subj.toLowerCase().contains(q) || cls.contains(q);
      final matchesSubject = _selectedSubject == 'All' || subj == _selectedSubject;
      final isMcq = _isMcqPaper(p);
      final matchesType = _selectedType == 'All' ||
          (_selectedType == 'MCQ' && isMcq) ||
          (_selectedType == 'Written' && !isMcq);
      return matchesSearch && matchesSubject && matchesType;
    }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      appBar: AppBar(
        toolbarHeight: 62,
        backgroundColor: Colors.transparent,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        elevation: 0,
        foregroundColor: Colors.white,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Text(
          'Saved AI Papers',
          style: GoogleFonts.outfit(color: Colors.white, fontSize: 19, fontWeight: FontWeight.bold),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
            onPressed: _fetchPapers,
            tooltip: 'Refresh',
          ),
        ],
      ),
      floatingActionButton: SafeArea(
        bottom: true,
        child: FloatingActionButton.extended(
          onPressed: _showNewPaperSheet,
          backgroundColor: const Color(0xFF00114F),
          foregroundColor: Colors.white,
          icon: const Icon(Icons.add_rounded),
          label: Text('New Paper', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
        ),
      ),
      body: Column(
        children: [
          // Search & Filters Card
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
            child: Column(
              children: [
                TextField(
                  controller: _searchCtrl,
                  onChanged: (v) => setState(() => _search = v),
                  style: GoogleFonts.poppins(fontSize: 13.5),
                  decoration: InputDecoration(
                    hintText: 'Search by exam name, subject or class...',
                    hintStyle: GoogleFonts.poppins(color: const Color(0xFF94A3B8), fontSize: 12.5),
                    prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF64748B), size: 20),
                    suffixIcon: _search.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.close_rounded, size: 18),
                            onPressed: () {
                              _searchCtrl.clear();
                              setState(() => _search = '');
                            },
                          )
                        : null,
                    filled: true,
                    fillColor: const Color(0xFFF1F5F9),
                    contentPadding: const EdgeInsets.symmetric(vertical: 10, horizontal: 14),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                // Type filter pills
                Row(
                  children: [
                    for (final type in const ['All', 'Written', 'MCQ']) ...[
                      Expanded(
                        child: GestureDetector(
                          onTap: () => setState(() => _selectedType = type),
                          child: Container(
                            margin: EdgeInsets.only(right: type == 'MCQ' ? 0 : 8),
                            padding: const EdgeInsets.symmetric(vertical: 7),
                            decoration: BoxDecoration(
                              color: _selectedType == type ? const Color(0xFF00114F) : const Color(0xFFF1F5F9),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              type,
                              textAlign: TextAlign.center,
                              style: GoogleFonts.poppins(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: _selectedType == type ? Colors.white : const Color(0xFF475569),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                if (subjectList.length > 1) ...[
                  const SizedBox(height: 10),
                  SizedBox(
                    height: 32,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: subjectList.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 8),
                      itemBuilder: (_, idx) {
                        final subj = subjectList[idx];
                        final active = subj == _selectedSubject;
                        return GestureDetector(
                          onTap: () => setState(() => _selectedSubject = subj),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            decoration: BoxDecoration(
                              color: active ? const Color(0xFF4F46E5) : Colors.white,
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: active ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0),
                              ),
                            ),
                            child: Text(
                              subj,
                              style: GoogleFonts.poppins(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                                color: active ? Colors.white : const Color(0xFF475569),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ],
            ),
          ),
          const Divider(height: 1, color: Color(0xFFE2E8F0)),
          // Papers List
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)))
                : _error != null
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(Icons.error_outline_rounded, size: 54, color: Color(0xFFE11D48)),
                              const SizedBox(height: 12),
                              Text(_error!, textAlign: TextAlign.center, style: GoogleFonts.poppins(fontSize: 14)),
                              const SizedBox(height: 14),
                              ElevatedButton(
                                onPressed: _fetchPapers,
                                style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF00114F)),
                                child: const Text('Retry', style: TextStyle(color: Colors.white)),
                              ),
                            ],
                          ),
                        ),
                      )
                    : filtered.isEmpty
                        ? Center(
                            child: Padding(
                              padding: const EdgeInsets.all(28),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.all(18),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      shape: BoxShape.circle,
                                      boxShadow: [
                                        BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 16),
                                      ],
                                    ),
                                    child: const Icon(Icons.description_outlined, size: 52, color: Color(0xFF94A3B8)),
                                  ),
                                  const SizedBox(height: 14),
                                  Text(
                                    'No Saved Papers Found',
                                    style: GoogleFonts.outfit(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w700,
                                      color: const Color(0xFF1E293B),
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    'Tap "New Paper" to create and save a question paper.',
                                    textAlign: TextAlign.center,
                                    style: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF64748B)),
                                  ),
                                ],
                              ),
                            ),
                          )
                        : RefreshIndicator(
                            onRefresh: _fetchPapers,
                            color: const Color(0xFF00114F),
                            child: ListView.builder(
                              padding: EdgeInsets.fromLTRB(
                                16,
                                14,
                                16,
                                96 + MediaQuery.of(context).padding.bottom,
                              ),
                              itemCount: filtered.length,
                              itemBuilder: (_, idx) {
                                final paper = Map<String, dynamic>.from(filtered[idx] as Map);
                                return _buildPaperCard(paper);
                              },
                            ),
                          ),
          ),
        ],
      ),
    );
  }

  Widget _buildPaperCard(Map<String, dynamic> paper) {
    final name = (paper['examName'] ?? 'Untitled Paper').toString();
    final subject = (paper['examSubject'] ?? 'General').toString();
    final cls = (paper['examClass'] ?? '').toString();
    final time = (paper['time'] ?? '').toString();
    final examDate = (paper['examDate'] ?? paper['createdAt'] ?? '').toString();
    final isMcq = _isMcqPaper(paper);
    final accent = _subjectAccent(subject);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: accent.withOpacity(0.16)),
        boxShadow: [
          BoxShadow(
            color: accent.withOpacity(0.08),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: InkWell(
        onTap: () => _openPaper(paper),
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: accent.withOpacity(0.12),
                      borderRadius: BorderRadius.circular(13),
                    ),
                    child: Icon(
                      isMcq ? Icons.list_alt_rounded : Icons.description_rounded,
                      color: accent,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF0F172A),
                            height: 1.2,
                          ),
                        ),
                        const SizedBox(height: 5),
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          children: [
                            _tag(subject, accent),
                            if (cls.isNotEmpty) _tag(cls, const Color(0xFF475569)),
                            _tag(isMcq ? 'MCQ' : 'Written', isMcq ? const Color(0xFF059669) : const Color(0xFF2563EB)),
                          ],
                        ),
                      ],
                    ),
                  ),
                  PopupMenuButton<String>(
                    icon: const Icon(Icons.more_vert_rounded, color: Color(0xFF64748B), size: 20),
                    onSelected: (val) {
                      if (val == 'open') _openPaper(paper);
                      if (val == 'duplicate') _duplicatePaper(paper);
                      if (val == 'delete') _confirmDelete(paper);
                    },
                    itemBuilder: (_) => const [
                      PopupMenuItem(value: 'open', child: Text('Open / Edit')),
                      PopupMenuItem(value: 'duplicate', child: Text('Duplicate')),
                      PopupMenuItem(
                        value: 'delete',
                        child: Text('Delete', style: TextStyle(color: Color(0xFFE11D48))),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Divider(height: 1, color: Color(0xFFF1F5F9)),
              const SizedBox(height: 9),
              Row(
                children: [
                  const Icon(Icons.calendar_today_rounded, size: 13, color: Color(0xFF64748B)),
                  const SizedBox(width: 5),
                  Text(
                    _formatDate(examDate),
                    style: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF64748B)),
                  ),
                  if (time.isNotEmpty) ...[
                    const SizedBox(width: 14),
                    const Icon(Icons.schedule_rounded, size: 13, color: Color(0xFF64748B)),
                    const SizedBox(width: 4),
                    Text(
                      time.toLowerCase().contains('min') || time.toLowerCase().contains('hr') ? time : '$time mins',
                      style: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF64748B)),
                    ),
                  ],
                  const Spacer(),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: const Color(0xFF00114F),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      'Open',
                      style: GoogleFonts.poppins(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _tag(String label, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2.5),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        label,
        style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w600, color: color),
      ),
    );
  }
}
