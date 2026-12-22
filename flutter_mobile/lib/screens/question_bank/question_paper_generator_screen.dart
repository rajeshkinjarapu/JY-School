import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';

import '../../config/branding.dart';
import '../../services/api_service.dart';
import '../../widgets/latex_preview_widget.dart';

class QuestionPaperGeneratorScreen extends StatefulWidget {
  final String? paperId;

  const QuestionPaperGeneratorScreen({super.key, this.paperId});

  @override
  State<QuestionPaperGeneratorScreen> createState() =>
      _QuestionPaperGeneratorScreenState();
}

class _QuestionPaperGeneratorScreenState
    extends State<QuestionPaperGeneratorScreen> {
  String? _paperId;
  bool _isLoadingPaper = false;
  bool _isSaving = false;
  bool _isGenerating = false;
  String _generationStatus = '';

  // 0 = Manual & Sections, 1 = Full AI Generator
  int _editorTab = 0;
  // 'split' = Top Editor / Bottom Preview, 'editor', 'preview'
  String _viewMode = 'split';

  // Paper metadata
  String _examName = 'SUMMATIVE ASSESSMENT';
  String _examClass = 'Class 10';
  String _examSubject = 'Mathematics';
  String _examDate = '';
  String _maxMarks = '80';
  String _time = '3 Hours';
  String _paperLanguage = 'English';
  String _instructions =
      '1. All questions are compulsory.\n2. Read every question carefully before answering.\n3. Marks are indicated against each section.';
  double _fontSize = 13.5;
  double _instructionsFontSize = 11.5;

  // Sections data (compatible with Web BOARD_EXAM_JSON)
  List<Map<String, dynamic>> _sections = [
    {
      'id': 'sec-1',
      'name': 'SECTION - A',
      'sectionType': 'Short Answer',
      'instructions': 'Answer all questions.',
      'marksPerQuestion': '2',
      'totalQuestions': 4,
      'attemptCount': 4,
      'content': '',
    },
  ];
  int _activeSectionIdx = 0;

  final TextEditingController _sectionEditorCtrl = TextEditingController();
  final TextEditingController _aiPromptCtrl = TextEditingController();
  final ImagePicker _picker = ImagePicker();

  @override
  void initState() {
    super.initState();
    _paperId = widget.paperId;
    if (_paperId != null && _paperId!.isNotEmpty) {
      _loadPaper(_paperId!);
    } else {
      _syncControllerFromActiveSection();
    }
  }

  @override
  void dispose() {
    _sectionEditorCtrl.dispose();
    _aiPromptCtrl.dispose();
    super.dispose();
  }

  void _syncControllerFromActiveSection() {
    if (_sections.isEmpty) {
      _sectionEditorCtrl.text = '';
      return;
    }
    _activeSectionIdx = _activeSectionIdx.clamp(0, _sections.length - 1);
    final content = (_sections[_activeSectionIdx]['content'] ?? '').toString();
    _sectionEditorCtrl.value = TextEditingValue(
      text: content,
      selection: TextSelection.collapsed(offset: content.length),
    );
  }

  void _commitEditorToActiveSection() {
    if (_sections.isEmpty) return;
    _sections[_activeSectionIdx]['content'] = _sectionEditorCtrl.text;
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
        _examSubject = (paper['examSubject'] ?? _examSubject).toString();
        _examDate = (paper['examDate'] ?? '').toString();
        _time = (paper['time'] ?? _time).toString();

        final rawInstr = paper['instructions'];
        if (rawInstr is String && rawInstr.trim().isNotEmpty) {
          try {
            final parsed = jsonDecode(rawInstr);
            if (parsed is List) {
              _instructions = parsed.map((e) => e.toString()).join('\n');
            } else {
              _instructions = rawInstr;
            }
          } catch (_) {
            _instructions = rawInstr;
          }
        }

        final rawContent = (paper['content'] ?? '').toString();
        const prefix = '<!--BOARD_EXAM_JSON:';
        if (rawContent.startsWith(prefix) && rawContent.endsWith('-->')) {
          try {
            final jsonStr =
                rawContent.substring(prefix.length, rawContent.length - 3);
            final payload = jsonDecode(jsonStr) as Map<String, dynamic>;
            if (payload['maxMarks'] != null) {
              _maxMarks = payload['maxMarks'].toString();
            }
            if (payload['paperLanguage'] != null) {
              _paperLanguage = payload['paperLanguage'].toString();
            }
            if (payload['fontSize'] is num) {
              _fontSize = (payload['fontSize'] as num).toDouble().clamp(10, 22);
            }
            if (payload['instructionsFontSize'] is num) {
              _instructionsFontSize =
                  (payload['instructionsFontSize'] as num).toDouble().clamp(9, 18);
            }
            final rawSections = payload['sections'];
            if (rawSections is List && rawSections.isNotEmpty) {
              _sections = rawSections
                  .map((s) => Map<String, dynamic>.from(s as Map))
                  .toList();
            } else if ((payload['latexText'] ?? '').toString().isNotEmpty) {
              _sections = [
                {
                  'id': 'sec-1',
                  'name': 'SECTION - A',
                  'sectionType': 'Questions',
                  'instructions': 'Answer all questions.',
                  'marksPerQuestion': '1',
                  'totalQuestions': 1,
                  'attemptCount': 1,
                  'content': payload['latexText'].toString(),
                }
              ];
            }
          } catch (_) {
            _sections = [
              {
                'id': 'sec-1',
                'name': 'SECTION - A',
                'sectionType': 'Questions',
                'instructions': '',
                'marksPerQuestion': '1',
                'totalQuestions': 1,
                'attemptCount': 1,
                'content': rawContent,
              }
            ];
          }
        } else {
          _sections = [
            {
              'id': 'sec-1',
              'name': 'SECTION - A',
              'sectionType': 'Questions',
              'instructions': '',
              'marksPerQuestion': '1',
              'totalQuestions': 1,
              'attemptCount': 1,
              'content': rawContent,
            }
          ];
        }
        _activeSectionIdx = 0;
        _syncControllerFromActiveSection();
      }
    } catch (_) {
      if (mounted) _showSnack('Failed to load paper.', isError: true);
    } finally {
      if (mounted) setState(() => _isLoadingPaper = false);
    }
  }

  String _buildSerializedContent() {
    _commitEditorToActiveSection();
    final combined = _sections
        .map((s) =>
            '${s['name'] ?? ''}\n${(s['content'] ?? '').toString().trim()}')
        .join('\n\n')
        .trim();

    final payload = {
      'designVersion': 2,
      'previewSource': 'ai-sections',
      'sections': _sections,
      'latexText': combined,
      'inlineImages': <String, dynamic>{},
      'examClass': _examClass,
      'maxMarks': _maxMarks,
      'fontSize': _fontSize,
      'instructionsFontSize': _instructionsFontSize,
      'schoolName': Branding.activeSchoolName,
      'paperLanguage': _paperLanguage,
      'showHeader': true,
      'showInstructionsBox': true,
      'showSectionHeadings': true,
      'showSectionMarks': true,
    };
    return '<!--BOARD_EXAM_JSON:${jsonEncode(payload)}-->';
  }

  String _buildCombinedPreviewText() {
    _commitEditorToActiveSection();
    final buf = StringBuffer();
    for (final sec in _sections) {
      final name = (sec['name'] ?? '').toString().trim();
      final instr = (sec['instructions'] ?? '').toString().trim();
      final content = (sec['content'] ?? '').toString().trim();
      final marks = (sec['marksPerQuestion'] ?? '').toString().trim();
      if (name.isNotEmpty) {
        buf.writeln(marks.isNotEmpty ? '$name  [$marks M each]' : name);
      }
      if (instr.isNotEmpty) {
        buf.writeln(instr);
      }
      if (content.isNotEmpty) {
        buf.writeln(content);
      }
      buf.writeln();
    }
    return buf.toString().trim();
  }

  Future<void> _savePaper() async {
    if (_isSaving) return;
    _commitEditorToActiveSection();
    setState(() => _isSaving = true);
    try {
      final body = {
        'examName': _examName.trim().isEmpty ? 'Untitled Paper' : _examName.trim(),
        'examClass': _examClass.trim(),
        'examSubject': _examSubject.trim(),
        'examDate': _examDate.trim(),
        'time': _time.trim(),
        'instructions': _instructions.trim(),
        'content': _buildSerializedContent(),
      };

      final dynamic res = (_paperId != null && _paperId!.isNotEmpty)
          ? await ApiService.put('/api/generated-papers/$_paperId', body)
          : await ApiService.post('/api/generated-papers', body);

      if (!mounted) return;
      if (res is Map && res['id'] != null) {
        _paperId = res['id'].toString();
        _showSnack('Paper saved successfully!');
      } else {
        _showSnack('Failed to save paper. Please check connection.', isError: true);
      }
    } catch (_) {
      if (mounted) _showSnack('Error saving paper.', isError: true);
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  int _countExistingQuestions() {
    _commitEditorToActiveSection();
    int total = 0;
    final regex = RegExp(r'(?:^|\n)\s*(\d+)[\.\)]\s+');
    for (final sec in _sections) {
      final content = (sec['content'] ?? '').toString();
      total += regex.allMatches(content).length;
    }
    return total;
  }

  Future<void> _runAiGeneration({bool continueExisting = false}) async {
    final prompt = _aiPromptCtrl.text.trim();
    if (prompt.isEmpty) {
      _showSnack('Please enter topics, chapters or instructions first.',
          isError: true);
      return;
    }
    if (_isGenerating) return;

    _commitEditorToActiveSection();
    setState(() {
      _isGenerating = true;
      _generationStatus = continueExisting
          ? 'Continuing from existing questions...'
          : 'Planning paper blueprint...';
    });

    try {
      if (continueExisting && _sections.isNotEmpty) {
        final lastIdx = _sections.length - 1;
        final lastSec = Map<String, dynamic>.from(_sections[lastIdx]);
        final startNum = _countExistingQuestions() + 1;

        final res = await ApiService.post(
          '/api/questions/generate-academic-paper',
          {
            'mode': 'active-section',
            'activeSection': lastSec,
            'questionStartNumber': startNum,
            'includeSvgDiagrams': true,
            'promptText':
                'Continue this paper strictly starting from Question $startNum without repeating earlier questions. Request: $prompt',
            'subject': _examSubject,
            'examClass': _examClass,
            'totalMarks': (lastSec['marksPerQuestion'] ?? '2').toString(),
            'paperLanguage': _paperLanguage,
            'provider': 'gemini',
          },
        );

        if (!mounted) return;
        final generated = (res is Map ? res['content'] : null)?.toString().trim() ?? '';
        if (generated.isNotEmpty) {
          final existing = (_sections[lastIdx]['content'] ?? '').toString().trim();
          _sections[lastIdx]['content'] =
              existing.isEmpty ? generated : '$existing\n\n$generated';
          _activeSectionIdx = lastIdx;
          _syncControllerFromActiveSection();
          _editorTab = 0;
          _showSnack('Appended new questions from Q$startNum!');
        } else {
          _showSnack('AI did not return questions. Please try again.',
              isError: true);
        }
      } else {
        // Step 1: Blueprint
        final bpRes = await ApiService.post(
          '/api/questions/generate-academic-paper',
          {
            'mode': 'plan-blueprint',
            'promptText': prompt,
            'subject': _examSubject,
            'examClass': _examClass,
            'totalMarks': _maxMarks,
            'paperLanguage': _paperLanguage,
            'provider': 'gemini',
          },
        );

        if (!mounted) return;
        List<Map<String, dynamic>> plannedSections = [];
        if (bpRes is Map) {
          if ((bpRes['examName'] ?? '').toString().isNotEmpty) {
            _examName = bpRes['examName'].toString();
          }
          if (bpRes['maxMarks'] != null) {
            _maxMarks = bpRes['maxMarks'].toString();
          }
          if ((bpRes['time'] ?? '').toString().isNotEmpty) {
            _time = bpRes['time'].toString();
          }
          if ((bpRes['instructions'] ?? '').toString().isNotEmpty) {
            _instructions = bpRes['instructions'].toString();
          }
          if (bpRes['blueprint'] is List) {
            plannedSections = (bpRes['blueprint'] as List)
                .map((s) => Map<String, dynamic>.from(s as Map))
                .toList();
          }
        }

        if (plannedSections.isEmpty) {
          plannedSections = [
            {
              'id': 'sec-1',
              'name': 'SECTION - A',
              'sectionType': 'Short Answer',
              'instructions': 'Answer all questions.',
              'marksPerQuestion': '2',
              'totalQuestions': 5,
              'attemptCount': 5,
              'content': '',
            }
          ];
        }

        // Step 2: Generate each section
        int startNum = 1;
        for (int i = 0; i < plannedSections.length; i++) {
          if (!mounted) return;
          final sec = plannedSections[i];
          setState(() {
            _generationStatus =
                'Generating ${sec['name'] ?? 'Section ${i + 1}'} (${i + 1}/${plannedSections.length})...';
          });
          final secRes = await ApiService.post(
            '/api/questions/generate-academic-paper',
            {
              'mode': 'active-section',
              'activeSection': sec,
              'questionStartNumber': startNum,
              'includeSvgDiagrams': true,
              'promptText': prompt,
              'subject': _examSubject,
              'examClass': _examClass,
              'totalMarks': _maxMarks,
              'paperLanguage': _paperLanguage,
              'provider': 'gemini',
            },
          );
          final secContent =
              (secRes is Map ? secRes['content'] : null)?.toString().trim() ?? '';
          sec['content'] = secContent;
          final qCount = int.tryParse((sec['totalQuestions'] ?? '0').toString()) ?? 0;
          startNum += qCount > 0 ? qCount : 5;
        }

        if (!mounted) return;
        _sections = plannedSections;
        _activeSectionIdx = 0;
        _syncControllerFromActiveSection();
        _editorTab = 0;
        _showSnack('Question paper generated successfully!');
      }
    } catch (_) {
      if (mounted) {
        _showSnack('AI generation failed. Please try again.', isError: true);
      }
    } finally {
      if (mounted) {
        setState(() {
          _isGenerating = false;
          _generationStatus = '';
        });
      }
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
      final current = _sectionEditorCtrl.text;
      final pos = _sectionEditorCtrl.selection.baseOffset.clamp(0, current.length);
      final updated = current.replaceRange(pos, pos, tag);
      setState(() {
        _sectionEditorCtrl.value = TextEditingValue(
          text: updated,
          selection: TextSelection.collapsed(offset: pos + tag.length),
        );
        _commitEditorToActiveSection();
      });
      _showSnack('Image inserted into section!');
    } catch (_) {
      _showSnack('Could not pick image.', isError: true);
    }
  }

  void _addSection() {
    _commitEditorToActiveSection();
    final letter = String.fromCharCode(65 + (_sections.length % 26));
    setState(() {
      _sections.add({
        'id': 'sec-${DateTime.now().millisecondsSinceEpoch}',
        'name': 'SECTION - $letter',
        'sectionType': 'Long Answer',
        'instructions': 'Answer the following questions.',
        'marksPerQuestion': '4',
        'totalQuestions': 3,
        'attemptCount': 3,
        'content': '',
      });
      _activeSectionIdx = _sections.length - 1;
      _syncControllerFromActiveSection();
    });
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

  void _openSettingsSheet() {
    final nameCtrl = TextEditingController(text: _examName);
    final classCtrl = TextEditingController(text: _examClass);
    final subjCtrl = TextEditingController(text: _examSubject);
    final dateCtrl = TextEditingController(text: _examDate);
    final marksCtrl = TextEditingController(text: _maxMarks);
    final timeCtrl = TextEditingController(text: _time);
    final instrCtrl = TextEditingController(text: _instructions);
    double tempFont = _fontSize;
    double tempInstrFont = _instructionsFontSize;
    String tempLang = _paperLanguage;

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
                  const SizedBox(height: 14),
                  Text(
                    'Paper Setup & Text Sizes',
                    style: GoogleFonts.outfit(
                      fontSize: 19,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  const SizedBox(height: 14),
                  _sheetField(nameCtrl, 'Exam Title'),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(child: _sheetField(classCtrl, 'Class')),
                      const SizedBox(width: 10),
                      Expanded(child: _sheetField(subjCtrl, 'Subject')),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(child: _sheetField(marksCtrl, 'Max Marks')),
                      const SizedBox(width: 10),
                      Expanded(child: _sheetField(timeCtrl, 'Duration')),
                    ],
                  ),
                  const SizedBox(height: 10),
                  _sheetField(dateCtrl, 'Exam Date (Optional)'),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    value: tempLang,
                    decoration: InputDecoration(
                      labelText: 'Paper Language',
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    ),
                    items: const [
                      'English',
                      'Telugu',
                      'Hindi',
                      'Bilingual (English + Telugu)',
                    ].map((l) => DropdownMenuItem(value: l, child: Text(l))).toList(),
                    onChanged: (v) {
                      if (v != null) setModal(() => tempLang = v);
                    },
                  ),
                  const SizedBox(height: 10),
                  _sheetField(instrCtrl, 'General Instructions', maxLines: 3),
                  const SizedBox(height: 12),
                  Text(
                    'Question Text Size: ${tempFont.toStringAsFixed(1)}',
                    style: GoogleFonts.poppins(fontSize: 12.5, fontWeight: FontWeight.w600),
                  ),
                  Slider(
                    value: tempFont,
                    min: 10,
                    max: 20,
                    divisions: 20,
                    activeColor: const Color(0xFF00114F),
                    onChanged: (v) => setModal(() => tempFont = v),
                  ),
                  Text(
                    'General Instructions Size: ${tempInstrFont.toStringAsFixed(1)}',
                    style: GoogleFonts.poppins(fontSize: 12.5, fontWeight: FontWeight.w600),
                  ),
                  Slider(
                    value: tempInstrFont,
                    min: 9,
                    max: 16,
                    divisions: 14,
                    activeColor: const Color(0xFF4F46E5),
                    onChanged: (v) => setModal(() => tempInstrFont = v),
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    height: 46,
                    child: ElevatedButton(
                      onPressed: () {
                        setState(() {
                          _examName = nameCtrl.text.trim();
                          _examClass = classCtrl.text.trim();
                          _examSubject = subjCtrl.text.trim();
                          _examDate = dateCtrl.text.trim();
                          _maxMarks = marksCtrl.text.trim();
                          _time = timeCtrl.text.trim();
                          _instructions = instrCtrl.text.trim();
                          _fontSize = tempFont;
                          _instructionsFontSize = tempInstrFont;
                          _paperLanguage = tempLang;
                        });
                        Navigator.pop(ctx);
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF00114F),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: Text('Apply Settings', style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15)),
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

  Widget _sheetField(TextEditingController ctrl, String label, {int maxLines = 1}) {
    return TextField(
      controller: ctrl,
      maxLines: maxLines,
      style: GoogleFonts.poppins(fontSize: 13),
      decoration: InputDecoration(
        labelText: label,
        labelStyle: GoogleFonts.poppins(fontSize: 12),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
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
          'Question Paper Studio',
          style: GoogleFonts.outfit(
            color: Colors.white,
            fontSize: 18.5,
            fontWeight: FontWeight.bold,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.tune_rounded),
            tooltip: 'Settings',
            onPressed: _openSettingsSheet,
          ),
          IconButton(
            icon: _isSaving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                  )
                : const Icon(Icons.save_rounded),
            tooltip: 'Save Paper',
            onPressed: _isSaving ? null : _savePaper,
          ),
        ],
      ),
      body: _isLoadingPaper
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)))
          : Column(
              children: [
                // View Mode Switcher Bar
                Container(
                  color: Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  child: Row(
                    children: [
                      _modeChip('Split', 'split', Icons.view_agenda_rounded),
                      const SizedBox(width: 8),
                      _modeChip('Editor', 'editor', Icons.edit_note_rounded),
                      const SizedBox(width: 8),
                      _modeChip('Preview', 'preview', Icons.preview_rounded),
                    ],
                  ),
                ),
                const Divider(height: 1, color: Color(0xFFE2E8F0)),
                // Stacked Top Editor / Bottom Live Preview (Zero Overflow!)
                Expanded(
                  child: Column(
                    children: [
                      if (_viewMode != 'preview')
                        Expanded(
                          flex: _viewMode == 'editor' ? 1 : 5,
                          child: _buildEditorPanel(),
                        ),
                      if (_viewMode == 'split')
                        Container(
                          height: 6,
                          width: double.infinity,
                          color: const Color(0xFFCBD5E1),
                        ),
                      if (_viewMode != 'editor')
                        Expanded(
                          flex: _viewMode == 'preview' ? 1 : 5,
                          child: _buildPreviewPanel(),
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
              Icon(icon, size: 16, color: active ? Colors.white : const Color(0xFF475569)),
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

  Widget _buildEditorPanel() {
    final hasExistingContent = _sections.any(
      (s) => (s['content'] ?? '').toString().trim().isNotEmpty,
    );

    return Container(
      color: Colors.white,
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
      child: Column(
        children: [
          // 2 Tabs matching Web: Manual & Sections | Full AI Generator
          Container(
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(
              color: const Color(0xFFF1F5F9),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                Expanded(
                  child: _tabButton('Manual & Sections', 0, Icons.list_alt_rounded),
                ),
                Expanded(
                  child: _tabButton('Full AI Generator', 1, Icons.auto_awesome_rounded),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          if (_editorTab == 0) ...[
            // Section Tabs + Add Section + Insert Image
            SizedBox(
              height: 34,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: [
                  for (int i = 0; i < _sections.length; i++)
                    Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: ChoiceChip(
                        label: Text(
                          (_sections[i]['name'] ?? 'Sec ${i + 1}').toString(),
                          style: GoogleFonts.poppins(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: i == _activeSectionIdx ? Colors.white : const Color(0xFF334155),
                          ),
                        ),
                        selected: i == _activeSectionIdx,
                        selectedColor: const Color(0xFF4F46E5),
                        backgroundColor: const Color(0xFFF1F5F9),
                        onSelected: (_) {
                          _commitEditorToActiveSection();
                          setState(() {
                            _activeSectionIdx = i;
                            _syncControllerFromActiveSection();
                          });
                        },
                      ),
                    ),
                  ActionChip(
                    avatar: const Icon(Icons.add_rounded, size: 15, color: Color(0xFF00114F)),
                    label: Text(
                      'Section',
                      style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600),
                    ),
                    backgroundColor: const Color(0xFFEEF2FF),
                    onPressed: _addSection,
                  ),
                  const SizedBox(width: 6),
                  ActionChip(
                    avatar: const Icon(Icons.image_outlined, size: 15, color: Color(0xFF059669)),
                    label: Text(
                      '+ Image',
                      style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600, color: const Color(0xFF065F46)),
                    ),
                    backgroundColor: const Color(0xFFECFDF5),
                    onPressed: _insertImageFromGallery,
                  ),
                ],
              ),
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
                  controller: _sectionEditorCtrl,
                  maxLines: null,
                  expands: true,
                  textAlignVertical: TextAlignVertical.top,
                  style: GoogleFonts.firaCode(fontSize: 12.5, color: const Color(0xFF0F172A)),
                  decoration: InputDecoration(
                    border: InputBorder.none,
                    contentPadding: const EdgeInsets.all(12),
                    hintText: 'Type or paste questions for this section...\nExample:\n1. Define Newton\'s Second Law.\n2. Solve \$2x + 5 = 15\$.',
                    hintStyle: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF94A3B8)),
                  ),
                  onChanged: (_) {
                    _commitEditorToActiveSection();
                    setState(() {});
                  },
                ),
              ),
            ),
          ] else ...[
            Expanded(
              child: Container(
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  border: Border.all(color: const Color(0xFFCBD5E1)),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: TextField(
                  controller: _aiPromptCtrl,
                  maxLines: null,
                  expands: true,
                  textAlignVertical: TextAlignVertical.top,
                  style: GoogleFonts.poppins(fontSize: 13),
                  decoration: InputDecoration(
                    border: InputBorder.none,
                    contentPadding: const EdgeInsets.all(12),
                    hintText: 'Describe chapters, marks pattern & instructions...\nExample:\nClass 10 Science 80M — Light, Electricity, Metals. Include short and long answer sections.',
                    hintStyle: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF94A3B8)),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 8),
            if (_generationStatus.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Text(
                  _generationStatus,
                  style: GoogleFonts.poppins(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF4F46E5),
                  ),
                ),
              ),
            Row(
              children: [
                if (hasExistingContent) ...[
                  Expanded(
                    child: SizedBox(
                      height: 44,
                      child: ElevatedButton.icon(
                        onPressed: _isGenerating ? null : () => _runAiGeneration(continueExisting: true),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF059669),
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                        icon: const Icon(Icons.playlist_add_rounded, size: 18),
                        label: Text(
                          'Continue & Append',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 12.5),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                ],
                Expanded(
                  child: SizedBox(
                    height: 44,
                    child: ElevatedButton.icon(
                      onPressed: _isGenerating ? null : () => _runAiGeneration(continueExisting: false),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4F46E5),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      icon: _isGenerating
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                            )
                          : const Icon(Icons.auto_awesome_rounded, size: 18),
                      label: Text(
                        _isGenerating ? 'Generating...' : 'Generate Paper',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 13),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _tabButton(String label, int index, IconData icon) {
    final active = _editorTab == index;
    return GestureDetector(
      onTap: () => setState(() => _editorTab = index),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(
          color: active ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(10),
          boxShadow: active
              ? [BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 6)]
              : null,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 15, color: active ? const Color(0xFF4F46E5) : const Color(0xFF64748B)),
            const SizedBox(width: 5),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.poppins(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  color: active ? const Color(0xFF0F172A) : const Color(0xFF64748B),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPreviewPanel() {
    final previewText = _buildCombinedPreviewText();

    return Container(
      color: const Color(0xFFE2E8F0),
      width: double.infinity,
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
            color: const Color(0xFF1E293B),
            child: Row(
              children: [
                const Icon(Icons.picture_as_pdf_rounded, size: 15, color: Colors.white70),
                const SizedBox(width: 6),
                Text(
                  'LIVE PAPER PREVIEW',
                  style: GoogleFonts.poppins(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.6,
                  ),
                ),
                const Spacer(),
                Text(
                  '$_maxMarks Marks • $_time',
                  style: GoogleFonts.poppins(color: Colors.white70, fontSize: 10.5),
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
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.08),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      Branding.activeSchoolName.toUpperCase(),
                      textAlign: TextAlign.center,
                      style: GoogleFonts.notoSerif(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF00114F),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      _examName.toUpperCase(),
                      textAlign: TextAlign.center,
                      style: GoogleFonts.notoSerif(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      '$_examClass • $_examSubject',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.poppins(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: const Color(0xFF334155),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      alignment: WrapAlignment.spaceBetween,
                      spacing: 12,
                      runSpacing: 4,
                      children: [
                        Text(
                          'Date: ${_examDate.isEmpty ? '________' : _examDate}',
                          style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600),
                        ),
                        Text(
                          'Max Marks: $_maxMarks',
                          style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600),
                        ),
                        Text(
                          'Time: $_time',
                          style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                    const Divider(height: 16, color: Color(0xFF0F172A)),
                    if (_instructions.trim().isNotEmpty) ...[
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          border: Border.all(color: const Color(0xFFCBD5E1)),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          _instructions,
                          style: GoogleFonts.notoSerif(
                            fontSize: _instructionsFontSize,
                            fontStyle: FontStyle.italic,
                            color: const Color(0xFF334155),
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                    ],
                    LatexPreviewWidget(
                      text: previewText,
                      fontSize: _fontSize,
                    ),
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
