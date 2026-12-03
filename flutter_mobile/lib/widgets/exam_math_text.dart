import 'package:flutter/material.dart';
import 'latex_preview_widget.dart';

/// Lightweight math text widget: uses native Text for ordinary strings & simple
/// math symbols, and delegates rich LaTeX (fractions, integrals, roots, etc.)
/// to [LatexPreviewWidget] so long lists remain fast and smooth.
class ExamMathText extends StatelessWidget {
  final String text;
  final TextStyle? style;
  final int? maxLines;
  final TextOverflow? overflow;

  const ExamMathText({
    super.key,
    required this.text,
    this.style,
    this.maxLines,
    this.overflow,
  });

  static final RegExp _complexLatexPattern = RegExp(
    r'(\\frac|\\sqrt|\\int|\\sum|\\prod|\\lim|\\begin|\\left|\\right|\\matrix|\\vec|\\overline|\\underline|\[img:|\$\$|\\\[)',
    caseSensitive: false,
  );

  static String _formatReadableMath(String raw) {
    var out = raw.trim();
    if (out.isEmpty) return '';
    // Strip wrapping single $...$ or \(...\) for clean inline rendering
    out = out.replaceAll(r'\(', '').replaceAll(r'\)', '');
    out = out.replaceAll(r'$', '');
    const Map<String, String> replacements = {
      r'\times': '×',
      r'\div': '÷',
      r'\cdot': '·',
      r'\pm': '±',
      r'\mp': '∓',
      r'\le': '≤',
      r'\leq': '≤',
      r'\ge': '≥',
      r'\geq': '≥',
      r'\ne': '≠',
      r'\neq': '≠',
      r'\approx': '≈',
      r'\infty': '∞',
      r'\circ': '°',
      r'\degree': '°',
      r'\rightarrow': '→',
      r'\to': '→',
      r'\leftarrow': '←',
      r'\Rightarrow': '⇒',
      r'\Leftrightarrow': '⇔',
      r'\alpha': 'α',
      r'\beta': 'β',
      r'\gamma': 'γ',
      r'\delta': 'δ',
      r'\Delta': 'Δ',
      r'\theta': 'θ',
      r'\lambda': 'λ',
      r'\mu': 'μ',
      r'\pi': 'π',
      r'\sigma': 'σ',
      r'\omega': 'ω',
      r'\Omega': 'Ω',
      r'\varepsilon': 'ε',
      r'\epsilon': 'ε',
      '^0': '⁰',
      '^1': '¹',
      '^2': '²',
      '^3': '³',
    };
    replacements.forEach((k, v) {
      out = out.replaceAll(k, v);
    });
    return out;
  }

  @override
  Widget build(BuildContext context) {
    final raw = text.trim();
    if (raw.isEmpty) {
      return const SizedBox.shrink();
    }

    if (_complexLatexPattern.hasMatch(raw) && maxLines == null) {
      return LatexPreviewWidget(
        text: raw,
        textStyle: style,
      );
    }

    return Text(
      _formatReadableMath(raw),
      style: style,
      maxLines: maxLines,
      overflow: overflow,
    );
  }
}
