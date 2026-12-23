import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config/branding.dart';
import '../services/api_service.dart';

class StudentFeedbackScreen extends StatefulWidget {
  const StudentFeedbackScreen({super.key});

  @override
  State<StudentFeedbackScreen> createState() => _StudentFeedbackScreenState();
}

class _StudentFeedbackScreenState extends State<StudentFeedbackScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  bool _initializing = true;
  bool _isAdmin = false;
  String _schoolName = Branding.schoolName;
  String _schoolAddress = 'SVL Paradise Campus, Narasannapeta';

  // Data
  bool _loadingList = false;
  List<dynamic> _feedbacks = [];
  List<dynamic> _students = [];
  bool _loadingStudents = false;

  // Filters (Admin & History)
  String _searchQuery = '';
  String _statusFilter = 'ALL';
  String _priorityFilter = 'ALL';
  String _classFilter = 'ALL';

  // Teacher Entry Form State
  String _pickerClassFilter = 'ALL';
  String _pickerSearch = '';
  Map<String, dynamic>? _selectedStudent;
  String _category = 'ACADEMIC';
  String _priority = 'POSITIVE';
  int _academicRating = 5;
  int _disciplineRating = 5;
  int _homeworkRating = 5;
  int _participationRating = 5;
  bool _notifyParentRequired = false;
  bool _submitting = false;

  final TextEditingController _strengthsCtrl = TextEditingController();
  final TextEditingController _improvementsCtrl = TextEditingController();
  final TextEditingController _remarksCtrl = TextEditingController();

  static const List<Map<String, String>> _categories = [
    {'id': 'ACADEMIC', 'label': 'Academics'},
    {'id': 'BEHAVIOR', 'label': 'Discipline'},
    {'id': 'HOMEWORK', 'label': 'Homework'},
    {'id': 'ATTENDANCE', 'label': 'Attendance'},
    {'id': 'APPRECIATION', 'label': 'Appreciation'},
    {'id': 'HEALTH_WELLNESS', 'label': 'Health & Care'},
  ];

  static const List<Map<String, dynamic>> _priorities = [
    {'id': 'POSITIVE', 'label': 'Positive', 'color': Color(0xFF059669)},
    {'id': 'NEUTRAL', 'label': 'General Note', 'color': Color(0xFF475569)},
    {'id': 'NEEDS_ATTENTION', 'label': 'Needs Attention', 'color': Color(0xFFD97706)},
    {'id': 'URGENT', 'label': 'Urgent (Call Parent)', 'color': Color(0xFFE11D48)},
  ];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _initScreen();
  }

  @override
  void dispose() {
    _tabController.dispose();
    _strengthsCtrl.dispose();
    _improvementsCtrl.dispose();
    _remarksCtrl.dispose();
    super.dispose();
  }

  Future<void> _initScreen() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final userStr = prefs.getString('user');
      if (userStr != null) {
        final userMap = jsonDecode(userStr);
        final role = (userMap['role'] ?? '').toString().toUpperCase();
        _isAdmin = role == 'SUPER_ADMIN' || role == 'ADMIN';
      }
      // Teachers start on Entry tab (0); Admins start on Admin Review list tab (0 for Admin)
      await Future.wait([
        _loadFeedbacks(),
        _loadStudents(),
        _loadSchoolSettings(),
      ]);
    } catch (e) {
      debugPrint('StudentFeedbackScreen init error: $e');
    } finally {
      if (mounted) {
        setState(() => _initializing = false);
      }
    }
  }

  Future<void> _loadSchoolSettings() async {
    try {
      final res = await ApiService.getSettings();
      if (res['success'] == true && res['data'] is Map) {
        final s = res['data'] as Map;
        if (mounted) {
          setState(() {
            if ((s['schoolName'] ?? '').toString().trim().isNotEmpty) {
              _schoolName = s['schoolName'].toString().trim();
            }
            if ((s['address'] ?? '').toString().trim().isNotEmpty) {
              _schoolAddress = s['address'].toString().trim();
            }
          });
        }
      }
    } catch (_) {}
  }

  Future<void> _loadFeedbacks() async {
    if (mounted) setState(() => _loadingList = true);
    try {
      final res = _isAdmin
          ? await ApiService.getAdminStudentFeedbacks()
          : await ApiService.getMyStudentFeedbacks();
      if (mounted) {
        final list = res['success'] == true && res['data'] is List
            ? List<dynamic>.from(res['data'])
            : <dynamic>[];
        setState(() {
          _feedbacks = list;
          _loadingList = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() => _loadingList = false);
    }
  }

  Future<void> _loadStudents() async {
    if (mounted) setState(() => _loadingStudents = true);
    try {
      final res = await ApiService.getAllStudents();
      if (mounted) {
        final list = res['success'] == true && res['data'] is List
            ? List<dynamic>.from(res['data'])
            : <dynamic>[];
        setState(() {
          _students = list;
          _loadingStudents = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loadingStudents = false);
    }
  }

  double get _overallDraftRating =>
      (_academicRating + _disciplineRating + _homeworkRating + _participationRating) / 4.0;

  Map<String, dynamic> get _stats {
    final total = _feedbacks.length;
    final pending = _feedbacks.where((f) => f['status'] == 'PENDING').length;
    final urgent = _feedbacks
        .where((f) =>
            f['priority'] == 'URGENT' ||
            f['priority'] == 'NEEDS_ATTENTION' ||
            f['notifyParentRequired'] == true)
        .length;
    final resolved = _feedbacks
        .where((f) =>
            f['status'] == 'RESOLVED' ||
            f['status'] == 'ACTION_TAKEN' ||
            f['status'] == 'REVIEWED')
        .length;
    double avg = 0;
    if (total > 0) {
      final sum = _feedbacks.fold<double>(
        0,
        (acc, r) => acc + (double.tryParse('${r['overallRating']}') ?? 0),
      );
      avg = double.parse((sum / total).toStringAsFixed(1));
    }
    return {
      'total': total,
      'pending': pending,
      'urgent': urgent,
      'resolved': resolved,
      'avg': avg,
    };
  }

  List<Map<String, String>> get _pickerClasses {
    final Map<String, String> map = {};
    for (final s in _students) {
      final cid = s['classId']?.toString();
      final cname = s['class']?['name']?.toString();
      final csec = s['class']?['section']?.toString() ?? '';
      if (cid != null && cname != null) {
        map[cid] = '$cname $csec'.trim();
      }
    }
    final entries = map.entries.toList()..sort((a, b) => a.value.compareTo(b.value));
    return entries.map((e) => {'id': e.key, 'label': e.value}).toList();
  }

  List<dynamic> get _filteredPickerStudents {
    final q = _pickerSearch.trim().toLowerCase();
    return _students.where((s) {
      if (_pickerClassFilter != 'ALL' && s['classId']?.toString() != _pickerClassFilter) {
        return false;
      }
      if (q.isEmpty) return true;
      final name = (s['user']?['name'] ?? '').toString().toLowerCase();
      final roll = (s['rollNo'] ?? '').toString().toLowerCase();
      final father = (s['fatherName'] ?? '').toString().toLowerCase();
      return name.contains(q) || roll.contains(q) || father.contains(q);
    }).take(40).toList();
  }

  List<String> get _feedbackClassOptions {
    final set = <String>{};
    for (final f in _feedbacks) {
      final cn = (f['className'] ?? '').toString().trim();
      if (cn.isNotEmpty) set.add(cn);
    }
    final list = set.toList()..sort();
    return list;
  }

  List<dynamic> get _filteredFeedbacks {
    final q = _searchQuery.trim().toLowerCase();
    return _feedbacks.where((f) {
      if (_classFilter != 'ALL' && (f['className'] ?? '') != _classFilter) return false;
      if (_statusFilter == 'RESOLVED_OR_ACTION') {
        final st = f['status'] ?? '';
        if (st != 'RESOLVED' && st != 'ACTION_TAKEN' && st != 'REVIEWED') return false;
      } else if (_statusFilter != 'ALL' && f['status'] != _statusFilter) {
        return false;
      }
      if (_priorityFilter == 'ATTENTION_OR_URGENT') {
        if (f['priority'] != 'URGENT' &&
            f['priority'] != 'NEEDS_ATTENTION' &&
            f['notifyParentRequired'] != true) {
          return false;
        }
      } else if (_priorityFilter != 'ALL' && f['priority'] != _priorityFilter) {
        return false;
      }
      if (q.isEmpty) return true;
      final hay =
          '${f['studentName']} ${f['rollNo']} ${f['className']} ${f['submittedByName']} ${f['remarks']} ${f['adminNote']}'
              .toLowerCase();
      return hay.contains(q);
    }).toList();
  }

  Future<void> _submitFeedback() async {
    if (_selectedStudent == null) {
      _showSnack('Please select a student first', isError: true);
      return;
    }
    if (_remarksCtrl.text.trim().isEmpty) {
      _showSnack('Please enter teacher observation remarks', isError: true);
      return;
    }

    setState(() => _submitting = true);
    final res = await ApiService.submitStudentFeedback({
      'studentId': _selectedStudent!['id'],
      'category': _category,
      'priority': _priority,
      'academicRating': _academicRating,
      'disciplineRating': _disciplineRating,
      'homeworkRating': _homeworkRating,
      'participationRating': _participationRating,
      'strengths': _strengthsCtrl.text.trim(),
      'improvements': _improvementsCtrl.text.trim(),
      'remarks': _remarksCtrl.text.trim(),
      'notifyParentRequired': _notifyParentRequired,
    });
    if (!mounted) return;
    setState(() => _submitting = false);

    if (res['success'] == true) {
      _showSnack('Feedback submitted to Admin!');
      setState(() {
        _selectedStudent = null;
        _category = 'ACADEMIC';
        _priority = 'POSITIVE';
        _academicRating = 5;
        _disciplineRating = 5;
        _homeworkRating = 5;
        _participationRating = 5;
        _notifyParentRequired = false;
        _strengthsCtrl.clear();
        _improvementsCtrl.clear();
        _remarksCtrl.clear();
      });
      await _loadFeedbacks();
      if (_isAdmin) {
        _tabController.animateTo(0);
      } else {
        _tabController.animateTo(1);
      }
    } else {
      _showSnack(res['message'] ?? 'Failed to submit feedback', isError: true);
    }
  }

  Future<void> _deleteFeedback(Map<String, dynamic> fb) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text(
          'Delete Feedback?',
          style: GoogleFonts.poppins(fontWeight: FontWeight.w700, fontSize: 16, color: const Color(0xFF0F172A)),
        ),
        content: Text(
          'Remove feedback entry for ${fb['studentName']} (${fb['rollNo']})?',
          style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF475569)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFE11D48), foregroundColor: Colors.white),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirm != true) return;

    final res = await ApiService.deleteStudentFeedback(fb['id'].toString());
    if (!mounted) return;
    if (res['success'] == true) {
      _showSnack('Feedback deleted');
      _loadFeedbacks();
    } else {
      _showSnack(res['message'] ?? 'Unable to delete feedback', isError: true);
    }
  }

  void _openAdminReviewSheet(Map<String, dynamic> fb) {
    String draftStatus = fb['status'] == 'PENDING' ? 'REVIEWED' : (fb['status'] ?? 'REVIEWED');
    final TextEditingController noteCtrl = TextEditingController(text: (fb['adminNote'] ?? '').toString());
    bool saving = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return SafeArea(
              bottom: true,
              child: Padding(
                padding: EdgeInsets.fromLTRB(
                  20,
                  16,
                  20,
                  16 + MediaQuery.of(ctx).viewInsets.bottom,
                ),
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Center(
                        child: Container(
                          width: 42,
                          height: 4,
                          decoration: BoxDecoration(
                            color: const Color(0xFFCBD5E1),
                            borderRadius: BorderRadius.circular(10),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'PRINCIPAL & ADMIN REVIEW',
                                  style: GoogleFonts.poppins(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w800,
                                    color: const Color(0xFF4F46E5),
                                    letterSpacing: 0.8,
                                  ),
                                ),
                                Text(
                                  '${fb['studentName']} (${fb['rollNo']})',
                                  style: GoogleFonts.poppins(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w700,
                                    color: const Color(0xFF0F172A),
                                  ),
                                ),
                                Text(
                                  '${fb['className']} • By ${fb['submittedByName']}',
                                  style: GoogleFonts.poppins(
                                    fontSize: 12,
                                    color: const Color(0xFF64748B),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          IconButton(
                            onPressed: () => _printSingleFeedbackPdf(fb),
                            icon: const Icon(Icons.print_rounded, color: Color(0xFF0C2E7A)),
                            tooltip: 'Print Slip',
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Text(
                          (fb['remarks'] ?? '').toString(),
                          style: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF1E293B)),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'Review Status',
                        style: GoogleFonts.poppins(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF334155),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: ['PENDING', 'REVIEWED', 'ACTION_TAKEN', 'RESOLVED'].map((st) {
                          final active = draftStatus == st;
                          return ChoiceChip(
                            label: Text(
                              st.replaceAll('_', ' '),
                              style: GoogleFonts.poppins(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: active ? Colors.white : const Color(0xFF334155),
                              ),
                            ),
                            selected: active,
                            selectedColor: const Color(0xFF4F46E5),
                            backgroundColor: const Color(0xFFF1F5F9),
                            onSelected: (_) => setModalState(() => draftStatus = st),
                          );
                        }).toList(),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'Principal / Admin Action Note',
                        style: GoogleFonts.poppins(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF334155),
                        ),
                      ),
                      const SizedBox(height: 6),
                      TextField(
                        controller: noteCtrl,
                        maxLines: 3,
                        decoration: InputDecoration(
                          hintText: 'Write action taken or parent follow-up note...',
                          filled: true,
                          fillColor: const Color(0xFFF8FAFC),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                            borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                            borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed: saving
                              ? null
                              : () async {
                                  setModalState(() => saving = true);
                                  final res = await ApiService.reviewStudentFeedback(
                                    fb['id'].toString(),
                                    status: draftStatus,
                                    adminNote: noteCtrl.text.trim(),
                                  );
                                  if (mounted) {
                                    Navigator.pop(ctx);
                                    if (res['success'] == true) {
                                      _showSnack('Review saved & teacher notified!');
                                      _loadFeedbacks();
                                    } else {
                                      _showSnack(res['message'] ?? 'Failed to save review', isError: true);
                                    }
                                  }
                                },
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4F46E5),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          child: Text(
                            saving ? 'Saving...' : 'Save Review & Notify Teacher',
                            style: GoogleFonts.poppins(fontWeight: FontWeight.w700),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }

  Future<void> _printSingleFeedbackPdf(Map<String, dynamic> fb) async {
    try {
      final doc = pw.Document();
      final createdStr = fb['createdAt'] != null
          ? DateFormat('dd MMM yyyy, hh:mm a').format(DateTime.parse(fb['createdAt'].toString()).toLocal())
          : '';

      doc.addPage(
        pw.Page(
          pageFormat: PdfPageFormat.a4,
          margin: const pw.EdgeInsets.all(24),
          build: (pw.Context context) {
            return pw.Container(
              padding: const pw.EdgeInsets.all(18),
              decoration: pw.BoxDecoration(
                border: pw.Border.all(color: PdfColor.fromHex('#0C2E7A'), width: 2),
                borderRadius: pw.BorderRadius.circular(10),
              ),
              child: pw.Column(
                crossAxisAlignment: pw.CrossAxisAlignment.start,
                children: [
                  pw.Center(
                    child: pw.Column(
                      children: [
                        pw.Text(
                          _schoolName.toUpperCase(),
                          style: pw.TextStyle(
                            fontSize: 18,
                            fontWeight: pw.FontWeight.bold,
                            color: PdfColor.fromHex('#0C2E7A'),
                          ),
                        ),
                        pw.SizedBox(height: 3),
                        pw.Text(_schoolAddress, style: const pw.TextStyle(fontSize: 10, color: PdfColors.grey700)),
                        pw.SizedBox(height: 8),
                        pw.Container(
                          padding: const pw.EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                          decoration: pw.BoxDecoration(
                            color: PdfColor.fromHex('#EEF2FF'),
                            borderRadius: pw.BorderRadius.circular(12),
                          ),
                          child: pw.Text(
                            'STUDENT FEEDBACK & COUNSELLING REPORT',
                            style: pw.TextStyle(
                              fontSize: 10,
                              fontWeight: pw.FontWeight.bold,
                              color: PdfColor.fromHex('#0C2E7A'),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  pw.SizedBox(height: 16),
                  pw.Divider(color: PdfColors.grey300),
                  pw.SizedBox(height: 10),
                  _pdfInfoRow('Student Name', '${fb['studentName'] ?? '-'}', 'Roll No & Class', '${fb['rollNo'] ?? ''} • ${fb['className'] ?? ''}'),
                  pw.SizedBox(height: 8),
                  _pdfInfoRow('Father / Parent', '${fb['fatherName'] ?? '-'} (${fb['fatherPhone'] ?? '-'})', 'Submitted By', '${fb['submittedByName'] ?? '-'} • $createdStr'),
                  pw.SizedBox(height: 8),
                  _pdfInfoRow('Category & Priority', '${fb['category']} (${fb['priority']})', 'Review Status', '${fb['status']}'),
                  pw.SizedBox(height: 16),
                  pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    children: [
                      _pdfRatingBox('Academic', '${fb['academicRating']}/5'),
                      _pdfRatingBox('Discipline', '${fb['disciplineRating']}/5'),
                      _pdfRatingBox('Homework', '${fb['homeworkRating']}/5'),
                      _pdfRatingBox('Participation', '${fb['participationRating']}/5'),
                      _pdfRatingBox('Overall', '${fb['overallRating']}/5'),
                    ],
                  ),
                  pw.SizedBox(height: 16),
                  _pdfTextBlock('Teacher Observation Remarks', '${fb['remarks'] ?? ''}'),
                  if ((fb['strengths'] ?? '').toString().trim().isNotEmpty) ...[
                    pw.SizedBox(height: 10),
                    _pdfTextBlock('Key Strengths', '${fb['strengths']}'),
                  ],
                  if ((fb['improvements'] ?? '').toString().trim().isNotEmpty) ...[
                    pw.SizedBox(height: 10),
                    _pdfTextBlock('Areas for Improvement', '${fb['improvements']}'),
                  ],
                  if ((fb['adminNote'] ?? '').toString().trim().isNotEmpty) ...[
                    pw.SizedBox(height: 10),
                    _pdfTextBlock('Principal / Admin Note', '${fb['adminNote']}'),
                  ],
                  pw.Spacer(),
                  pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    children: [
                      _pdfSig('Class Teacher'),
                      _pdfSig('Parent Signature'),
                      _pdfSig('Principal / Admin'),
                    ],
                  ),
                ],
              ),
            );
          },
        ),
      );

      await Printing.layoutPdf(onLayout: (PdfPageFormat format) async => doc.save());
    } catch (e) {
      _showSnack('Print failed: $e', isError: true);
    }
  }

  Future<void> _printFullReportPdf() async {
    final list = _filteredFeedbacks;
    if (list.isEmpty) {
      _showSnack('No feedback records to print', isError: true);
      return;
    }

    try {
      final doc = pw.Document();
      doc.addPage(
        pw.MultiPage(
          pageFormat: PdfPageFormat.a4.landscape,
          margin: const pw.EdgeInsets.all(20),
          build: (pw.Context context) => [
            pw.Row(
              mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
              children: [
                pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.start,
                  children: [
                    pw.Text(
                      '$_schoolName — Student Feedback Register',
                      style: pw.TextStyle(
                        fontSize: 16,
                        fontWeight: pw.FontWeight.bold,
                        color: PdfColor.fromHex('#0C2E7A'),
                      ),
                    ),
                    pw.Text(_schoolAddress, style: const pw.TextStyle(fontSize: 9.5, color: PdfColors.grey700)),
                  ],
                ),
                pw.Text(
                  'Entries: ${list.length} • Printed: ${DateFormat('dd MMM yyyy').format(DateTime.now())}',
                  style: const pw.TextStyle(fontSize: 9.5, color: PdfColors.grey700),
                ),
              ],
            ),
            pw.SizedBox(height: 12),
            pw.TableHelper.fromTextArray(
              headerDecoration: pw.BoxDecoration(color: PdfColor.fromHex('#0C2E7A')),
              headerStyle: pw.TextStyle(color: PdfColors.white, fontSize: 9, fontWeight: pw.FontWeight.bold),
              cellStyle: const pw.TextStyle(fontSize: 8.5),
              headers: ['S.No', 'Student', 'Class', 'Teacher', 'Category', 'Rating', 'Observation & Admin Note', 'Status'],
              data: List.generate(list.length, (i) {
                final f = list[i];
                final obs = '${f['remarks'] ?? ''}${(f['adminNote'] ?? '').toString().isNotEmpty ? '\nAdmin: ${f['adminNote']}' : ''}';
                return [
                  '${i + 1}',
                  '${f['studentName']}\n(${f['rollNo']})',
                  '${f['className']}',
                  '${f['submittedByName']}',
                  '${f['category']}\n[${f['priority']}]',
                  '${f['overallRating']}/5',
                  obs,
                  '${f['status']}',
                ];
              }),
            ),
          ],
        ),
      );

      await Printing.layoutPdf(onLayout: (PdfPageFormat format) async => doc.save());
    } catch (e) {
      _showSnack('Report print failed: $e', isError: true);
    }
  }

  pw.Widget _pdfInfoRow(String l1, String v1, String l2, String v2) {
    return pw.Row(
      children: [
        pw.Expanded(
          child: pw.Container(
            padding: const pw.EdgeInsets.all(8),
            decoration: pw.BoxDecoration(
              color: PdfColor.fromHex('#F8FAFC'),
              border: pw.Border.all(color: PdfColors.grey300),
              borderRadius: pw.BorderRadius.circular(6),
            ),
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                pw.Text(l1.toUpperCase(), style: pw.TextStyle(fontSize: 8, fontWeight: pw.FontWeight.bold, color: PdfColors.grey600)),
                pw.SizedBox(height: 2),
                pw.Text(v1, style: pw.TextStyle(fontSize: 10.5, fontWeight: pw.FontWeight.bold)),
              ],
            ),
          ),
        ),
        pw.SizedBox(width: 10),
        pw.Expanded(
          child: pw.Container(
            padding: const pw.EdgeInsets.all(8),
            decoration: pw.BoxDecoration(
              color: PdfColor.fromHex('#F8FAFC'),
              border: pw.Border.all(color: PdfColors.grey300),
              borderRadius: pw.BorderRadius.circular(6),
            ),
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                pw.Text(l2.toUpperCase(), style: pw.TextStyle(fontSize: 8, fontWeight: pw.FontWeight.bold, color: PdfColors.grey600)),
                pw.SizedBox(height: 2),
                pw.Text(v2, style: pw.TextStyle(fontSize: 10.5, fontWeight: pw.FontWeight.bold)),
              ],
            ),
          ),
        ),
      ],
    );
  }

  pw.Widget _pdfRatingBox(String label, String score) {
    return pw.Container(
      width: 90,
      padding: const pw.EdgeInsets.all(8),
      decoration: pw.BoxDecoration(
        color: PdfColor.fromHex('#FFFBEB'),
        border: pw.Border.all(color: PdfColor.fromHex('#FCD34D')),
        borderRadius: pw.BorderRadius.circular(6),
      ),
      child: pw.Column(
        children: [
          pw.Text(label.toUpperCase(), style: pw.TextStyle(fontSize: 7.5, fontWeight: pw.FontWeight.bold, color: PdfColors.grey700)),
          pw.SizedBox(height: 2),
          pw.Text(score, style: pw.TextStyle(fontSize: 12, fontWeight: pw.FontWeight.bold, color: PdfColor.fromHex('#B45309'))),
        ],
      ),
    );
  }

  pw.Widget _pdfTextBlock(String label, String content) {
    return pw.Container(
      width: double.infinity,
      padding: const pw.EdgeInsets.all(10),
      decoration: pw.BoxDecoration(
        border: pw.Border.all(color: PdfColors.grey300),
        borderRadius: pw.BorderRadius.circular(6),
      ),
      child: pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          pw.Text(label.toUpperCase(), style: pw.TextStyle(fontSize: 8.5, fontWeight: pw.FontWeight.bold, color: PdfColors.grey600)),
          pw.SizedBox(height: 4),
          pw.Text(content, style: const pw.TextStyle(fontSize: 10.5)),
        ],
      ),
    );
  }

  pw.Widget _pdfSig(String label) {
    return pw.Container(
      width: 130,
      padding: const pw.EdgeInsets.only(top: 6),
      decoration: const pw.BoxDecoration(
        border: pw.Border(top: pw.BorderSide(color: PdfColors.grey500)),
      ),
      child: pw.Center(
        child: pw.Text(label, style: pw.TextStyle(fontSize: 9.5, fontWeight: pw.FontWeight.bold)),
      ),
    );
  }

  Future<void> _launchWhatsApp(Map<String, dynamic> fb) async {
    final digits = (fb['fatherPhone'] ?? '').toString().replaceAll(RegExp(r'\D'), '');
    if (digits.isEmpty) {
      _showSnack('Parent mobile number is not available', isError: true);
      return;
    }
    final waNum = digits.length == 10 ? '91$digits' : digits;
    final text = Uri.encodeComponent(
      'Hello ${fb['fatherName'] ?? 'Parent'}, feedback regarding ${fb['studentName']} (${fb['className']}): ${fb['remarks']}',
    );
    final uri = Uri.parse('https://wa.me/$waNum?text=$text');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  void _showSnack(String msg, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg, style: GoogleFonts.poppins(fontWeight: FontWeight.w600)),
        backgroundColor: isError ? const Color(0xFFE11D48) : const Color(0xFF059669),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_initializing) {
      return const Scaffold(
        backgroundColor: Color(0xFFF4F7FC),
        body: Center(child: CircularProgressIndicator()),
      );
    }

    if (!_isAdmin) {
      return Scaffold(
        backgroundColor: const Color(0xFFF4F7FC),
        appBar: AppBar(
          elevation: 0,
          iconTheme: const IconThemeData(color: Colors.white),
          title: Text(
            'Student Feedback',
            style: GoogleFonts.outfit(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 19),
          ),
          actions: [
            IconButton(
              onPressed: _loadFeedbacks,
              icon: const Icon(Icons.refresh_rounded, color: Colors.white),
              tooltip: 'Refresh',
            ),
          ],
          flexibleSpace: Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFF00114F), Color(0xFF000A30)],
                begin: Alignment.centerLeft,
                end: Alignment.centerRight,
              ),
            ),
          ),
        ),
        body: SafeArea(
          bottom: true,
          child: _buildFeedbackListView(isAdminView: false),
        ),
      );
    }

    final tabs = const [
      Tab(icon: Icon(Icons.admin_panel_settings_rounded, size: 18), text: 'Admin Review'),
      Tab(icon: Icon(Icons.rate_review_rounded, size: 18), text: 'Add Feedback'),
    ];

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      appBar: AppBar(
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Text(
          'Student Feedback & Review',
          style: GoogleFonts.outfit(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 19),
        ),
        actions: [
          IconButton(
            onPressed: _printFullReportPdf,
            icon: const Icon(Icons.print_rounded, color: Colors.white),
            tooltip: 'Print Full Report',
          ),
          IconButton(
            onPressed: _loadFeedbacks,
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
            tooltip: 'Refresh',
          ),
        ],
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: const Color(0xFFFACC15),
          indicatorWeight: 3,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          labelStyle: GoogleFonts.poppins(fontWeight: FontWeight.w700, fontSize: 13),
          tabs: tabs,
        ),
      ),
      body: SafeArea(
        bottom: true,
        child: TabBarView(
          controller: _tabController,
          children: [_buildFeedbackListView(isAdminView: true), _buildEntryFormView()],
        ),
      ),
    );
  }

  Widget _buildEntryFormView() {
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 20 + MediaQuery.of(context).padding.bottom),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Step 1: Student Picker Card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '1. Select Student',
                      style: GoogleFonts.poppins(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    if (_selectedStudent != null)
                      TextButton(
                        onPressed: () => setState(() => _selectedStudent = null),
                        child: Text(
                          'Change',
                          style: GoogleFonts.poppins(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFFE11D48),
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                if (_selectedStudent != null)
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEEF2FF),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFC7D2FE)),
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          backgroundColor: const Color(0xFF4F46E5),
                          child: Text(
                            (_selectedStudent!['user']?['name'] ?? 'S').toString().substring(0, 1).toUpperCase(),
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                (_selectedStudent!['user']?['name'] ?? 'Student').toString(),
                                style: GoogleFonts.poppins(fontWeight: FontWeight.w700, fontSize: 13.5, color: const Color(0xFF0F172A)),
                              ),
                              Text(
                                '${_selectedStudent!['rollNo'] ?? ''} • ${_selectedStudent!['class']?['name'] ?? ''} ${_selectedStudent!['class']?['section'] ?? ''}',
                                style: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF475569)),
                              ),
                            ],
                          ),
                        ),
                        const Icon(Icons.check_circle_rounded, color: Color(0xFF059669)),
                      ],
                    ),
                  )
                else ...[
                  DropdownButtonFormField<String>(
                    value: _pickerClassFilter,
                    decoration: InputDecoration(
                      labelText: 'Filter Class',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    ),
                    items: [
                      const DropdownMenuItem(value: 'ALL', child: Text('All Classes')),
                      ..._pickerClasses.map(
                        (c) => DropdownMenuItem(value: c['id'], child: Text(c['label'] ?? '')),
                      ),
                    ],
                    onChanged: (v) => setState(() => _pickerClassFilter = v ?? 'ALL'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    onChanged: (v) => setState(() => _pickerSearch = v),
                    decoration: InputDecoration(
                      prefixIcon: const Icon(Icons.search_rounded, size: 19),
                      hintText: 'Search by Name or Roll No...',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Container(
                    constraints: const BoxConstraints(maxHeight: 200),
                    child: _loadingStudents
                        ? const Center(child: Padding(padding: EdgeInsets.all(14), child: CircularProgressIndicator(color: Color(0xFF00114F))))
                        : _filteredPickerStudents.isEmpty
                            ? Container(
                                width: double.infinity,
                                padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 12),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF8FAFC),
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                ),
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Icon(Icons.person_search_rounded, size: 18, color: Color(0xFF94A3B8)),
                                    const SizedBox(width: 8),
                                    Text(
                                      'No students found',
                                      style: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF64748B), fontWeight: FontWeight.w500),
                                    ),
                                  ],
                                ),
                              )
                            : ListView.separated(
                                shrinkWrap: true,
                                itemCount: _filteredPickerStudents.length,
                                separatorBuilder: (_, __) => const SizedBox(height: 6),
                                itemBuilder: (_, idx) {
                                  final s = _filteredPickerStudents[idx];
                                  final sName = (s['user']?['name'] ?? 'Student').toString();
                                  final roll = (s['rollNo'] ?? '').toString();
                                  final cls = '${s['class']?['name'] ?? ''} ${s['class']?['section'] ?? ''}'.trim();
                                  return InkWell(
                                    onTap: () => setState(() => _selectedStudent = s),
                                    borderRadius: BorderRadius.circular(12),
                                    child: Container(
                                      padding: const EdgeInsets.all(10),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFF8FAFC),
                                        borderRadius: BorderRadius.circular(12),
                                        border: Border.all(color: const Color(0xFFE2E8F0)),
                                      ),
                                      child: Row(
                                        children: [
                                          CircleAvatar(
                                            radius: 17,
                                            backgroundColor: const Color(0xFFE0E7FF),
                                            child: Text(
                                              sName.trim().isNotEmpty ? sName.trim()[0].toUpperCase() : '?',
                                              style: const TextStyle(color: Color(0xFF3730A3), fontWeight: FontWeight.bold, fontSize: 12),
                                            ),
                                          ),
                                          const SizedBox(width: 10),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Text(sName, style: GoogleFonts.poppins(fontWeight: FontWeight.w700, fontSize: 12.5, color: const Color(0xFF0F172A))),
                                                Text('$roll • $cls', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                                              ],
                                            ),
                                          ),
                                          const Icon(Icons.chevron_right_rounded, color: Color(0xFF64748B)),
                                        ],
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
          const SizedBox(height: 14),

          // Step 2: Category & Priority
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withOpacity(0.04),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '2. Category & Priority',
                  style: GoogleFonts.outfit(fontSize: 15.5, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                ),
                const SizedBox(height: 10),
                Text(
                  'CATEGORY',
                  style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700, color: const Color(0xFF64748B), letterSpacing: 0.5),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: _categories.map((cat) {
                    final active = _category == cat['id'];
                    return ChoiceChip(
                      checkmarkColor: Colors.white,
                      label: Text(
                        cat['label']!,
                        style: GoogleFonts.poppins(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: active ? Colors.white : const Color(0xFF334155),
                        ),
                      ),
                      selected: active,
                      selectedColor: const Color(0xFF00114F),
                      backgroundColor: const Color(0xFFF1F5F9),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      side: BorderSide(color: active ? const Color(0xFF00114F) : const Color(0xFFE2E8F0)),
                      onSelected: (_) => setState(() => _category = cat['id']!),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 14),
                Text(
                  'PRIORITY LEVEL',
                  style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700, color: const Color(0xFF64748B), letterSpacing: 0.5),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: _priorities.map((p) {
                    final active = _priority == p['id'];
                    final col = p['color'] as Color;
                    return ChoiceChip(
                      checkmarkColor: Colors.white,
                      label: Text(
                        p['label'].toString(),
                        style: GoogleFonts.poppins(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: active ? Colors.white : col,
                        ),
                      ),
                      selected: active,
                      selectedColor: col,
                      backgroundColor: col.withOpacity(0.10),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      side: BorderSide(color: active ? col : col.withOpacity(0.3)),
                      onSelected: (_) => setState(() {
                        _priority = p['id'].toString();
                        if (_priority == 'URGENT') _notifyParentRequired = true;
                      }),
                    );
                  }).toList(),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Step 3: Star Ratings
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '3. Ratings',
                      style: GoogleFonts.poppins(fontSize: 14, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFFBEB),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: const Color(0xFFFDE68A)),
                      ),
                      child: Text(
                        'Overall: ${_overallDraftRating.toStringAsFixed(1)} / 5.0 ★',
                        style: GoogleFonts.poppins(fontSize: 11.5, fontWeight: FontWeight.w800, color: const Color(0xFFB45309)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                _buildStarRow('Academic Progress', _academicRating, (v) => setState(() => _academicRating = v)),
                _buildStarRow('Discipline & Conduct', _disciplineRating, (v) => setState(() => _disciplineRating = v)),
                _buildStarRow('Homework & Effort', _homeworkRating, (v) => setState(() => _homeworkRating = v)),
                _buildStarRow('Class Participation', _participationRating, (v) => setState(() => _participationRating = v)),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Step 4: Remarks & Submit
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '4. Observation Notes',
                  style: GoogleFonts.poppins(fontSize: 14, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _strengthsCtrl,
                  decoration: InputDecoration(
                    labelText: 'Key Strengths (Optional)',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _improvementsCtrl,
                  decoration: InputDecoration(
                    labelText: 'Areas for Improvement (Optional)',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _remarksCtrl,
                  maxLines: 3,
                  decoration: InputDecoration(
                    labelText: 'Detailed Teacher Remarks *',
                    hintText: 'Write clear observation for Principal & Admin...',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 8),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    'Request Office / Parent Call Follow-up',
                    style: GoogleFonts.poppins(fontSize: 12.5, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                  ),
                  value: _notifyParentRequired,
                  activeColor: const Color(0xFF4F46E5),
                  onChanged: (v) => setState(() => _notifyParentRequired = v),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: _submitting ? null : _submitFeedback,
                    icon: const Icon(Icons.send_rounded, size: 18),
                    label: Text(
                      _submitting ? 'Submitting...' : 'Submit Feedback to Admin',
                      style: GoogleFonts.poppins(fontWeight: FontWeight.w700),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF4F46E5),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStarRow(String label, int val, ValueChanged<int> onChanged) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Text(
              label,
              style: GoogleFonts.poppins(fontSize: 12, fontWeight: FontWeight.w600, color: const Color(0xFF334155)),
            ),
          ),
          Row(
            children: List.generate(5, (i) {
              final star = i + 1;
              return GestureDetector(
                onTap: () => onChanged(star),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 2),
                  child: Icon(
                    star <= val ? Icons.star_rounded : Icons.star_border_rounded,
                    color: star <= val ? const Color(0xFFF59E0B) : const Color(0xFFCBD5E1),
                    size: 24,
                  ),
                ),
              );
            }),
          ),
        ],
      ),
    );
  }

  Widget _buildFeedbackListView({required bool isAdminView}) {
    final s = _stats;
    final items = _filteredFeedbacks;

    return RefreshIndicator(
      onRefresh: _loadFeedbacks,
      child: ListView(
        padding: EdgeInsets.fromLTRB(16, 16, 16, 20 + MediaQuery.of(context).padding.bottom),
        children: [
          // KPI Grid (2x2)
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 2.05,
            children: [
              _kpiCard('Total Feedbacks', '${s['total']}', 'Avg ${s['avg']} ★', const Color(0xFF4F46E5), () {
                setState(() {
                  _statusFilter = 'ALL';
                  _priorityFilter = 'ALL';
                  _classFilter = 'ALL';
                });
              }),
              _kpiCard('Pending Review', '${s['pending']}', 'Tap to filter', const Color(0xFFD97706), () {
                setState(() {
                  _statusFilter = 'PENDING';
                  _priorityFilter = 'ALL';
                });
              }),
              _kpiCard('Urgent / Call', '${s['urgent']}', 'Attention needed', const Color(0xFFE11D48), () {
                setState(() {
                  _priorityFilter = 'ATTENTION_OR_URGENT';
                  _statusFilter = 'ALL';
                });
              }),
              _kpiCard('Reviewed / Done', '${s['resolved']}', 'Tap to filter', const Color(0xFF059669), () {
                setState(() {
                  _statusFilter = 'RESOLVED_OR_ACTION';
                  _priorityFilter = 'ALL';
                });
              }),
            ],
          ),
          const SizedBox(height: 14),

          // Search & Class Filter
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                TextField(
                  onChanged: (v) => setState(() => _searchQuery = v),
                  decoration: InputDecoration(
                    prefixIcon: const Icon(Icons.search_rounded, size: 19),
                    hintText: 'Search student, roll no, teacher, remarks...',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        value: _classFilter,
                        decoration: InputDecoration(
                          filled: true,
                          fillColor: const Color(0xFFF8FAFC),
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                        ),
                        items: [
                          const DropdownMenuItem(value: 'ALL', child: Text('All Classes')),
                          ..._feedbackClassOptions.map(
                            (c) => DropdownMenuItem(value: c, child: Text(c)),
                          ),
                        ],
                        onChanged: (v) => setState(() => _classFilter = v ?? 'ALL'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        value: _statusFilter,
                        decoration: InputDecoration(
                          filled: true,
                          fillColor: const Color(0xFFF8FAFC),
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                        ),
                        items: const [
                          DropdownMenuItem(value: 'ALL', child: Text('All Statuses')),
                          DropdownMenuItem(value: 'PENDING', child: Text('Pending')),
                          DropdownMenuItem(value: 'REVIEWED', child: Text('Reviewed')),
                          DropdownMenuItem(value: 'ACTION_TAKEN', child: Text('Action Taken')),
                          DropdownMenuItem(value: 'RESOLVED', child: Text('Resolved')),
                        ],
                        onChanged: (v) => setState(() => _statusFilter = v ?? 'ALL'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          if (_loadingList)
            const Padding(
              padding: EdgeInsets.all(32),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (items.isEmpty)
            Container(
              padding: const EdgeInsets.all(28),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                children: [
                  const Icon(Icons.feedback_outlined, size: 42, color: Color(0xFF94A3B8)),
                  const SizedBox(height: 8),
                  Text(
                    'No feedback entries found',
                    style: GoogleFonts.poppins(fontWeight: FontWeight.w700, color: const Color(0xFF475569)),
                  ),
                ],
              ),
            )
          else
            ...items.map((raw) {
              final fb = Map<String, dynamic>.from(raw as Map);
              return _buildFeedbackCard(fb, isAdminView: isAdminView);
            }),
        ],
      ),
    );
  }

  Widget _kpiCard(String title, String val, String sub, Color accent, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: accent.withOpacity(0.25)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              title.toUpperCase(),
              style: GoogleFonts.poppins(fontSize: 9.5, fontWeight: FontWeight.w800, color: accent),
            ),
            Text(
              val,
              style: GoogleFonts.poppins(fontSize: 20, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
            ),
            Text(
              sub,
              style: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFeedbackCard(Map<String, dynamic> fb, {required bool isAdminView}) {
    final status = (fb['status'] ?? 'PENDING').toString();
    final priority = (fb['priority'] ?? 'POSITIVE').toString();
    final Color pColor = priority == 'URGENT'
        ? const Color(0xFFE11D48)
        : priority == 'NEEDS_ATTENTION'
            ? const Color(0xFFD97706)
            : const Color(0xFF059669);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0C2E7A).withOpacity(0.04),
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
              CircleAvatar(
                radius: 20,
                backgroundColor: const Color(0xFFEEF2FF),
                child: Text(
                  (fb['studentName'] ?? 'S').toString().substring(0, 1).toUpperCase(),
                  style: const TextStyle(color: Color(0xFF3730A3), fontWeight: FontWeight.bold),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      (fb['studentName'] ?? 'Student').toString(),
                      style: GoogleFonts.poppins(fontWeight: FontWeight.w700, fontSize: 14, color: const Color(0xFF0F172A)),
                    ),
                    Text(
                      '${fb['rollNo']} • ${fb['className']} • By ${fb['submittedByName']}',
                      style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B)),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFFBEB),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFFDE68A)),
                ),
                child: Text(
                  '${fb['overallRating']} ★',
                  style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w800, color: const Color(0xFFB45309)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              _pill((fb['category'] ?? 'ACADEMIC').toString().replaceAll('_', ' '), const Color(0xFF3730A3)),
              _pill(priority.replaceAll('_', ' '), pColor),
              _pill(status.replaceAll('_', ' '), const Color(0xFF0C2E7A)),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Text(
              (fb['remarks'] ?? '').toString(),
              style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF1E293B)),
            ),
          ),
          if ((fb['adminNote'] ?? '').toString().trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: const Color(0xFFEEF2FF),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFC7D2FE)),
              ),
              child: Text(
                'Admin Note: ${fb['adminNote']}',
                style: GoogleFonts.poppins(fontSize: 11.5, fontWeight: FontWeight.w600, color: const Color(0xFF1E1B4B)),
              ),
            ),
          ],
          const SizedBox(height: 10),
          Row(
            children: [
              if (isAdminView)
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: () => _openAdminReviewSheet(fb),
                    icon: const Icon(Icons.rate_review_rounded, size: 15),
                    label: Text('Review', style: GoogleFonts.poppins(fontSize: 11.5, fontWeight: FontWeight.w700)),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF4F46E5),
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                  ),
                ),
              if (isAdminView) const SizedBox(width: 8),
              OutlinedButton.icon(
                onPressed: () => _printSingleFeedbackPdf(fb),
                icon: const Icon(Icons.print_rounded, size: 15),
                label: Text('Print', style: GoogleFonts.poppins(fontSize: 11.5, fontWeight: FontWeight.w700)),
                style: OutlinedButton.styleFrom(
                  foregroundColor: const Color(0xFF0C2E7A),
                  side: const BorderSide(color: Color(0xFFCBD5E1)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
              ),
              if (isAdminView && (fb['fatherPhone'] ?? '').toString().trim().isNotEmpty) ...[
                const SizedBox(width: 8),
                IconButton(
                  onPressed: () => _launchWhatsApp(fb),
                  icon: const Icon(Icons.chat_rounded, color: Color(0xFF059669)),
                  tooltip: 'WhatsApp Parent',
                ),
              ],
              if (isAdminView)
                IconButton(
                  onPressed: () => _deleteFeedback(fb),
                  icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFE11D48)),
                  tooltip: 'Delete',
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _pill(String label, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.10),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withOpacity(0.28)),
      ),
      child: Text(
        label,
        style: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w700, color: color),
      ),
    );
  }
}
