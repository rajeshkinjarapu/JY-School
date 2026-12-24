import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import '../services/api_service.dart';
import '../widgets/custom_network_image.dart';

class CreateAnnouncementScreen extends StatefulWidget {
  final Map<String, dynamic>? announcementData;
  const CreateAnnouncementScreen({super.key, this.announcementData});

  @override
  State<CreateAnnouncementScreen> createState() =>
      _CreateAnnouncementScreenState();
}

class _CreateAnnouncementScreenState extends State<CreateAnnouncementScreen> {
  static const List<Map<String, String>> _targetApps = [
    {'value': 'STUDENT', 'label': 'Student App'},
    {'value': 'TEACHER', 'label': 'Teacher App'},
    {'value': 'ADMIN', 'label': 'Admin App'},
    {'value': 'SUPER_ADMIN', 'label': 'Super Admin'},
    {'value': 'ACCOUNTANT', 'label': 'Accountant'},
    {'value': 'SECURITY', 'label': 'Security App'},
    {'value': 'FRONT_OFFICE', 'label': 'Front Office'},
  ];

  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _contentController = TextEditingController();
  final _videoUrlController = TextEditingController();
  final _targetClassController = TextEditingController();
  final ImagePicker _picker = ImagePicker();

  String _priority = 'NORMAL';
  String _status = 'PUBLISHED';
  String _image = '';
  Set<String> _selectedRoles = {'STUDENT', 'TEACHER'};
  DateTime? _expiresAt;
  DateTime? _scheduledAt;
  bool _sendNotification = true;
  bool _isLoading = false;

  bool get _isEditing => widget.announcementData != null;

  @override
  void initState() {
    super.initState();
    final ann = widget.announcementData;
    if (ann != null) {
      _titleController.text = (ann['title'] ?? '').toString();
      _contentController.text = (ann['content'] ?? '').toString();
      _priority = (ann['priority'] ?? 'NORMAL').toString().toUpperCase();
      if (!['HIGH', 'NORMAL', 'LOW'].contains(_priority)) _priority = 'NORMAL';
      _status = (ann['status'] ?? 'PUBLISHED').toString().toUpperCase();
      if (!['PUBLISHED', 'DRAFT', 'SCHEDULED'].contains(_status)) {
        _status = 'PUBLISHED';
      }
      _image = (ann['image'] ?? '').toString().trim();
      _targetClassController.text = (ann['targetClass'] ?? '').toString();

      final rawAtt = ann['attachments'];
      if (rawAtt is List && rawAtt.isNotEmpty) {
        _videoUrlController.text = (rawAtt.first ?? '').toString();
      }

      final rawRoles = ann['targetRoles'];
      if (rawRoles is String && rawRoles.trim().isNotEmpty) {
        final parsed = rawRoles
            .split(',')
            .map((e) => e.trim().toUpperCase())
            .where((e) => e.isNotEmpty)
            .toSet();
        if (parsed.contains('ALL')) {
          _selectedRoles = _targetApps.map((a) => a['value']!).toSet();
        } else {
          _selectedRoles = parsed;
        }
      } else if (rawRoles is List) {
        _selectedRoles = rawRoles
            .map((e) => e.toString().trim().toUpperCase())
            .where((e) => e.isNotEmpty)
            .toSet();
      }

      if (ann['expiresAt'] != null && ann['expiresAt'].toString().isNotEmpty) {
        _expiresAt = DateTime.tryParse(ann['expiresAt'].toString())?.toLocal();
      }
      if (ann['scheduledAt'] != null &&
          ann['scheduledAt'].toString().isNotEmpty) {
        _scheduledAt =
            DateTime.tryParse(ann['scheduledAt'].toString())?.toLocal();
      }
    }
  }

  @override
  void dispose() {
    _titleController.dispose();
    _contentController.dispose();
    _videoUrlController.dispose();
    _targetClassController.dispose();
    super.dispose();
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

  Future<void> _pickBannerImage() async {
    try {
      final picked = await _picker.pickImage(
        source: ImageSource.gallery,
        maxWidth: 1200,
        imageQuality: 80,
      );
      if (picked == null) return;
      final bytes = await picked.readAsBytes();
      if (!mounted) return;
      final ext = picked.path.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
      setState(() {
        _image = 'data:image/$ext;base64,${base64Encode(bytes)}';
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Failed to pick image: $e'),
          backgroundColor: const Color(0xFFE11D48),
        ),
      );
    }
  }

  Future<void> _pickDateTime({required bool isExpiry}) async {
    final initial = (isExpiry ? _expiresAt : _scheduledAt) ??
        DateTime.now().add(Duration(days: isExpiry ? 7 : 0, hours: 1));
    final date = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(2024),
      lastDate: DateTime(2035),
    );
    if (date == null || !mounted) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(initial),
    );
    if (time == null || !mounted) return;
    final combined =
        DateTime(date.year, date.month, date.day, time.hour, time.minute);
    setState(() {
      if (isExpiry) {
        _expiresAt = combined;
      } else {
        _scheduledAt = combined;
      }
    });
  }

  Future<void> _submitAnnouncement() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedRoles.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please select at least one target app'),
          backgroundColor: Color(0xFFE11D48),
        ),
      );
      return;
    }

    setState(() => _isLoading = true);

    final videoUrl = _videoUrlController.text.trim();
    final targetClass = _targetClassController.text.trim();

    final payload = <String, dynamic>{
      'title': _titleController.text.trim(),
      'content': _contentController.text.trim(),
      'priority': _priority,
      'status': _status,
      'targetRoles': _selectedRoles.toList(),
      'targetClass': targetClass.isNotEmpty ? targetClass : null,
      'image': _image,
      'attachments': videoUrl.isNotEmpty ? [videoUrl] : [],
      'expiresAt': _expiresAt?.toUtc().toIso8601String(),
      'scheduledAt':
          _status == 'SCHEDULED' ? _scheduledAt?.toUtc().toIso8601String() : null,
      if (!_isEditing) 'sendNotification': _sendNotification,
    };

    final res = _isEditing
        ? await ApiService.updateAnnouncement(
            widget.announcementData!['id'].toString(), payload)
        : await ApiService.createAnnouncement(payload);

    if (!mounted) return;
    setState(() => _isLoading = false);

    if (res['success'] == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(_isEditing
              ? 'Announcement updated!'
              : 'Announcement published!'),
          backgroundColor: const Color(0xFF059669),
        ),
      );
      Navigator.pop(context, true);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(res['message'] ?? 'Failed to save announcement'),
          backgroundColor: const Color(0xFFE11D48),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final allSelected =
        _targetApps.every((a) => _selectedRoles.contains(a['value']));
    final ytId = _extractYouTubeId(_videoUrlController.text);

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
        leading: const BackButton(color: Colors.white),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _isEditing ? 'Edit Announcement' : 'New Announcement',
              style: GoogleFonts.outfit(
                color: Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.w800,
              ),
            ),
            Text(
              'Banner, video & app targeting',
              style: GoogleFonts.poppins(
                color: Colors.white70,
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 1. Title & Content Card
              _sectionCard(
                title: 'Announcement Content',
                icon: Icons.edit_rounded,
                child: Column(
                  children: [
                    TextFormField(
                      controller: _titleController,
                      decoration: _inputDeco('Title *', 'e.g. Annual Sports Day 2026'),
                      style: GoogleFonts.outfit(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w600,
                        color: const Color(0xFF0F172A),
                      ),
                      validator: (v) =>
                          v == null || v.trim().isEmpty ? 'Title is required' : null,
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _contentController,
                      maxLines: 4,
                      decoration: _inputDeco(
                        'Detailed Message *',
                        'Write full announcement details here...',
                      ),
                      style: GoogleFonts.poppins(
                        fontSize: 13.5,
                        color: const Color(0xFF1E293B),
                      ),
                      validator: (v) => v == null || v.trim().isEmpty
                          ? 'Detailed message is required'
                          : null,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // 2. Banner Image Card (1200 x 520 px)
              _sectionCard(
                title: 'Home Banner Image (Optional)',
                icon: Icons.image_rounded,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: AspectRatio(
                        aspectRatio: 1200 / 520,
                        child: _image.isNotEmpty
                            ? Stack(
                                fit: StackFit.expand,
                                children: [
                                  CustomNetworkImage(
                                    ApiService.getImageUrl(_image),
                                    fit: BoxFit.cover,
                                    errorBuilder: (_, __, ___) => Container(
                                      color: const Color(0xFFF1F5F9),
                                      child: const Center(
                                        child: Icon(Icons.broken_image_rounded,
                                            color: Color(0xFF94A3B8), size: 32),
                                      ),
                                    ),
                                  ),
                                  Positioned(
                                    top: 8,
                                    right: 8,
                                    child: GestureDetector(
                                      onTap: () => setState(() => _image = ''),
                                      child: Container(
                                        padding: const EdgeInsets.all(6),
                                        decoration: const BoxDecoration(
                                          color: Colors.black87,
                                          shape: BoxShape.circle,
                                        ),
                                        child: const Icon(Icons.close_rounded,
                                            color: Colors.white, size: 16),
                                      ),
                                    ),
                                  ),
                                ],
                              )
                            : Container(
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF8FAFC),
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: const Color(0xFFCBD5E1),
                                    width: 1.2,
                                  ),
                                ),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Icon(Icons.add_photo_alternate_rounded,
                                        color: Color(0xFF6366F1), size: 30),
                                    const SizedBox(height: 6),
                                    Text(
                                      '1200 × 520 px Banner',
                                      style: GoogleFonts.outfit(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 13.5,
                                        color: const Color(0xFF334155),
                                      ),
                                    ),
                                    Text(
                                      'Exact app home banner aspect ratio (2.3 : 1)',
                                      style: GoogleFonts.poppins(
                                        fontSize: 10.5,
                                        color: const Color(0xFF64748B),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        onPressed: _pickBannerImage,
                        icon: const Icon(Icons.upload_rounded, size: 18),
                        label: Text(
                          _image.isNotEmpty
                              ? 'Change Banner Image'
                              : 'Upload Banner Image',
                          style: GoogleFonts.outfit(fontWeight: FontWeight.w700),
                        ),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: const Color(0xFF4F46E5),
                          side: const BorderSide(color: Color(0xFFC7D2FE)),
                          backgroundColor: const Color(0xFFEEF2FF),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // 3. Video Link Card (YouTube URL)
              _sectionCard(
                title: 'Video Link (Optional — YouTube)',
                icon: Icons.play_circle_fill_rounded,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextFormField(
                      controller: _videoUrlController,
                      keyboardType: TextInputType.url,
                      onChanged: (_) => setState(() {}),
                      decoration: _inputDeco(
                        'YouTube Video URL',
                        'https://youtube.com/watch?v=... or https://youtu.be/...',
                      ),
                      style: GoogleFonts.poppins(fontSize: 13),
                    ),
                    if (ytId != null) ...[
                      const SizedBox(height: 10),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: AspectRatio(
                          aspectRatio: 16 / 9,
                          child: Stack(
                            fit: StackFit.expand,
                            children: [
                              CustomNetworkImage(
                                'https://img.youtube.com/vi/$ytId/hqdefault.jpg',
                                fit: BoxFit.cover,
                              ),
                              Center(
                                child: Container(
                                  width: 44,
                                  height: 44,
                                  decoration: BoxDecoration(
                                    color: Colors.black.withOpacity(0.6),
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                        color: Colors.white, width: 2),
                                  ),
                                  child: const Icon(Icons.play_arrow_rounded,
                                      color: Colors.white, size: 28),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // 4. Target Apps & Push Notification
              _sectionCard(
                title: 'Target Apps (Banner & Alerts)',
                icon: Icons.groups_rounded,
                trailing: TextButton(
                  onPressed: () {
                    setState(() {
                      _selectedRoles = allSelected
                          ? <String>{}
                          : _targetApps.map((a) => a['value']!).toSet();
                    });
                  },
                  child: Text(
                    allSelected ? 'Clear All' : 'Select All',
                    style: GoogleFonts.outfit(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF5B21B6),
                    ),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _targetApps.map((app) {
                        final val = app['value']!;
                        final selected = _selectedRoles.contains(val);
                        return GestureDetector(
                          onTap: () {
                            setState(() {
                              if (selected) {
                                _selectedRoles.remove(val);
                              } else {
                                _selectedRoles.add(val);
                              }
                            });
                          },
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 160),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: selected
                                  ? const Color(0xFFEDE9FE)
                                  : const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: selected
                                    ? const Color(0xFF7C3AED)
                                    : const Color(0xFFE2E8F0),
                                width: selected ? 1.5 : 1,
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  selected
                                      ? Icons.check_circle_rounded
                                      : Icons.circle_outlined,
                                  size: 16,
                                  color: selected
                                      ? const Color(0xFF6D28D9)
                                      : const Color(0xFF94A3B8),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  app['label']!,
                                  style: GoogleFonts.outfit(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w700,
                                    color: selected
                                        ? const Color(0xFF5B21B6)
                                        : const Color(0xFF475569),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _targetClassController,
                      decoration: _inputDeco(
                        'Specific Class (Optional)',
                        'e.g. 10-A (leave blank for all classes)',
                      ),
                      style: GoogleFonts.poppins(fontSize: 13),
                    ),
                    if (!_isEditing) ...[
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: _sendNotification
                                    ? const Color(0xFFEDE9FE)
                                    : const Color(0xFFE2E8F0),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Icon(
                                Icons.notifications_rounded,
                                size: 18,
                                color: _sendNotification
                                    ? const Color(0xFF6D28D9)
                                    : const Color(0xFF64748B),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Send Push Notification',
                                    style: GoogleFonts.outfit(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: const Color(0xFF0F172A),
                                    ),
                                  ),
                                  Text(
                                    'Alert selected apps on publish',
                                    style: GoogleFonts.poppins(
                                      fontSize: 10.5,
                                      color: const Color(0xFF64748B),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Switch(
                              value: _sendNotification,
                              activeColor: const Color(0xFF6D28D9),
                              onChanged: (v) =>
                                  setState(() => _sendNotification = v),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // 5. Priority, Status & Dates
              _sectionCard(
                title: 'Priority & Schedule',
                icon: Icons.event_rounded,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'PRIORITY LEVEL',
                      style: GoogleFonts.outfit(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF64748B),
                        letterSpacing: 0.6,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        _priorityChip('HIGH', 'Urgent', const Color(0xFFE11D48)),
                        const SizedBox(width: 8),
                        _priorityChip(
                            'NORMAL', 'Normal', const Color(0xFF6D28D9)),
                        const SizedBox(width: 8),
                        _priorityChip('LOW', 'General', const Color(0xFF475569)),
                      ],
                    ),
                    const SizedBox(height: 14),
                    DropdownButtonFormField<String>(
                      value: _status,
                      decoration: _inputDeco('Publish Status', ''),
                      items: const [
                        DropdownMenuItem(
                            value: 'PUBLISHED',
                            child: Text('Publish Immediately')),
                        DropdownMenuItem(
                            value: 'DRAFT', child: Text('Save as Draft')),
                        DropdownMenuItem(
                            value: 'SCHEDULED',
                            child: Text('Schedule for Later')),
                      ],
                      onChanged: (v) {
                        if (v != null) setState(() => _status = v);
                      },
                    ),
                    if (_status == 'SCHEDULED') ...[
                      const SizedBox(height: 12),
                      _dateTile(
                        label: 'Scheduled Publish Time',
                        value: _scheduledAt,
                        onTap: () => _pickDateTime(isExpiry: false),
                        onClear: () => setState(() => _scheduledAt = null),
                      ),
                    ],
                    const SizedBox(height: 12),
                    _dateTile(
                      label: 'Expires At (Optional)',
                      value: _expiresAt,
                      onTap: () => _pickDateTime(isExpiry: true),
                      onClear: () => setState(() => _expiresAt = null),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
      bottomNavigationBar: SafeArea(
        bottom: true,
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
          ),
          child: SizedBox(
            height: 50,
            child: ElevatedButton.icon(
              onPressed: _isLoading ? null : _submitAnnouncement,
              icon: _isLoading
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(
                        color: Colors.white,
                        strokeWidth: 2,
                      ),
                    )
                  : const Icon(Icons.check_circle_rounded, size: 20),
              label: Text(
                _isLoading
                    ? 'Saving...'
                    : (_isEditing ? 'Save Changes' : 'Publish Announcement'),
                style: GoogleFonts.outfit(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF5B21B6),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
                elevation: 0,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _sectionCard({
    required String title,
    required IconData icon,
    required Widget child,
    Widget? trailing,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withOpacity(0.03),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(7),
                decoration: BoxDecoration(
                  color: const Color(0xFFEDE9FE),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, size: 17, color: const Color(0xFF5B21B6)),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  title,
                  style: GoogleFonts.outfit(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ),
              if (trailing != null) trailing,
            ],
          ),
          const SizedBox(height: 14),
          child,
        ],
      ),
    );
  }

  Widget _priorityChip(String val, String label, Color color) {
    final active = _priority == val;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _priority = val),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: active ? color.withOpacity(0.1) : const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: active ? color : const Color(0xFFE2E8F0),
              width: active ? 1.5 : 1,
            ),
          ),
          child: Center(
            child: Text(
              label,
              style: GoogleFonts.outfit(
                fontSize: 12.5,
                fontWeight: FontWeight.w800,
                color: active ? color : const Color(0xFF64748B),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _dateTile({
    required String label,
    required DateTime? value,
    required VoidCallback onTap,
    required VoidCallback onClear,
  }) {
    final fmt = value != null
        ? DateFormat('dd MMM yyyy, hh:mm a').format(value)
        : 'Not set';
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            const Icon(Icons.calendar_today_rounded,
                size: 16, color: Color(0xFF5B21B6)),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: GoogleFonts.poppins(
                      fontSize: 10.5,
                      color: const Color(0xFF64748B),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Text(
                    fmt,
                    style: GoogleFonts.outfit(
                      fontSize: 13,
                      color: value != null
                          ? const Color(0xFF0F172A)
                          : const Color(0xFF94A3B8),
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
            if (value != null)
              IconButton(
                onPressed: onClear,
                icon: const Icon(Icons.close_rounded,
                    size: 18, color: Color(0xFF94A3B8)),
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
              ),
          ],
        ),
      ),
    );
  }

  InputDecoration _inputDeco(String label, String hint) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      labelStyle: GoogleFonts.poppins(
        color: const Color(0xFF64748B),
        fontSize: 13,
      ),
      hintStyle: GoogleFonts.poppins(
        color: const Color(0xFF94A3B8),
        fontSize: 12.5,
      ),
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFF5B21B6), width: 1.5),
      ),
    );
  }
}
