import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import '../widgets/custom_network_image.dart';
import '../widgets/exam_math_text.dart';
import 'competitive_exam_result_screen.dart';

class CompetitiveCbtExamScreen extends StatefulWidget {
  final String examId;
  final bool isStaffPreview;

  const CompetitiveCbtExamScreen({
    super.key,
    required this.examId,
    this.isStaffPreview = false,
  });

  @override
  State<CompetitiveCbtExamScreen> createState() =>
      _CompetitiveCbtExamScreenState();
}

class _CompetitiveCbtExamScreenState extends State<CompetitiveCbtExamScreen>
    with WidgetsBindingObserver {
  bool _isLoading = true;
  bool _isSubmitting = false;
  bool _hasStarted = false;
  bool _instructionsAccepted = false;
  String? _loadError;

  Map<String, dynamic>? _exam;
  List<Map<String, dynamic>> _questions = [];
  final Map<String, Map<String, dynamic>> _answers = {}; // qId -> {option: String, timeSpent: int}
  final Map<String, String> _statuses = {}; // not_visited | not_answered | answered | marked_review | answered_marked_review
  final List<Map<String, dynamic>> _pendingProctorEvents = [];

  int _currentIndex = 0;
  int _timeLeft = 0;
  int _warnings = 0;
  DateTime? _lastWarningAt;
  String _activeSection = 'ALL';
  List<String> _sectionTabs = [];

  Timer? _countdownTimer;
  Timer? _heartbeatTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _fetchPaper();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _countdownTimer?.cancel();
    _heartbeatTimer?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (widget.isStaffPreview || !_hasStarted || _isSubmitting) return;
    if (state == AppLifecycleState.paused) {
      _triggerProctorWarning('App switched or minimized during active CBT exam', 'TAB_SWITCH');
    }
  }

  void _triggerProctorWarning(String reason, String type) {
    final now = DateTime.now();
    if (_lastWarningAt != null && now.difference(_lastWarningAt!).inMilliseconds < 1500) {
      return;
    }
    _lastWarningAt = now;
    _pendingProctorEvents.add({
      'at': now.toIso8601String(),
      'type': type,
      'questionIndex': _currentIndex,
    });
    setState(() {
      _warnings += 1;
    });
    _flushHeartbeat();

    if (!mounted) return;
    if (_warnings >= 3) {
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Text('Maximum Violations (3/3)', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, color: const Color(0xFFE11D48))),
          content: Text('$reason. Auto-submitting your exam now.', style: GoogleFonts.inter(fontSize: 13, color: const Color(0xFF334155))),
        ),
      );
      Future.delayed(const Duration(seconds: 2), () {
        if (mounted) _submitExam(force: true);
      });
    } else {
      showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Row(
            children: [
              const Icon(Icons.shield_outlined, color: Color(0xFFE11D48)),
              const SizedBox(width: 8),
              Text('Proctor Warning ($_warnings/3)', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 17, color: const Color(0xFF0F172A))),
            ],
          ),
          content: Text(
            '$reason. Please remain inside the exam screen. 3 warnings trigger auto-submission.',
            style: GoogleFonts.inter(fontSize: 13, color: const Color(0xFF475569)),
          ),
          actions: [
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF5B3DF5),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: const Text('Return to Exam'),
            ),
          ],
        ),
      );
    }
  }

  List<String> _parseOptions(dynamic raw) {
    if (raw is List) {
      return raw.map((e) => e.toString()).toList();
    }
    if (raw is String && raw.trim().isNotEmpty) {
      try {
        final dec = jsonDecode(raw);
        if (dec is List) return dec.map((e) => e.toString()).toList();
      } catch (_) {}
    }
    return [];
  }

  Future<void> _fetchPaper() async {
    setState(() {
      _isLoading = true;
      _loadError = null;
    });
    final res = await ApiService.getStudentCompetitiveExamPaper(widget.examId);
    if (!mounted) return;

    if (res['success'] == true && res['alreadySubmitted'] == true) {
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => CompetitiveExamResultScreen(
            examId: widget.examId,
            submissionId: res['submissionId']?.toString(),
          ),
        ),
      );
      return;
    }

    if (res['success'] == true && res['data'] is Map) {
      final data = Map<String, dynamic>.from(res['data'] as Map);
      final rawQs = (data['questions'] as List<dynamic>?) ?? [];
      final parsedQs = rawQs.map((item) {
        final m = Map<String, dynamic>.from(item as Map);
        m['options'] = _parseOptions(m['options']);
        return m;
      }).toList();

      if (parsedQs.isEmpty) {
        setState(() {
          _loadError = 'This exam does not have any questions yet.';
          _isLoading = false;
        });
        return;
      }

      // Extract sections from chapterName
      final secSet = <String>{};
      for (final q in parsedQs) {
        final ch = (q['chapterName'] ?? '').toString().trim();
        if (ch.isNotEmpty) {
          secSet.add(ch.contains(':') ? ch.split(':').first.trim() : ch);
        }
      }

      for (final q in parsedQs) {
        final qId = q['id'].toString();
        _statuses[qId] = 'not_visited';
        _answers[qId] = {'option': '', 'timeSpent': 0};
      }

      int initTime = ((data['duration'] as num?)?.toInt() ?? 60) * 60;
      int initWarn = 0;
      int initIdx = 0;
      bool resumedSession = false;

      // Check resumable session (backend returns 'savedSession' when session is ACTIVE)
      final dynamic rawSession = data['savedSession'] ?? data['session'];
      if (rawSession is Map) {
        final sess = Map<String, dynamic>.from(rawSession);
        final sessStatus = sess['status']?.toString();
        if (sessStatus == null || sessStatus == 'ACTIVE') {
          resumedSession = true;
          if (sess['remainingSeconds'] is num && (sess['remainingSeconds'] as num) > 0) {
            initTime = (sess['remainingSeconds'] as num).toInt().clamp(1, initTime);
          }
          initWarn = (sess['warnings'] as num?)?.toInt() ?? 0;
          initIdx = ((sess['currentQuestionIndex'] as num?)?.toInt() ?? 0).clamp(0, parsedQs.length - 1);
          final ansRaw = sess['answers'] ?? sess['answersJson'];
          Map<String, dynamic>? savedAns;
          if (ansRaw is String && ansRaw.isNotEmpty) {
            try {
              final d = jsonDecode(ansRaw);
              if (d is Map) savedAns = Map<String, dynamic>.from(d);
            } catch (_) {}
          } else if (ansRaw is Map) {
            savedAns = Map<String, dynamic>.from(ansRaw);
          }
          if (savedAns != null) {
            savedAns.forEach((k, v) {
              if (v is Map && _answers.containsKey(k)) {
                final opt = (v['option'] ?? '').toString();
                final ts = (v['timeSpent'] as num?)?.toInt() ?? 0;
                _answers[k] = {'option': opt, 'timeSpent': ts};
                if (opt.trim().isNotEmpty) {
                  _statuses[k] = 'answered';
                }
              }
            });
          }
        }
      }

      final startQId = parsedQs[initIdx]['id'].toString();
      if (_statuses[startQId] == 'not_visited') {
        _statuses[startQId] = 'not_answered';
      }

      setState(() {
        _exam = data;
        _questions = parsedQs;
        _sectionTabs = secSet.toList();
        _timeLeft = initTime;
        _warnings = initWarn;
        _currentIndex = initIdx;
        _isLoading = false;
      });

      if (resumedSession) {
        _startExamLoop();
      }
    } else {
      setState(() {
        _loadError = res['message']?.toString() ?? 'Failed to open exam';
        _isLoading = false;
      });
    }
  }

  void _startExamLoop() {
    setState(() {
      _hasStarted = true;
    });
    _countdownTimer?.cancel();
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted || _isSubmitting) return;
      if (_timeLeft <= 1) {
        _countdownTimer?.cancel();
        _submitExam(force: true);
        return;
      }
      setState(() {
        _timeLeft -= 1;
        if (_questions.isNotEmpty && _currentIndex < _questions.length) {
          final qId = _questions[_currentIndex]['id'].toString();
          final curr = _answers[qId] ?? {'option': '', 'timeSpent': 0};
          curr['timeSpent'] = ((curr['timeSpent'] as int?) ?? 0) + 1;
          _answers[qId] = curr;
        }
      });
    });

    if (!widget.isStaffPreview) {
      _heartbeatTimer?.cancel();
      _heartbeatTimer = Timer.periodic(const Duration(seconds: 10), (_) {
        _flushHeartbeat();
      });
    }
  }

  Future<void> _flushHeartbeat() async {
    if (widget.isStaffPreview || !_hasStarted || _isSubmitting) return;
    final sentEvents = List<Map<String, dynamic>>.from(_pendingProctorEvents);
    final res = await ApiService.sendCompetitiveExamHeartbeat(widget.examId, {
      'answers': _answers,
      'remainingSeconds': _timeLeft,
      'warnings': _warnings,
      'currentQuestionIndex': _currentIndex,
      'proctorEvents': sentEvents,
    });
    if (res['success'] == true) {
      if (sentEvents.isNotEmpty && _pendingProctorEvents.length >= sentEvents.length) {
        _pendingProctorEvents.removeRange(0, sentEvents.length);
      }
      final body = res['data'];
      if (body is Map) {
        final st = body['status']?.toString();
        if (st == 'FORCE_SUBMITTED' || st == 'TIME_UP') {
          if (mounted) _submitExam(force: true);
          return;
        }
        if (body['remainingSeconds'] is num) {
          final srvRem = (body['remainingSeconds'] as num).toInt();
          if ((srvRem - _timeLeft).abs() > 5 && mounted) {
            setState(() => _timeLeft = srvRem);
          }
        }
      }
    }
  }

  Future<void> _submitExam({bool force = false}) async {
    if (_isSubmitting) return;
    if (!force) {
      final ok = await _showSubmitConfirmDialog();
      if (ok != true) return;
    }
    setState(() => _isSubmitting = true);
    _countdownTimer?.cancel();
    _heartbeatTimer?.cancel();

    final formattedAnswers = _questions.map((q) {
      final qId = q['id'].toString();
      final ans = _answers[qId] ?? {'option': '', 'timeSpent': 0};
      final optStr = (ans['option'] ?? '').toString().trim();
      return {
        'questionId': qId,
        'selectedOption': optStr.isEmpty ? null : optStr,
        'timeTakenSeconds': (ans['timeSpent'] as int?) ?? 0,
      };
    }).toList();

    final totalDuration = ((_exam?['duration'] as num?)?.toInt() ?? 60) * 60;
    final totalTimeTaken = (totalDuration - _timeLeft).clamp(0, totalDuration);

    final res = await ApiService.submitCompetitiveExam(widget.examId, {
      'answers': formattedAnswers,
      'totalTimeTaken': totalTimeTaken,
    });

    if (!mounted) return;
    if (res['success'] == true) {
      final data = res['data'];
      final subId = (data is Map) ? data['id']?.toString() : null;
      if (widget.isStaffPreview) {
        final dynamic previewScore = data is Map
            ? (data['previewScore'] ??
                (data['previewResult'] is Map ? data['previewResult']['marksObtained'] : null) ??
                data['marksObtained'])
            : null;
        Navigator.pop(context);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Staff Preview Completed! Score: ${previewScore ?? '-'}')),
        );
        return;
      }
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => CompetitiveExamResultScreen(
            examId: widget.examId,
            submissionId: subId,
          ),
        ),
      );
    } else {
      setState(() => _isSubmitting = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(res['message']?.toString() ?? 'Failed to submit exam'),
          backgroundColor: const Color(0xFFE11D48),
        ),
      );
    }
  }

  Future<bool?> _showSubmitConfirmDialog() {
    final answered = _statuses.values.where((s) => s == 'answered' || s == 'answered_marked_review').length;
    final marked = _statuses.values.where((s) => s == 'marked_review').length;
    final unattempted = _questions.length - answered;

    return showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        title: Text('Submit CBT Exam?', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _summaryTile('Answered', '$answered', const Color(0xFF16A34A)),
            const SizedBox(height: 6),
            _summaryTile('Not Answered', '$unattempted', const Color(0xFFE11D48)),
            const SizedBox(height: 6),
            _summaryTile('Marked Review', '$marked', const Color(0xFF7C3AED)),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text('Cancel', style: GoogleFonts.inter(fontWeight: FontWeight.w700, color: const Color(0xFF64748B))),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF16A34A),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            child: Text('Submit Now', style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }

  Widget _summaryTile(String label, String val, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w700, color: const Color(0xFF475569))),
          Text(val, style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w900, color: color)),
        ],
      ),
    );
  }

  String _formatClock(int secs) {
    final h = secs ~/ 3600;
    final m = (secs % 3600) ~/ 60;
    final s = secs % 60;
    return '${h.toString().padLeft(2, '0')}:${m.toString().padLeft(2, '0')}:${s.toString().padLeft(2, '0')}';
  }

  List<String> _getSelectedMultiLetters(String raw, List<String> opts) {
    if (raw.trim().isEmpty) return [];
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    return raw
        .split(RegExp(r'\s*(?:\|\||,|;)\s*'))
        .map((tok) {
          final t = tok.trim();
          if (t.isEmpty) return '';
          if (letters.contains(t.toUpperCase())) return t.toUpperCase();
          final idx = opts.indexWhere((o) => o.trim().toLowerCase() == t.toLowerCase());
          return (idx >= 0 && idx < letters.length) ? letters[idx] : '';
        })
        .where((e) => e.isNotEmpty)
        .toList();
  }

  void _setAnswerValue(String qId, String val) {
    setState(() {
      final curr = _answers[qId] ?? {'option': '', 'timeSpent': 0};
      curr['option'] = val;
      _answers[qId] = curr;
      _statuses[qId] = val.trim().isNotEmpty ? 'answered' : 'not_answered';
    });
    _flushHeartbeat();
  }

  void _jumpToQuestion(int idx) {
    if (idx < 0 || idx >= _questions.length) return;
    final curId = _questions[_currentIndex]['id'].toString();
    if (_statuses[curId] == 'not_visited' || _statuses[curId] == 'not_answered') {
      final has = ((_answers[curId]?['option'] ?? '').toString().trim()).isNotEmpty;
      _statuses[curId] = has ? 'answered' : 'not_answered';
    }
    final nextId = _questions[idx]['id'].toString();
    if (_statuses[nextId] == 'not_visited') {
      _statuses[nextId] = 'not_answered';
    }
    setState(() {
      _currentIndex = idx;
    });
  }

  void _openPaletteSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        final visibleIndices = <int>[];
        for (int i = 0; i < _questions.length; i++) {
          if (_activeSection == 'ALL') {
            visibleIndices.add(i);
          } else {
            final ch = (_questions[i]['chapterName'] ?? '').toString().trim();
            final sec = ch.contains(':') ? ch.split(':').first.trim() : ch;
            if (sec == _activeSection) visibleIndices.add(i);
          }
        }

        return SafeArea(
          bottom: true,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Question Palette', style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
                    IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                  ],
                ),
                Wrap(
                  spacing: 12,
                  runSpacing: 6,
                  children: [
                    _legendDot(const Color(0xFF16A34A), 'Answered'),
                    _legendDot(const Color(0xFFE11D48), 'Not Answered'),
                    _legendDot(const Color(0xFF94A3B8), 'Not Visited'),
                    _legendDot(const Color(0xFF7C3AED), 'Review'),
                  ],
                ),
                const SizedBox(height: 14),
                ConstrainedBox(
                  constraints: BoxConstraints(maxHeight: MediaQuery.of(ctx).size.height * 0.42),
                  child: GridView.builder(
                    shrinkWrap: true,
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 6,
                      crossAxisSpacing: 8,
                      mainAxisSpacing: 8,
                    ),
                    itemCount: visibleIndices.length,
                    itemBuilder: (_, gridIdx) {
                      final i = visibleIndices[gridIdx];
                      final qId = _questions[i]['id'].toString();
                      final st = _statuses[qId] ?? 'not_visited';
                      Color bg = const Color(0xFFE2E8F0);
                      Color fg = const Color(0xFF334155);
                      if (st == 'answered') {
                        bg = const Color(0xFF16A34A);
                        fg = Colors.white;
                      } else if (st == 'not_answered') {
                        bg = const Color(0xFFE11D48);
                        fg = Colors.white;
                      } else if (st == 'marked_review' || st == 'answered_marked_review') {
                        bg = const Color(0xFF7C3AED);
                        fg = Colors.white;
                      }

                      return InkWell(
                        onTap: () {
                          Navigator.pop(ctx);
                          _jumpToQuestion(i);
                        },
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: bg,
                            borderRadius: BorderRadius.circular(10),
                            border: _currentIndex == i ? Border.all(color: const Color(0xFF0F172A), width: 2) : null,
                          ),
                          child: Text(
                            '${i + 1}',
                            style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 13, color: fg),
                          ),
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () {
                      Navigator.pop(ctx);
                      _submitExam();
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF16A34A),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    child: Text('Submit Exam', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 15)),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _legendDot(Color color, String label) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 10, height: 10, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 4),
        Text(label, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: const Color(0xFF475569))),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        backgroundColor: const Color(0xFFF4F7FC),
        appBar: AppBar(
          elevation: 0,
          foregroundColor: Colors.white,
          backgroundColor: const Color(0xFF5B3DF5),
          title: const Text('Loading Exam...'),
        ),
        body: const Center(child: CircularProgressIndicator(color: Color(0xFF5B3DF5))),
      );
    }

    if (_loadError != null || _exam == null) {
      return Scaffold(
        backgroundColor: const Color(0xFFF4F7FC),
        appBar: AppBar(
          elevation: 0,
          foregroundColor: Colors.white,
          backgroundColor: const Color(0xFF5B3DF5),
          title: const Text('CBT Exam'),
        ),
        body: Center(
          child: Container(
            margin: const EdgeInsets.all(24),
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.error_outline_rounded, size: 42, color: Color(0xFFE11D48)),
                const SizedBox(height: 12),
                Text(
                  _loadError ?? 'Unable to open exam',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: const Color(0xFF334155)),
                ),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: () => Navigator.pop(context),
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF5B3DF5), foregroundColor: Colors.white),
                  child: const Text('Go Back'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    if (!_hasStarted) {
      return _buildInstructionsScreen();
    }

    return _buildActiveCbtScreen();
  }

  Widget _buildInstructionsScreen() {
    final title = (_exam?['title'] ?? 'Online Competitive Exam').toString();
    final duration = _exam?['duration'] ?? 60;
    final totalMarks = _exam?['totalMarks'] ?? 100;
    final neg = num.tryParse('${_exam?['negativeMarks'] ?? 0}') ?? 0;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      appBar: AppBar(
        elevation: 0,
        foregroundColor: Colors.white,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(colors: [Color(0xFF5B3DF5), Color(0xFF7B3DF5)]),
          ),
        ),
        title: Text('Exam Instructions', style: GoogleFonts.outfit(fontWeight: FontWeight.w800, color: Colors.white)),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (widget.isStaffPreview)
                  Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF4E5),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text('STAFF PREVIEW MODE', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w900, color: const Color(0xFFD97706))),
                  ),
                Text(title, style: GoogleFonts.outfit(fontSize: 20, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(child: _summaryTile('Duration', '${duration}m', const Color(0xFF5B3DF5))),
                    const SizedBox(width: 8),
                    Expanded(child: _summaryTile('Marks', '$totalMarks', const Color(0xFF16A34A))),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(child: _summaryTile('Questions', '${_questions.length}', const Color(0xFF0284C7))),
                    const SizedBox(width: 8),
                    Expanded(child: _summaryTile('Negative', neg > 0 ? '-$neg' : 'None', const Color(0xFFE11D48))),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Important Guidelines', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
                const SizedBox(height: 10),
                _ruleRow('1. Server timer is authoritative; the exam auto-submits when time reaches zero.'),
                _ruleRow('2. Your answers auto-save every 10 seconds so you can safely resume if disconnected.'),
                _ruleRow('3. Multi-correct questions award proportional partial marks when only correct options are chosen.'),
                _ruleRow('4. Switching apps or minimizing during the test triggers a proctoring warning (max 3 warnings).'),
                const SizedBox(height: 12),
                CheckboxListTile(
                  value: _instructionsAccepted,
                  onChanged: (v) => setState(() => _instructionsAccepted = v ?? false),
                  activeColor: const Color(0xFF5B3DF5),
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  title: Text(
                    'I have read and understood all instructions and anti-cheating guidelines.',
                    style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B)),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        bottom: true,
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
          ),
          child: ElevatedButton(
            onPressed: _instructionsAccepted ? _startExamLoop : null,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF5B3DF5),
              disabledBackgroundColor: const Color(0xFFCBD5E1),
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(vertical: 14),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            ),
            child: Text('Start CBT Exam Now', style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w900)),
          ),
        ),
      ),
    );
  }

  Widget _ruleRow(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Text(
        text,
        style: GoogleFonts.inter(fontSize: 12, height: 1.45, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
      ),
    );
  }

  Widget _buildActiveCbtScreen() {
    final q = _questions[_currentIndex];
    final qId = q['id'].toString();
    final qType = (q['questionType'] ?? 'MCQ').toString().toUpperCase();
    final isNumeric = qType == 'NUMERIC' || qType == 'INTEGER';
    final isMulti = qType == 'MCQ_MULTI';
    final opts = (q['options'] as List<String>?) ?? [];
    final chosenVal = (_answers[qId]?['option'] ?? '').toString();
    final imgUrl = (q['imageUrl'] ?? '').toString().trim();
    final neg = num.tryParse('${_exam?['negativeMarks'] ?? 0}') ?? 0;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        final leave = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
            backgroundColor: Colors.white,
            title: const Text('Leave Exam?'),
            content: const Text('Your progress is saved. Do you want to submit or exit temporarily?'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Stay')),
              TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Exit')),
            ],
          ),
        );
        if (leave == true && mounted) {
          await _flushHeartbeat();
          if (mounted) Navigator.pop(context);
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFFF4F7FC),
        appBar: AppBar(
          elevation: 0,
          foregroundColor: Colors.white,
          automaticallyImplyLeading: false,
          flexibleSpace: Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(colors: [Color(0xFF5B3DF5), Color(0xFF7B3DF5)]),
            ),
          ),
          title: Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: _timeLeft <= 300 ? const Color(0xFFE11D48) : Colors.white.withOpacity(0.18),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.timer_rounded, size: 15, color: Colors.white),
                    const SizedBox(width: 5),
                    Text(
                      _formatClock(_timeLeft),
                      style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 14, color: Colors.white),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              if (!widget.isStaffPreview && _warnings > 0)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEECEF),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    'W: $_warnings/3',
                    style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w900, color: const Color(0xFFE11D48)),
                  ),
                ),
            ],
          ),
          actions: [
            IconButton(
              onPressed: _openPaletteSheet,
              icon: const Icon(Icons.grid_view_rounded),
              tooltip: 'Question Palette',
            ),
            Padding(
              padding: const EdgeInsets.only(right: 10, top: 8, bottom: 8),
              child: ElevatedButton(
                onPressed: _isSubmitting ? null : () => _submitExam(),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF16A34A),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: Text(_isSubmitting ? '...' : 'Submit', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 12)),
              ),
            ),
          ],
        ),
        body: Column(
          children: [
            if (_sectionTabs.length > 1)
              Container(
                color: Colors.white,
                height: 44,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: ['ALL', ..._sectionTabs].map((sec) {
                    final active = _activeSection == sec;
                    return Padding(
                      padding: const EdgeInsets.only(right: 8, top: 6, bottom: 6),
                      child: ChoiceChip(
                        label: Text(sec, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800, color: active ? Colors.white : const Color(0xFF334155))),
                        selected: active,
                        selectedColor: const Color(0xFF5B3DF5),
                        backgroundColor: const Color(0xFFF1F5F9),
                        onSelected: (_) {
                          setState(() => _activeSection = sec);
                          if (sec != 'ALL') {
                            final matchIdx = _questions.indexWhere((item) {
                              final ch = (item['chapterName'] ?? '').toString().trim();
                              final s = ch.contains(':') ? ch.split(':').first.trim() : ch;
                              return s == sec;
                            });
                            if (matchIdx >= 0) _jumpToQuestion(matchIdx);
                          }
                        },
                      ),
                    );
                  }).toList(),
                ),
              ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  // Question Metadata Bar
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Wrap(
                      alignment: WrapAlignment.spaceBetween,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              'Question ${_currentIndex + 1} / ${_questions.length}',
                              style: GoogleFonts.outfit(fontSize: 14, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: isMulti
                                    ? const Color(0xFFF3EEFF)
                                    : isNumeric
                                        ? const Color(0xFFEAF3FF)
                                        : const Color(0xFFF1F5F9),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                isMulti
                                    ? 'Multi-Correct'
                                    : isNumeric
                                        ? 'Numerical'
                                        : qType == 'ASSERTION_REASON'
                                            ? 'Assertion & Reason'
                                            : qType,
                                style: GoogleFonts.inter(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w800,
                                  color: isMulti
                                      ? const Color(0xFF7C3AED)
                                      : isNumeric
                                          ? const Color(0xFF0284C7)
                                          : const Color(0xFF475569),
                                ),
                              ),
                            ),
                          ],
                        ),
                        Text(
                          '+${q['marks'] ?? 4}${neg > 0 ? ' / -$neg' : ' (No Neg)'}',
                          style: GoogleFonts.outfit(fontSize: 12, fontWeight: FontWeight.w900, color: const Color(0xFF16A34A)),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 12),

                  // Question Body Card
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        ExamMathText(
                          text: (q['questionText'] ?? '').toString(),
                          style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w700, height: 1.5, color: const Color(0xFF0F172A)),
                        ),
                        if (imgUrl.isNotEmpty) ...[
                          const SizedBox(height: 12),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: CustomNetworkImage(
                              ApiService.getImageUrl(imgUrl),
                              fit: BoxFit.contain,
                              errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),

                  const SizedBox(height: 14),

                  if (isNumeric)
                    _buildNumericKeypad(qId, chosenVal)
                  else if (isMulti)
                    _buildMultiOptions(qId, opts, chosenVal)
                  else
                    _buildSingleOptions(qId, opts, chosenVal),
                ],
              ),
            ),
          ],
        ),
        bottomNavigationBar: SafeArea(
          bottom: true,
          child: Container(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
            ),
            child: Row(
              children: [
                OutlinedButton(
                  onPressed: () {
                    final has = ((_answers[qId]?['option'] ?? '').toString().trim()).isNotEmpty;
                    setState(() {
                      _statuses[qId] = has ? 'answered_marked_review' : 'marked_review';
                    });
                    if (_currentIndex < _questions.length - 1) {
                      _jumpToQuestion(_currentIndex + 1);
                    }
                  },
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF7C3AED),
                    side: const BorderSide(color: Color(0xFFDDD4FE)),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: Text('Review', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 12)),
                ),
                const SizedBox(width: 8),
                OutlinedButton(
                  onPressed: () => _setAnswerValue(qId, ''),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF64748B),
                    side: const BorderSide(color: Color(0xFFE2E8F0)),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: Text('Clear', style: GoogleFonts.inter(fontWeight: FontWeight.w700, fontSize: 12)),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: ElevatedButton(
                    onPressed: () {
                      final has = ((_answers[qId]?['option'] ?? '').toString().trim()).isNotEmpty;
                      setState(() {
                        _statuses[qId] = has ? 'answered' : 'not_answered';
                      });
                      if (_currentIndex < _questions.length - 1) {
                        _jumpToQuestion(_currentIndex + 1);
                      } else {
                        _submitExam();
                      }
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF5B3DF5),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: Text(
                      _currentIndex < _questions.length - 1 ? 'Save & Next →' : 'Save & Submit',
                      style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 13),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSingleOptions(String qId, List<String> opts, String chosenVal) {
    return Column(
      children: List.generate(opts.length, (i) {
        final opt = opts[i];
        final label = String.fromCharCode(65 + i);
        final selected = chosenVal == opt;
        return GestureDetector(
          onTap: () => _setAnswerValue(qId, opt),
          child: Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: selected ? const Color(0xFFEEF2FF) : Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: selected ? const Color(0xFF5B3DF5) : const Color(0xFFE2E8F0),
                width: selected ? 2 : 1.2,
              ),
            ),
            child: Row(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: selected ? const Color(0xFF5B3DF5) : const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    label,
                    style: GoogleFonts.outfit(
                      fontWeight: FontWeight.w900,
                      fontSize: 13,
                      color: selected ? Colors.white : const Color(0xFF334155),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: ExamMathText(
                    text: opt,
                    style: GoogleFonts.inter(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      }),
    );
  }

  Widget _buildMultiOptions(String qId, List<String> opts, String chosenVal) {
    final selectedLetters = _getSelectedMultiLetters(chosenVal, opts);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: const Color(0xFFF3EEFF),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFDDD4FE)),
          ),
          child: Text(
            'Multiple options can be correct. Partial marks awarded if no wrong option is selected.',
            style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w700, color: const Color(0xFF6D28D9)),
          ),
        ),
        ...List.generate(opts.length, (i) {
          final opt = opts[i];
          final label = String.fromCharCode(65 + i);
          final selected = selectedLetters.contains(label);
          return GestureDetector(
            onTap: () {
              final next = Set<String>.from(selectedLetters);
              if (next.contains(label)) {
                next.remove(label);
              } else {
                next.add(label);
              }
              final sorted = next.toList()..sort();
              _setAnswerValue(qId, sorted.join(','));
            },
            child: Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: selected ? const Color(0xFFF5F3FF) : Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: selected ? const Color(0xFF7C3AED) : const Color(0xFFE2E8F0),
                  width: selected ? 2 : 1.2,
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 32,
                    height: 32,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: selected ? const Color(0xFF7C3AED) : const Color(0xFFF1F5F9),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: selected
                        ? const Icon(Icons.check_rounded, size: 18, color: Colors.white)
                        : const SizedBox.shrink(),
                  ),
                  const SizedBox(width: 8),
                  Text('($label)', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 13, color: const Color(0xFF475569))),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ExamMathText(
                      text: opt,
                      style: GoogleFonts.inter(fontSize: 15, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                    ),
                  ),
                ],
              ),
            ),
          );
        }),
      ],
    );
  }

  Widget _buildNumericKeypad(String qId, String currentVal) {
    void press(String key) {
      if (key == 'CLEAR') {
        _setAnswerValue(qId, '');
      } else if (key == 'BACK') {
        if (currentVal.isNotEmpty) {
          _setAnswerValue(qId, currentVal.substring(0, currentVal.length - 1));
        }
      } else if (key == '-') {
        _setAnswerValue(qId, currentVal.startsWith('-') ? currentVal.substring(1) : '-$currentVal');
      } else if (key == '.') {
        if (!currentVal.contains('.')) {
          _setAnswerValue(qId, currentVal.isEmpty ? '0.' : '$currentVal.');
        }
      } else {
        _setAnswerValue(qId, '$currentVal$key');
      }
    }

    final keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', '.'];

    return Container(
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
            'NUMERICAL ANSWER',
            style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w800, color: const Color(0xFF64748B)),
          ),
          const SizedBox(height: 8),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFF5B3DF5), width: 1.5),
            ),
            child: Text(
              currentVal.isEmpty ? 'Tap keypad to enter value...' : currentVal,
              style: GoogleFonts.outfit(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                color: currentVal.isEmpty ? const Color(0xFF94A3B8) : const Color(0xFF0F172A),
              ),
            ),
          ),
          const SizedBox(height: 12),
          GridView.count(
            crossAxisCount: 3,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: 8,
            mainAxisSpacing: 8,
            childAspectRatio: 2.1,
            children: keys.map((k) {
              return ElevatedButton(
                onPressed: () => press(k),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFFF8FAFC),
                  foregroundColor: const Color(0xFF0F172A),
                  elevation: 0,
                  side: const BorderSide(color: Color(0xFFE2E8F0)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: Text(k, style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w900)),
              );
            }).toList(),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: () => press('BACK'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFFD97706),
                    backgroundColor: const Color(0xFFFFF4E5),
                    side: const BorderSide(color: Color(0xFFFDE2BA)),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: const Text('Backspace'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton(
                  onPressed: () => press('CLEAR'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFFE11D48),
                    backgroundColor: const Color(0xFFFEECEF),
                    side: const BorderSide(color: Color(0xFFFBD0D8)),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: const Text('Clear'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
