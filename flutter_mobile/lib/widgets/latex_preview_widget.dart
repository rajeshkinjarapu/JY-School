import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Cross-platform (Android, iOS, Chrome Web) rich question paper preview widget.
/// Replaces the unstable TeXView platform-view box so there are zero red error
/// boxes or layout overflows when rendering inside scrollable previews.
class LatexPreviewWidget extends StatelessWidget {
  final String text;
  final TextStyle? textStyle;
  final bool isSelectable;
  final bool isDoubleColumn;
  final double fontSize;
  final double optionFontSize;

  const LatexPreviewWidget({
    super.key,
    required this.text,
    this.textStyle,
    this.isSelectable = false,
    this.isDoubleColumn = false,
    this.fontSize = 13.5,
    this.optionFontSize = 12.5,
  });

  @override
  Widget build(BuildContext context) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 20),
        child: Center(
          child: Text(
            'Your formatted question paper preview will appear here.',
            textAlign: TextAlign.center,
            style: GoogleFonts.poppins(
              color: const Color(0xFF94A3B8),
              fontSize: 12.5,
              fontStyle: FontStyle.italic,
            ),
          ),
        ),
      );
    }

    final questionGroups = _groupIntoQuestionBlocks(trimmed);
    if (isDoubleColumn && questionGroups.length >= 2) {
      final mid = (questionGroups.length / 2).ceil();
      final left = questionGroups.sublist(0, mid).expand((g) => g).toList();
      final right = questionGroups.sublist(mid).expand((g) => g).toList();
      return Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: left,
            ),
          ),
          Container(
            width: 1,
            margin: const EdgeInsets.symmetric(horizontal: 10),
            color: const Color(0xFFE2E8F0),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: right,
            ),
          ),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: questionGroups.expand((g) => g).toList(),
    );
  }

  /// Groups each question together with its options so 2-column layout never
  /// splits a single question's options across columns.
  List<List<Widget>> _groupIntoQuestionBlocks(String input) {
    final lines = input.split('\n');
    final groups = <List<String>>[];
    List<String> current = [];

    for (final raw in lines) {
      final trimmed = raw.trim();
      final isNewQuestion = RegExp(r'^\d+[\.\)]\s+').hasMatch(trimmed);
      final isSection = trimmed.startsWith(RegExp(r'^(SECTION|PART|###)', caseSensitive: false)) ||
          RegExp(r'^\\section\{.*\}$').hasMatch(trimmed);

      if ((isNewQuestion || isSection) && current.isNotEmpty) {
        groups.add(current);
        current = [];
      }
      current.add(raw);
    }
    if (current.isNotEmpty) {
      groups.add(current);
    }

    return groups.map((g) => _parseLines(g.join('\n'))).toList();
  }

  List<Widget> _parseLines(String input) {
    final lines = input.split('\n');
    final widgets = <Widget>[];
    final imageRegex = RegExp(r'\[IMAGE:(data:image/[^;]+;base64,[^\]]+)\]');

    for (final rawLine in lines) {
      final line = rawLine.trimRight();
      if (line.trim().isEmpty) {
        widgets.add(const SizedBox(height: 6));
        continue;
      }

      // Check for embedded base64 images
      final imgMatch = imageRegex.firstMatch(line);
      if (imgMatch != null) {
        final before = line.substring(0, imgMatch.start).trim();
        final dataUri = imgMatch.group(1) ?? '';
        final after = line.substring(imgMatch.end).trim();
        if (before.isNotEmpty) widgets.add(_buildFormattedLine(before));
        widgets.add(_buildBase64Image(dataUri));
        if (after.isNotEmpty) widgets.add(_buildFormattedLine(after));
        continue;
      }

      widgets.add(_buildFormattedLine(line));
    }
    return widgets;
  }

  Widget _buildBase64Image(String dataUri) {
    try {
      final commaIdx = dataUri.indexOf(',');
      if (commaIdx == -1) return const SizedBox.shrink();
      final Uint8List bytes = base64Decode(dataUri.substring(commaIdx + 1));
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Center(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 220),
              child: Image.memory(
                bytes,
                fit: BoxFit.contain,
                errorBuilder: (_, __, ___) => const SizedBox.shrink(),
              ),
            ),
          ),
        ),
      );
    } catch (_) {
      return const SizedBox.shrink();
    }
  }

  Widget _buildFormattedLine(String line) {
    final trimmed = line.trim();
    final isSection = trimmed.startsWith(RegExp(r'^(SECTION|PART|###)', caseSensitive: false)) ||
        RegExp(r'^\\section\{.*\}$').hasMatch(trimmed);
    final isOption = RegExp(r'^(\(?[A-Da-d][\)\.])\s+').hasMatch(trimmed);
    final isQuestion = RegExp(r'^\d+[\.\)]\s+').hasMatch(trimmed);

    final cleaned = trimmed
        .replaceAllMapped(RegExp(r'\\textbf\{([^}]*)\}'), (m) => '**${m[1]}**')
        .replaceAllMapped(RegExp(r'\\section\{([^}]*)\}'), (m) => m[1] ?? '')
        .replaceAll(r'\\', '\n');

    if (isSection) {
      return Padding(
        padding: const EdgeInsets.only(top: 10, bottom: 4),
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(
            color: const Color(0xFFF1F5F9),
            borderRadius: BorderRadius.circular(6),
            border: const Border(
              left: BorderSide(color: Color(0xFF00114F), width: 3),
            ),
          ),
          child: Text(
            cleaned.replaceAll('**', ''),
            style: GoogleFonts.poppins(
              fontSize: fontSize + 0.5,
              fontWeight: FontWeight.w700,
              color: const Color(0xFF0F172A),
            ),
          ),
        ),
      );
    }

    final baseStyle = textStyle ??
        GoogleFonts.notoSerif(
          fontSize: isOption ? optionFontSize : fontSize,
          fontWeight: isQuestion ? FontWeight.w600 : FontWeight.w400,
          color: const Color(0xFF0F172A),
          height: 1.45,
        );

    final spans = _buildRichSpans(cleaned, baseStyle);

    return Padding(
      padding: EdgeInsets.only(
        left: isOption ? 14 : 0,
        top: isQuestion ? 6 : 1.5,
        bottom: 1.5,
      ),
      child: isSelectable
          ? SelectableText.rich(TextSpan(children: spans))
          : RichText(text: TextSpan(children: spans)),
    );
  }

  List<InlineSpan> _buildRichSpans(String text, TextStyle baseStyle) {
    final spans = <InlineSpan>[];
    final tokenRegex = RegExp(
      r'(\*\*[^*]+\*\*|\$\$[\s\S]+?\$\$|\$[^$]+\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\))',
    );
    int lastEnd = 0;

    for (final match in tokenRegex.allMatches(text)) {
      if (match.start > lastEnd) {
        spans.add(TextSpan(
          text: text.substring(lastEnd, match.start),
          style: baseStyle,
        ));
      }

      final token = match.group(0) ?? '';
      if (token.startsWith('**') && token.endsWith('**')) {
        spans.add(TextSpan(
          text: token.substring(2, token.length - 2),
          style: baseStyle.copyWith(fontWeight: FontWeight.w700),
        ));
      } else if (token.startsWith('\$')) {
        final mathText = _prettifyLatexMath(token.replaceAll('\$', ''));
        spans.add(TextSpan(
          text: mathText,
          style: baseStyle.copyWith(
            fontStyle: FontStyle.italic,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF0F172A),
          ),
        ));
      } else if (token.startsWith(r'\(') && token.endsWith(r'\)')) {
        final inner = token.substring(2, token.length - 2);
        spans.add(TextSpan(
          text: _prettifyLatexMath(inner),
          style: baseStyle.copyWith(
            fontStyle: FontStyle.italic,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF0F172A),
          ),
        ));
      } else if (token.startsWith(r'\[') && token.endsWith(r'\]')) {
        final inner = token.substring(2, token.length - 2);
        spans.add(TextSpan(
          text: _prettifyLatexMath(inner),
          style: baseStyle.copyWith(
            fontStyle: FontStyle.italic,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF0F172A),
          ),
        ));
      }
      lastEnd = match.end;
    }

    if (lastEnd < text.length) {
      spans.add(TextSpan(
        text: text.substring(lastEnd),
        style: baseStyle,
      ));
    }
    return spans;
  }

  String _prettifyLatexMath(String expr) {
    String out = expr;
    // Run twice to resolve nested expressions like \frac{\sqrt{3}}{2}
    for (int i = 0; i < 2; i++) {
      out = out
          .replaceAllMapped(RegExp(r'\\sqrt\{([^{}]+)\}'), (m) => '√${m[1]}')
          .replaceAllMapped(RegExp(r'\\frac\{([^{}]+)\}\{([^{}]+)\}'), (m) => '${m[1]}/${m[2]}');
    }
    return out
        .replaceAll(r'\circ', '°')
        .replaceAll(r'\degree', '°')
        .replaceAll(r'\triangle', '△')
        .replaceAll(r'\angle', '∠')
        .replaceAll(r'\perp', '⊥')
        .replaceAll(r'\parallel', '∥')
        .replaceAll(r'\sin', 'sin')
        .replaceAll(r'\cos', 'cos')
        .replaceAll(r'\tan', 'tan')
        .replaceAll(r'\cot', 'cot')
        .replaceAll(r'\sec', 'sec')
        .replaceAll(r'\csc', 'csc')
        .replaceAll(r'\log', 'log')
        .replaceAll(r'\lim', 'lim')
        .replaceAll(r'\times', '×')
        .replaceAll(r'\div', '÷')
        .replaceAll(r'\pm', '±')
        .replaceAll(r'\leq', '≤')
        .replaceAll(r'\geq', '≥')
        .replaceAll(r'\neq', '≠')
        .replaceAll(r'\approx', '≈')
        .replaceAll(r'\infty', '∞')
        .replaceAll(r'\pi', 'π')
        .replaceAll(r'\theta', 'θ')
        .replaceAll(r'\alpha', 'α')
        .replaceAll(r'\beta', 'β')
        .replaceAll(r'\gamma', 'γ')
        .replaceAll(r'\Delta', 'Δ')
        .replaceAll(r'\rightarrow', '→')
        .replaceAll(r'\Rightarrow', '⇒')
        .replaceAll(r'\cdot', '·')
        .replaceAll(r'^0', '⁰')
        .replaceAll(r'^1', '¹')
        .replaceAll(r'^2', '²')
        .replaceAll(r'^3', '³')
        .replaceAll(r'\,', ' ')
        .replaceAll('{', '')
        .replaceAll('}', '')
        .trim();
  }
}
