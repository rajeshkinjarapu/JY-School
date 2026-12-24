import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/api_service.dart';
import '../widgets/custom_network_image.dart';
import 'create_announcement_screen.dart';

class AnnouncementsScreen extends StatefulWidget {
  const AnnouncementsScreen({super.key});

  @override
  State<AnnouncementsScreen> createState() => _AnnouncementsScreenState();
}

class _AnnouncementsScreenState extends State<AnnouncementsScreen> {
  List<dynamic> _all = [];
  List<dynamic> _filtered = [];
  bool _isLoading = true;
  String? _errorMessage;
  String? _userRole;

  String _activeFilter = 'ALL'; // ALL, HIGH, PUBLISHED, DRAFT, SCHEDULED
  String _searchQuery = '';

  bool get _isManagement =>
      _userRole == 'ADMIN' || _userRole == 'SUPER_ADMIN';

  @override
  void initState() {
    super.initState();
    _loadUserRole();
    _fetchAnnouncements();
  }

  Future<void> _loadUserRole() async {
    final prefs = await SharedPreferences.getInstance();
    final userStr = prefs.getString('user');
    if (userStr != null && mounted) {
      try {
        final userObj = jsonDecode(userStr);
        setState(() {
          _userRole = (userObj['role'] ?? '').toString().toUpperCase();
        });
      } catch (_) {}
    }
  }

  Future<void> _fetchAnnouncements() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    try {
      final res = await ApiService.getAnnouncements();
      if (!mounted) return;
      if (res['success'] == true) {
        final rawData = res['data'];
        List<dynamic> items = [];
        if (rawData is List) {
          items = rawData;
        } else if (rawData is Map && rawData['items'] is List) {
          items = rawData['items'] as List;
        }
        setState(() {
          _all = items;
          _applyFilters();
          _isLoading = false;
        });
      } else {
        setState(() {
          _errorMessage = res['message'] ?? 'Failed to load announcements';
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _errorMessage = 'Connection error. Please check internet and retry.';
          _isLoading = false;
        });
      }
    }
  }

  void _applyFilters() {
    List<dynamic> base = List.from(_all);
    if (_activeFilter == 'HIGH') {
      base = base
          .where((a) => (a['priority'] ?? 'NORMAL').toString() == 'HIGH')
          .toList();
    } else if (_activeFilter == 'PUBLISHED' ||
        _activeFilter == 'DRAFT' ||
        _activeFilter == 'SCHEDULED') {
      base = base
          .where((a) =>
              (a['status'] ?? 'PUBLISHED').toString().toUpperCase() ==
              _activeFilter)
          .toList();
    }

    if (_searchQuery.isNotEmpty) {
      final q = _searchQuery.toLowerCase();
      base = base.where((a) {
        return (a['title'] ?? '').toString().toLowerCase().contains(q) ||
            (a['content'] ?? '').toString().toLowerCase().contains(q) ||
            (a['targetClass'] ?? '').toString().toLowerCase().contains(q);
      }).toList();
    }

    _filtered = base;
  }

  String? _extractYouTubeId(String url) {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return null;
    final uri = Uri.tryParse(trimmed);
    if (uri == null) return null;
    final host = uri.host.toLowerCase();
    if (host.contains('youtu.be')) {
      return uri.pathSegments.isNotEmpty ? uri.pathSegments.first : null;
    }
    if (host.contains('youtube.com')) {
      final v = uri.queryParameters['v'];
      if (v != null && v.isNotEmpty) return v;
      final sIdx = uri.pathSegments.indexOf('shorts');
      if (sIdx != -1 && sIdx + 1 < uri.pathSegments.length) {
        return uri.pathSegments[sIdx + 1];
      }
      final eIdx = uri.pathSegments.indexOf('embed');
      if (eIdx != -1 && eIdx + 1 < uri.pathSegments.length) {
        return uri.pathSegments[eIdx + 1];
      }
    }
    return null;
  }

  String _getVideoUrl(dynamic ann) {
    final att = ann['attachments'];
    if (att is List && att.isNotEmpty) {
      for (final item in att) {
        final s = (item ?? '').toString().trim();
        if (_extractYouTubeId(s) != null) return s;
      }
    }
    return '';
  }

  Future<void> _openVideo(String url) async {
    final uri = Uri.tryParse(url.trim());
    if (uri != null) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  void _editAnnouncement(dynamic ann) async {
    final result = await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => CreateAnnouncementScreen(
          announcementData: Map<String, dynamic>.from(ann as Map),
        ),
      ),
    );
    if (result == true) _fetchAnnouncements();
  }

  void _togglePin(String id) async {
    final res = await ApiService.togglePinAnnouncement(id);
    if (!mounted) return;
    if (res['success'] == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Pin status updated'),
          backgroundColor: Color(0xFF5B21B6),
        ),
      );
      _fetchAnnouncements();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(res['message'] ?? 'Failed to update pin'),
          backgroundColor: const Color(0xFFE11D48),
        ),
      );
    }
  }

  void _deleteAnnouncement(String id) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Delete Announcement',
            style: GoogleFonts.outfit(fontWeight: FontWeight.bold)),
        content: Text('Are you sure you want to delete this announcement?',
            style: GoogleFonts.poppins(fontSize: 13.5)),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    final res = await ApiService.deleteAnnouncement(id);
    if (!mounted) return;
    if (res['success'] == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Announcement deleted'),
          backgroundColor: Color(0xFF059669),
        ),
      );
      _fetchAnnouncements();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(res['message'] ?? 'Failed to delete'),
          backgroundColor: const Color(0xFFE11D48),
        ),
      );
    }
  }

  Future<void> _markAsRead(String id) async {
    try {
      await ApiService.markAnnouncementRead(id);
      if (!mounted) return;
      setState(() {
        for (final a in _all) {
          if (a['id'] == id) a['hasRead'] = true;
        }
        _applyFilters();
      });
    } catch (_) {}
  }

  String _formatDate(String? dateStr) {
    if (dateStr == null || dateStr.isEmpty) return '';
    try {
      final dt = DateTime.parse(dateStr).toLocal();
      return DateFormat('dd MMM yyyy').format(dt);
    } catch (_) {
      return dateStr.length >= 10 ? dateStr.substring(0, 10) : dateStr;
    }
  }

  Color _priorityColor(String priority) {
    switch (priority) {
      case 'HIGH':
        return const Color(0xFFE11D48);
      case 'LOW':
        return const Color(0xFF64748B);
      default:
        return const Color(0xFF6D28D9);
    }
  }

  String _priorityLabel(String priority) {
    switch (priority) {
      case 'HIGH':
        return 'Urgent';
      case 'LOW':
        return 'General';
      default:
        return 'Normal';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      appBar: AppBar(
        elevation: 0,
        backgroundColor: const Color(0xFF00114F),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
        iconTheme: const IconThemeData(color: Colors.white),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Announcements',
              style: GoogleFonts.outfit(
                color: Colors.white,
                fontSize: 19,
                fontWeight: FontWeight.w800,
              ),
            ),
            Text(
              'Circulars, banners & alerts',
              style: GoogleFonts.poppins(
                color: Colors.white70,
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
            onPressed: _fetchAnnouncements,
          ),
        ],
      ),
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(child: _buildStats()),
          SliverToBoxAdapter(child: _buildSearchAndFilters()),
          if (_isLoading)
            const SliverFillRemaining(
              child: Center(
                child: CircularProgressIndicator(color: Color(0xFF5B21B6)),
              ),
            )
          else if (_errorMessage != null)
            SliverFillRemaining(child: _buildError())
          else if (_filtered.isEmpty)
            SliverFillRemaining(child: _buildEmpty())
          else
            SliverPadding(
              padding: const EdgeInsets.only(top: 6, bottom: 100),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, index) => _buildCard(_filtered[index]),
                  childCount: _filtered.length,
                ),
              ),
            ),
        ],
      ),
      floatingActionButton: _isManagement
          ? SafeArea(
              bottom: true,
              child: FloatingActionButton.extended(
                onPressed: () async {
                  final result = await Navigator.push(
                    context,
                    MaterialPageRoute(
                        builder: (_) => const CreateAnnouncementScreen()),
                  );
                  if (result == true) _fetchAnnouncements();
                },
                backgroundColor: const Color(0xFF5B21B6),
                icon: const Icon(Icons.add_rounded, color: Colors.white),
                label: Text(
                  'New Notice',
                  style: GoogleFonts.outfit(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            )
          : null,
    );
  }

  Widget _buildStats() {
    final total = _all.length;
    final urgent = _all
        .where((a) => (a['priority'] ?? '').toString().toUpperCase() == 'HIGH')
        .length;
    final published = _all
        .where((a) =>
            (a['status'] ?? 'PUBLISHED').toString().toUpperCase() ==
            'PUBLISHED')
        .length;

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
      child: Row(
        children: [
          _statBox('$total', 'Total', const Color(0xFF5B21B6)),
          const SizedBox(width: 10),
          _statBox('$published', 'Published', const Color(0xFF059669)),
          const SizedBox(width: 10),
          _statBox('$urgent', 'Urgent', const Color(0xFFE11D48)),
        ],
      ),
    );
  }

  Widget _statBox(String value, String label, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: GoogleFonts.outfit(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                color: color,
              ),
            ),
            Text(
              label,
              style: GoogleFonts.poppins(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF64748B),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSearchAndFilters() {
    final filters = [
      {'k': 'ALL', 'l': 'All'},
      {'k': 'HIGH', 'l': 'Urgent'},
      if (_isManagement) {'k': 'PUBLISHED', 'l': 'Published'},
      if (_isManagement) {'k': 'DRAFT', 'l': 'Draft'},
      if (_isManagement) {'k': 'SCHEDULED', 'l': 'Scheduled'},
    ];

    return Container(
      color: Colors.white,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
      child: Column(
        children: [
          TextField(
            onChanged: (v) => setState(() {
              _searchQuery = v;
              _applyFilters();
            }),
            decoration: InputDecoration(
              hintText: 'Search announcements...',
              hintStyle: GoogleFonts.poppins(
                color: const Color(0xFF94A3B8),
                fontSize: 13.5,
              ),
              prefixIcon: const Icon(Icons.search_rounded,
                  color: Color(0xFF94A3B8), size: 20),
              filled: true,
              fillColor: const Color(0xFFF4F7FC),
              contentPadding: const EdgeInsets.symmetric(vertical: 10),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
            ),
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: filters.map((f) {
                final active = _activeFilter == f['k'];
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: GestureDetector(
                    onTap: () => setState(() {
                      _activeFilter = f['k']!;
                      _applyFilters();
                    }),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 14, vertical: 7),
                      decoration: BoxDecoration(
                        color: active
                            ? const Color(0xFF5B21B6)
                            : const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        f['l']!,
                        style: GoogleFonts.outfit(
                          color: active
                              ? Colors.white
                              : const Color(0xFF475569),
                          fontWeight: FontWeight.w700,
                          fontSize: 12.5,
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCard(dynamic ann) {
    final isPinned = ann['isPinned'] == true;
    final hasRead = ann['hasRead'] == true;
    final priority = (ann['priority'] ?? 'NORMAL').toString().toUpperCase();
    final status = (ann['status'] ?? 'PUBLISHED').toString().toUpperCase();
    final pColor = _priorityColor(priority);
    final rawImg = (ann['image'] ?? '').toString().trim();
    final videoUrl = _getVideoUrl(ann);
    final ytId = videoUrl.isNotEmpty ? _extractYouTubeId(videoUrl) : null;
    final roles = (ann['targetRoles'] ?? '')
        .toString()
        .split(',')
        .map((r) => r.trim())
        .where((r) => r.isNotEmpty)
        .toList();

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      child: GestureDetector(
        onTap: () {
          if (!hasRead) _markAsRead(ann['id'].toString());
          _showDetailSheet(ann);
        },
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: isPinned
                  ? const Color(0xFFF59E0B)
                  : const Color(0xFFE2E8F0),
              width: isPinned ? 1.5 : 1,
            ),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withOpacity(0.04),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (rawImg.isNotEmpty && rawImg != 'null')
                ClipRRect(
                  borderRadius:
                      const BorderRadius.vertical(top: Radius.circular(19)),
                  child: AspectRatio(
                    aspectRatio: 1200 / 520,
                    child: CustomNetworkImage(
                      ApiService.getImageUrl(rawImg),
                      fit: BoxFit.cover,
                      width: double.infinity,
                    ),
                  ),
                )
              else if (ytId != null)
                GestureDetector(
                  onTap: () => _openVideo(videoUrl),
                  child: ClipRRect(
                    borderRadius:
                        const BorderRadius.vertical(top: Radius.circular(19)),
                    child: AspectRatio(
                      aspectRatio: 1200 / 520,
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          CustomNetworkImage(
                            'https://img.youtube.com/vi/$ytId/hqdefault.jpg',
                            fit: BoxFit.cover,
                          ),
                          Center(
                            child: Container(
                              width: 48,
                              height: 48,
                              decoration: BoxDecoration(
                                color: Colors.black.withOpacity(0.6),
                                shape: BoxShape.circle,
                                border:
                                    Border.all(color: Colors.white, width: 2),
                              ),
                              child: const Icon(Icons.play_arrow_rounded,
                                  color: Colors.white, size: 30),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (isPinned)
                          const Padding(
                            padding: EdgeInsets.only(right: 6, top: 2),
                            child: Icon(Icons.push_pin_rounded,
                                size: 15, color: Color(0xFFF59E0B)),
                          ),
                        Expanded(
                          child: Text(
                            (ann['title'] ?? '').toString(),
                            style: GoogleFonts.outfit(
                              fontSize: 15.5,
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF0F172A),
                            ),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (_isManagement)
                          PopupMenuButton<String>(
                            padding: EdgeInsets.zero,
                            icon: const Icon(Icons.more_vert_rounded,
                                size: 20, color: Color(0xFF64748B)),
                            onSelected: (v) {
                              if (v == 'pin') _togglePin(ann['id'].toString());
                              if (v == 'edit') _editAnnouncement(ann);
                              if (v == 'delete') {
                                _deleteAnnouncement(ann['id'].toString());
                              }
                            },
                            itemBuilder: (_) => [
                              PopupMenuItem(
                                value: 'pin',
                                child: Text(isPinned ? 'Unpin' : 'Pin to Top'),
                              ),
                              const PopupMenuItem(
                                value: 'edit',
                                child: Text('Edit'),
                              ),
                              const PopupMenuItem(
                                value: 'delete',
                                child: Text('Delete',
                                    style: TextStyle(color: Colors.red)),
                              ),
                            ],
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      (ann['content'] ?? '').toString(),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.poppins(
                        fontSize: 12.5,
                        color: const Color(0xFF475569),
                        height: 1.45,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        _pill(_priorityLabel(priority), pColor),
                        _pill(
                          status,
                          status == 'PUBLISHED'
                              ? const Color(0xFF059669)
                              : status == 'DRAFT'
                                  ? const Color(0xFFD97706)
                                  : const Color(0xFF7C3AED),
                        ),
                        if (ytId != null)
                          _pill('Video', const Color(0xFFE11D48)),
                        ...roles.take(3).map(
                              (r) => _pill(
                                r.replaceAll('_', ' '),
                                const Color(0xFF475569),
                              ),
                            ),
                        if (roles.length > 3)
                          _pill('+${roles.length - 3}', const Color(0xFF475569)),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        const Icon(Icons.access_time_rounded,
                            size: 13, color: Color(0xFF94A3B8)),
                        const SizedBox(width: 4),
                        Text(
                          _formatDate(ann['createdAt']?.toString()),
                          style: GoogleFonts.poppins(
                            fontSize: 11,
                            color: const Color(0xFF64748B),
                          ),
                        ),
                        if (ann['expiresAt'] != null &&
                            ann['expiresAt'].toString().isNotEmpty) ...[
                          const Spacer(),
                          Text(
                            'Exp: ${_formatDate(ann['expiresAt']?.toString())}',
                            style: GoogleFonts.poppins(
                              fontSize: 10.5,
                              color: const Color(0xFFE11D48),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _pill(String label, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        label,
        style: GoogleFonts.outfit(
          fontSize: 10,
          fontWeight: FontWeight.w800,
          color: color,
        ),
      ),
    );
  }

  void _showDetailSheet(dynamic ann) {
    final rawImg = (ann['image'] ?? '').toString().trim();
    final videoUrl = _getVideoUrl(ann);
    final ytId = videoUrl.isNotEmpty ? _extractYouTubeId(videoUrl) : null;
    final priority = (ann['priority'] ?? 'NORMAL').toString().toUpperCase();
    final pColor = _priorityColor(priority);

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => SafeArea(
        bottom: true,
        child: Container(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(context).size.height * 0.88,
          ),
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(18, 12, 18, 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: const Color(0xFFCBD5E1),
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                if (rawImg.isNotEmpty && rawImg != 'null')
                  Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: AspectRatio(
                        aspectRatio: 1200 / 520,
                        child: CustomNetworkImage(
                          ApiService.getImageUrl(rawImg),
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                  ),
                if (ytId != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: () => _openVideo(videoUrl),
                        icon: const Icon(Icons.play_arrow_rounded),
                        label: const Text('Watch Video on YouTube'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFE11D48),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                    ),
                  ),
                _pill(_priorityLabel(priority), pColor),
                const SizedBox(height: 8),
                Text(
                  (ann['title'] ?? '').toString(),
                  style: GoogleFonts.outfit(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Posted ${_formatDate(ann['createdAt']?.toString())}'
                  '${ann['targetClass'] != null && ann['targetClass'].toString().isNotEmpty ? ' • Class ${ann['targetClass']}' : ''}',
                  style: GoogleFonts.poppins(
                    fontSize: 11.5,
                    color: const Color(0xFF64748B),
                  ),
                ),
                const Divider(height: 24, color: Color(0xFFE2E8F0)),
                Text(
                  (ann['content'] ?? '').toString(),
                  style: GoogleFonts.poppins(
                    fontSize: 14,
                    color: const Color(0xFF334155),
                    height: 1.65,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildError() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline_rounded,
                size: 44, color: Color(0xFFE11D48)),
            const SizedBox(height: 12),
            Text(_errorMessage!, textAlign: TextAlign.center),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _fetchAnnouncements,
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEmpty() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(Icons.campaign_outlined,
              size: 48, color: Color(0xFF94A3B8)),
          const SizedBox(height: 12),
          Text(
            'No Announcements Found',
            style: GoogleFonts.outfit(
              fontSize: 17,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF334155),
            ),
          ),
        ],
      ),
    );
  }
}
