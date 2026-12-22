import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';

import '../../config/branding.dart';
import '../../services/api_service.dart';
import '../../widgets/latex_preview_widget.dart';

class McqPaperGeneratorScreen extends StatefulWidget {
  final String? paperId;

  const McqPaperGeneratorScreen({super.key, this.paperId});

  @override
  State<McqPaperGeneratorScreen> createState() =>
      _McqPaperGeneratorScreenState();
}

class _McqPaperGeneratorScreenState extends State<McqPaperGeneratorScreen> {
  String? _paperId;
  bool _isLoadingPaper = false;
  bool _isSaving = false;
  bool _isGenerating = false;
  bool _isSolving = false;

  // 'split' = Top Editor / Bottom Preview, 'editor', 'preview'
  String _viewMode = 'split';
  bool _isDoubleColumn = true;
  bool _showAnswerKey = false;

  // Metadata matching Web MCQ_DATA_V2
  String _examName = 'OBJECTIVE GRAND TEST';
  String _examClass = 'Class 10';
  String _examDate = '';
  String _maxMarks = '100';
  String _time = '3 Hours';
  String _instructions =
      'Each question carries 1 mark. Choose the single most appropriate option (A, B, C, or D).';
  String _fontSizePreset = 'medium'; // small | medium | large | xlarge

  // Subjects & content
  List<String> _subjects = ['Maths', 'Physics', 'Chemistry'];
  String _activeSubject = 'Maths';
  Map<String, String> _subjectContents = {
    'Maths': '',
    'Physics': '',
    'Chemistry': '',
  };
  Map<String, Map<String, String>> _answerKeys = {};
  Map<String, dynamic> _inlineImages = {};

  final TextEditingController _editorCtrl = TextEditingController();
  final TextEditingController _aiPromptCtrl = TextEditingController();
  final ImagePicker _picker = ImagePicker();

  double get _fontSize {
    switch (_fontSizePreset) {
      case 'small':
        return 11.5;
      case 'large':
        return 14.5;
      case 'xlarge':
        return 16.0;
      default:
        return 13.0;
    }
  }

  @override
  void initState() {
    super.initState();
    _paperId = widget.paperId;
    if (_paperId != null && _paperId!.isNotEmpty) {
      _loadPaper(_paperId!);
    } else {
      _syncControllerFromSubject();
    }
  }

  @override
  void dispose() {
    _editorCtrl.dispose();
    _aiPromptCtrl.dispose();
    super.dispose();
  }

  void _syncControllerFromSubject() {
    final content = _subjectContents[_activeSubject] ?? '';
    _editorCtrl.value = TextEditingValue(
      text: content,
      selection: TextSelection.collapsed(offset: content.length),
    );
  }

  void _commitEditor() {
    _subjectContents[_activeSubject] = _editorCtrl.text;
  }

  Future<void> _loadPaper(String id) async {
    setState(() => _isLoadingPaper = true);
    try {
      final res = await ApiService.get('/api/generated-papers/$id');
      if (!mounted) return;
      if (res is Map) {
        final paper = Map<String, dynamic>.from(res);
        _examName = (paper['examName'] ?? _examName).toString();
        _examClass = (paper['examClass'] ?? _examClass).toString();
        _examDate = (paper['examDate'] ?? '').toString();
        _time = (paper['time'] ?? _time).toString();
        _instructions = (paper['instructions'] ?? _instructions).toString();

        final rawSubj = (paper['examSubject'] ?? '').toString();
        if (rawSubj.trim().isNotEmpty) {
          _subjects = rawSubj
              .split(',')
              .map((s) => s.trim())
              .where((s) => s.isNotEmpty)
              .toList();
        }

        final rawContent = (paper['content'] ?? '').toString();
        const prefix = '<!--MCQ_DATA_V2-->\n';
        if (rawContent.startsWith(prefix)) {
          try {
            final data =
                jsonDecode(rawContent.substring(prefix.length)) as Map<String, dynamic>;
            if (data['subjectContents'] is Map) {
              _subjectContents = (data['subjectContents'] as Map).map(
                (k, v) => MapEntry(k.toString(), v?.toString() ?? ''),
              );
              if (_subjects.isEmpty && _subjectContents.isNotEmpty) {
                _subjects = _subjectContents.keys.toList();
              }
            }
            if (data['inlineImages'] is Map) {
              _inlineImages = Map<String, dynamic>.from(data['inlineImages'] as Map);
            }
            if (data['answerKeys'] is Map) {
              _answerKeys = {};
              (data['answerKeys'] as Map).forEach((subj, mapVal) {
                if (mapVal is Map) {
                  _answerKeys[subj.toString()] = mapVal.map(
                    (qk, qv) => MapEntry(qk.toString(), qv?.toString() ?? ''),
                  );
                }
              });
            }
            if (data['settings'] is Map) {
              final s = data['settings'] as Map;
              if (s['fontSize'] != null) _fontSizePreset = s['fontSize'].toString();
              if (s['maxMarks'] != null) _maxMarks = s['maxMarks'].toString();
              if (s['time'] != null) _time = s['time'].toString();
            }
          } catch (_) {}
        } else if (rawContent.trim().isNotEmpty) {
          if (_subjects.isEmpty) _subjects = ['General'];
          _subjectContents[_subjects.first] = rawContent;
        }

        if (_subjects.isEmpty) _subjects = ['Maths'];
        _activeSubject = _subjects.first;
        _syncControllerFromSubject();
      }
    } catch (_) {
      if (mounted) _showSnack('Failed to load MCQ paper.', isError: true);
    } finally {
      if (mounted) setState(() => _isLoadingPaper = false);
    }
  }

  String _serializeMcqContent() {
    _commitEditor();
    final filteredContents = <String, String>{};
    for (final s in _subjects) {
      filteredContents[s] = _subjectContents[s] ?? '';
    }
    final data = {
      'subjectContents': filteredContents,
      'inlineImages': _inlineImages,
      'answerKeys': _answerKeys,
      'settings': {
        'fontSize': _fontSizePreset,
        'questionSpacing': 'normal',
        'showPaperHeader': true,
        'maxMarks': _maxMarks,
        'time': _time,
        'headerSubject': _subjects.join(', '),
        'schoolName': Branding.activeSchoolName,
      },
    };
    return '<!--MCQ_DATA_V2-->\n${jsonEncode(data)}';
  }

  Future<void> _savePaper() async {
    if (_isSaving) return;
    _commitEditor();
    setState(() => _isSaving = true);
    try {
      final body = {
        'examName': _examName.trim().isEmpty ? 'Untitled MCQ Paper' : _examName.trim(),
        'examClass': _examClass.trim(),
        'examSubject': _subjects.join(', '),
        'examDate': _examDate.trim(),
        'time': _time.trim(),
        'instructions': _instructions.trim(),
        'content': _serializeMcqContent(),
      };
      final dynamic res = (_paperId != null && _paperId!.isNotEmpty)
          ? await ApiService.put('/api/generated-papers/$_paperId', body)
          : await ApiService.post('/api/generated-papers', body);

      if (!mounted) return;
      if (res is Map && res['id'] != null) {
        _paperId = res['id'].toString();
        _showSnack('MCQ paper saved successfully!');
      } else {
        _showSnack('Failed to save MCQ paper.', isError: true);
      }
    } catch (_) {
      if (mounted) _showSnack('Error saving MCQ paper.', isError: true);
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  int _getMaxQuestionNumber(String text) {
    final regex = RegExp(r'(?:^|\n)\s*(\d+)[\.\)]\s+');
    int maxNum = 0;
    for (final m in regex.allMatches(text)) {
      final val = int.tryParse(m.group(1) ?? '0') ?? 0;
      if (val > maxNum) maxNum = val;
    }
    return maxNum;
  }

  Future<void> _generateMcqsWithAi() async {
    final prompt = _aiPromptCtrl.text.trim();
    if (prompt.isEmpty) {
      _showSnack('Please enter topic or paste MCQ text.', isError: true);
      return;
    }
    if (_isGenerating) return;
    _commitEditor();
    setState(() => _isGenerating = true);

    try {
      final res = await ApiService.post('/api/questions/import-ai', {
        'text': prompt,
        'subject': _activeSubject,
        'aiModel': 'gemini',
      });

      if (!mounted) return;
      final list = (res is Map && res['questions'] is List)
          ? res['questions'] as List
          : <dynamic>[];

      if (list.isEmpty) {
        _showSnack('AI did not return MCQs. Try refining your prompt.',
            isError: true);
      } else {
        final existing = (_subjectContents[_activeSubject] ?? '').trim();
        int nextNum = _getMaxQuestionNumber(existing) + 1;
        final buf = StringBuffer();
        for (final raw in list) {
          if (raw is! Map) continue;
          final qText = (raw['questionText'] ?? '').toString().trim();
          final a = (raw['optionA'] ?? '').toString().trim();
          final b = (raw['optionB'] ?? '').toString().trim();
          final c = (raw['optionC'] ?? '').toString().trim();
          final d = (raw['optionD'] ?? '').toString().trim();
          buf.writeln('$nextNum. $qText');
          if (a.isNotEmpty) buf.writeln('(A) $a');
          if (b.isNotEmpty) buf.writeln('(B) $b');
          if (c.isNotEmpty) buf.writeln('(C) $c');
          if (d.isNotEmpty) buf.writeln('(D) $d');
          buf.writeln();
          nextNum++;
        }
        final appended = buf.toString().trim();
        setState(() {
          _subjectContents[_activeSubject] =
              existing.isEmpty ? appended : '$existing\n\n$appended';
          _syncControllerFromSubject();
          _aiPromptCtrl.clear();
        });
        _showSnack('Added ${list.length} MCQs to $_activeSubject!');
      }
    } catch (_) {
      if (mounted) _showSnack('AI MCQ generation failed.', isError: true);
    } finally {
      if (mounted) setState(() => _isGenerating = false);
    }
  }

  Future<void> _solveAnswerKeyWithAi() async {
    _commitEditor();
    final hasAny = _subjectContents.values.any((v) => v.trim().isNotEmpty);
    if (!hasAny) {
      _showSnack('Add some MCQs first to generate the answer key.', isError: true);
      return;
    }
    setState(() => _isSolving = true);
    try {
      final res = await ApiService.post('/api/questions/solve-ai', {
        'subjectContents': _subjectContents,
        'provider': 'gemini',
      });
      if (!mounted) return;
      if (res is Map && res['answerKey'] is Map) {
        final newKeys = <String, Map<String, String>>{};
        (res['answerKey'] as Map).forEach((subj, mapVal) {
          if (mapVal is Map) {
            newKeys[subj.toString()] = mapVal.map(
              (qk, qv) => MapEntry(qk.toString(), qv?.toString() ?? ''),
            );
          }
        });
        setState(() {
          _answerKeys = newKeys;
          _showAnswerKey = true;
        });
        _showSnack('Answer key generated!');
      } else {
        _showSnack('Could not solve MCQs right now.', isError: true);
      }
    } catch (_) {
      if (mounted) _showSnack('Answer key generation failed.', isError: true);
    } finally {
      if (mounted) setState(() => _isSolving = false);
    }
  }

  Future<void> _insertImageFromGallery() async {
    try {
      final XFile? file = await _picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 70,
        maxWidth: 900,
      );
      if (file == null) return;
      final bytes = await file.readAsBytes();
      final ext = file.name.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
      final tag = '\n[IMAGE:data:image/$ext;base64,${base64Encode(bytes)}]\n';
      final current = _editorCtrl.text;
      final pos = _editorCtrl.selection.baseOffset.clamp(0, current.length);
      final updated = current.replaceRange(pos, pos, tag);
      setState(() {
        _editorCtrl.value = TextEditingValue(
          text: updated,
          selection: TextSelection.collapsed(offset: pos + tag.length),
        );
        _commitEditor();
      });
      _showSnack('Image inserted!');
    } catch (_) {
      _showSnack('Could not pick image.', isError: true);
    }
  }

  void _addSubjectDialog() {
    final ctrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: Text('Add Subject Tab', style: GoogleFonts.outfit(fontWeight: FontWeight.bold)),
        content: TextField(
          controller: ctrl,
          decoration: InputDecoration(
            hintText: 'e.g. Biology, Reasoning',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF00114F)),
            onPressed: () {
              final s = ctrl.text.trim();
              if (s.isNotEmpty && !_subjects.contains(s)) {
                _commitEditor();
                setState(() {
                  _subjects.add(s);
                  _subjectContents[s] = '';
                  _activeSubject = s;
                  _syncControllerFromSubject();
                });
              }
              Navigator.pop(ctx);
            },
            child: const Text('Add', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  void _openSettingsSheet() {
    final nameCtrl = TextEditingController(text: _examName);
    final classCtrl = TextEditingController(text: _examClass);
    final marksCtrl = TextEditingController(text: _maxMarks);
    final timeCtrl = TextEditingController(text: _time);
    final dateCtrl = TextEditingController(text: _examDate);
    final instrCtrl = TextEditingController(text: _instructions);
    String tempFont = _fontSizePreset;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => SafeArea(
          bottom: true,
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              20,
              16,
              20,
              MediaQuery.of(ctx).viewInsets.bottom + 18,
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('MCQ Paper Settings', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 12),
                  _field(nameCtrl, 'Exam Title'),
                  const SizedBox(height: 10),
                  Row(children: [
                    Expanded(child: _field(classCtrl, 'Class')),
                    const SizedBox(width: 10),
                    Expanded(child: _field(marksCtrl, 'Max Marks')),
                  ]),
                  const SizedBox(height: 10),
                  Row(children: [
                    Expanded(child: _field(timeCtrl, 'Duration')),
                    const SizedBox(width: 10),
                    Expanded(child: _field(dateCtrl, 'Date')),
                  ]),
                  const SizedBox(height: 10),
                  _field(instrCtrl, 'Instructions', maxLines: 2),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    value: tempFont,
                    decoration: InputDecoration(
                      labelText: 'Font Size Preset',
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    items: const ['small', 'medium', 'large', 'xlarge']
                        .map((p) => DropdownMenuItem(value: p, child: Text(p.toUpperCase())))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setModal(() => tempFont = v);
                    },
                  ),
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    height: 46,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF00114F),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      onPressed: () {
                        setState(() {
                          _examName = nameCtrl.text.trim();
                          _examClass = classCtrl.text.trim();
                          _maxMarks = marksCtrl.text.trim();
                          _time = timeCtrl.text.trim();
                          _examDate = dateCtrl.text.trim();
                          _instructions = instrCtrl.text.trim();
                          _fontSizePreset = tempFont;
                        });
                        Navigator.pop(ctx);
                      },
                      child: Text('Apply', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _field(TextEditingController c, String label, {int maxLines = 1}) {
    return TextField(
      controller: c,
      maxLines: maxLines,
      decoration: InputDecoration(
        labelText: label,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      ),
    );
  }

  void _showSnack(String msg, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg, style: GoogleFonts.poppins(fontWeight: FontWeight.w500)),
        backgroundColor: isError ? const Color(0xFFE11D48) : const Color(0xFF10B981),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F9),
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
          'MCQ Paper Generator',
          style: GoogleFonts.outfit(color: Colors.white, fontSize: 18.5, fontWeight: FontWeight.bold),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.tune_rounded),
            onPressed: _openSettingsSheet,
            tooltip: 'Settings',
          ),
          IconButton(
            icon: _isSaving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                  )
                : const Icon(Icons.save_rounded),
            onPressed: _isSaving ? null : _savePaper,
            tooltip: 'Save MCQ Paper',
          ),
        ],
      ),
      body: _isLoadingPaper
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)))
          : Column(
              children: [
                // View Mode Switcher + Subject Tabs
                Container(
                  color: Colors.white,
                  padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          _modeChip('Split', 'split', Icons.view_agenda_rounded),
                          const SizedBox(width: 8),
                          _modeChip('Editor', 'editor', Icons.edit_note_rounded),
                          const SizedBox(width: 8),
                          _modeChip('Preview', 'preview', Icons.preview_rounded),
                        ],
                      ),
                      const SizedBox(height: 8),
                      SizedBox(
                        height: 34,
                        child: ListView(
                          scrollDirection: Axis.horizontal,
                          children: [
                            for (final subj in _subjects)
                              Padding(
                                padding: const EdgeInsets.only(right: 6),
                                child: ChoiceChip(
                                  label: Text(
                                    subj,
                                    style: GoogleFonts.poppins(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w600,
                                      color: subj == _activeSubject ? Colors.white : const Color(0xFF334155),
                                    ),
                                  ),
                                  selected: subj == _activeSubject,
                                  selectedColor: const Color(0xFF059669),
                                  backgroundColor: const Color(0xFFF1F5F9),
                                  onSelected: (_) {
                                    _commitEditor();
                                    setState(() {
                                      _activeSubject = subj;
                                      _syncControllerFromSubject();
                                    });
                                  },
                                ),
                              ),
                            ActionChip(
                              avatar: const Icon(Icons.add_rounded, size: 15, color: Color(0xFF00114F)),
                              label: Text('Subject', style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600)),
                              backgroundColor: const Color(0xFFEEF2FF),
                              onPressed: _addSubjectDialog,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const Divider(height: 1, color: Color(0xFFE2E8F0)),
                Expanded(
                  child: Column(
                    children: [
                      if (_viewMode != 'preview')
                        Expanded(
                          flex: _viewMode == 'editor' ? 1 : 5,
                          child: _buildEditor(),
                        ),
                      if (_viewMode == 'split')
                        Container(height: 6, width: double.infinity, color: const Color(0xFFCBD5E1)),
                      if (_viewMode != 'editor')
                        Expanded(
                          flex: _viewMode == 'preview' ? 1 : 5,
                          child: _buildPreview(),
                        ),
                    ],
                  ),
                ),
              ],
            ),
    );
  }

  Widget _modeChip(String label, String mode, IconData icon) {
    final active = _viewMode == mode;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _viewMode = mode),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 7),
          decoration: BoxDecoration(
            color: active ? const Color(0xFF00114F) : const Color(0xFFF1F5F9),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 15, color: active ? Colors.white : const Color(0xFF475569)),
              const SizedBox(width: 5),
              Text(
                label,
                style: GoogleFonts.poppins(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: active ? Colors.white : const Color(0xFF475569),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEditor() {
    return Container(
      color: Colors.white,
      padding: const EdgeInsets.all(12),
      child: Column(
        children: [
          // Quick AI Append Bar
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _aiPromptCtrl,
                  style: GoogleFonts.poppins(fontSize: 12.5),
                  decoration: InputDecoration(
                    hintText: 'AI topic or paste text to add MCQs...',
                    hintStyle: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF94A3B8)),
                    filled: true,
                    fillColor: const Color(0xFFF1F5F9),
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(10),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 6),
              ElevatedButton(
                onPressed: _isGenerating ? null : _generateMcqsWithAi,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF4F46E5),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: _isGenerating
                    ? const SizedBox(
                        width: 15,
                        height: 15,
                        child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                      )
                    : Text('+ AI', style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 12.5)),
              ),
              const SizedBox(width: 6),
              IconButton(
                icon: const Icon(Icons.image_outlined, color: Color(0xFF059669)),
                onPressed: _insertImageFromGallery,
                tooltip: 'Insert Image',
              ),
            ],
          ),
          const SizedBox(height: 8),
          Expanded(
            child: Container(
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                border: Border.all(color: const Color(0xFFCBD5E1)),
                borderRadius: BorderRadius.circular(12),
              ),
              child: TextField(
                controller: _editorCtrl,
                maxLines: null,
                expands: true,
                textAlignVertical: TextAlignVertical.top,
                style: GoogleFonts.firaCode(fontSize: 12.5),
                decoration: InputDecoration(
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.all(12),
                  hintText: '1. What is the SI unit of Force?\n(A) Joule\n(B) Newton\n(C) Watt\n(D) Pascal',
                  hintStyle: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF94A3B8)),
                ),
                onChanged: (_) {
                  _commitEditor();
                  setState(() {});
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPreview() {
    _commitEditor();
    final activeText = _subjectContents[_activeSubject] ?? '';
    final subjKeys = _answerKeys[_activeSubject] ?? {};

    return Container(
      color: const Color(0xFFE2E8F0),
      width: double.infinity,
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            color: const Color(0xFF1E293B),
            child: Row(
              children: [
                Text(
                  '$_activeSubject PREVIEW',
                  style: GoogleFonts.poppins(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700),
                ),
                const Spacer(),
                InkWell(
                  onTap: () => setState(() => _isDoubleColumn = !_isDoubleColumn),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: _isDoubleColumn ? const Color(0xFF059669) : Colors.white24,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      _isDoubleColumn ? '2-Col' : '1-Col',
                      style: GoogleFonts.poppins(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w600),
                    ),
                  ),
                ),
                const SizedBox(width: 6),
                InkWell(
                  onTap: _isSolving ? null : _solveAnswerKeyWithAi,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: const Color(0xFF4F46E5),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      _isSolving ? 'Solving...' : 'Answer Key',
                      style: GoogleFonts.poppins(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w600),
                    ),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(
                12,
                12,
                12,
                20 + MediaQuery.of(context).padding.bottom,
              ),
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  boxShadow: [
                    BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 12, offset: const Offset(0, 4)),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      Branding.activeSchoolName.toUpperCase(),
                      textAlign: TextAlign.center,
                      style: GoogleFonts.notoSerif(fontSize: 13.5, fontWeight: FontWeight.w800, color: const Color(0xFF00114F)),
                    ),
                    Text(
                      _examName.toUpperCase(),
                      textAlign: TextAlign.center,
                      style: GoogleFonts.notoSerif(fontSize: 15.5, fontWeight: FontWeight.w700),
                    ),
                    Text(
                      '$_examClass • $_activeSubject • $_maxMarks M • $_time',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
                    ),
                    const Divider(height: 16, color: Color(0xFF0F172A)),
                    LatexPreviewWidget(
                      text: activeText,
                      isDoubleColumn: _isDoubleColumn,
                      fontSize: _fontSize,
                      optionFontSize: (_fontSize - 1).clamp(10, 18),
                    ),
                    if (_showAnswerKey && subjKeys.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      const Divider(color: Color(0xFF00114F)),
                      Text(
                        'ANSWER KEY — $_activeSubject',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.outfit(fontSize: 13.5, fontWeight: FontWeight.w800, color: const Color(0xFF00114F)),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: subjKeys.entries
                            .map(
                              (e) => Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFEEF2FF),
                                  borderRadius: BorderRadius.circular(6),
                                  border: Border.all(color: const Color(0xFFC7D2FE)),
                                ),
                                child: Text(
                                  '${e.key}: ${e.value}',
                                  style: GoogleFonts.poppins(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                    color: const Color(0xFF3730A3),
                                  ),
                                ),
                              ),
                            )
                            .toList(),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
