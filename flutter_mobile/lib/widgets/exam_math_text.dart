import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import '../services/api_service.dart';

/// Renders exam questions, options, and solutions with real KaTeX (identical to
/// the Web App) via a lightweight auto-sized transparent WebView whenever
/// LaTeX / math markup is present. Plain text renders natively with [Text].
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

  /// Matches any LaTeX delimiter, command, superscript, subscript, or inline
  /// image tag that deserves real KaTeX rendering.
  static final RegExp _latexPattern = RegExp(
    r'(\$\$|\$|\\\(|\\\)|\\\[|\\\]|\\[a-zA-Z]+|\^\{?[0-9a-zA-Z+\-]+\}?|_\{?[0-9a-zA-Z+\-]+\}?|!\[[^\]]*\]\([^\)]+\)|\[IMAGE:[^\]]+\])',
    caseSensitive: false,
  );

  static String _formatReadableMath(String raw) {
    var out = raw.trim();
    if (out.isEmpty) return '';

    // Strip math delimiters cleanly
    out = out.replaceAll(r'\(', '').replaceAll(r'\)', '');
    out = out.replaceAll(r'\[', '').replaceAll(r'\]', '');
    out = out.replaceAll(r'$$', '').replaceAll(r'$', '');

    // Convert simple \frac{a}{b} and \sqrt{a} for single/multi-line previews
    final sqrtRe = RegExp(r'\\sqrt\{([^{}]+)\}');
    while (sqrtRe.hasMatch(out)) {
      out = out.replaceAllMapped(sqrtRe, (m) => '√(${m.group(1)})');
    }
    final fracRe = RegExp(r'\\frac\{([^{}]+)\}\{([^{}]+)\}');
    while (fracRe.hasMatch(out)) {
      out = out.replaceAllMapped(fracRe, (m) => '(${m.group(1)}/${m.group(2)})');
    }

    // Handle braced single-digit exponents BEFORE stripping braces
    out = out
        .replaceAll(RegExp(r'\^\{0\}|\^0(?![0-9])'), '⁰')
        .replaceAll(RegExp(r'\^\{1\}|\^1(?![0-9])'), '¹')
        .replaceAll(RegExp(r'\^\{2\}|\^2(?![0-9])'), '²')
        .replaceAll(RegExp(r'\^\{3\}|\^3(?![0-9])'), '³');

    const Map<String, String> replacements = {
      r'\times': '×',
      r'\div': '÷',
      r'\cdot': '·',
      r'\pm': '±',
      r'\mp': '∓',
      r'\leq': '≤',
      r'\le': '≤',
      r'\geq': '≥',
      r'\ge': '≥',
      r'\neq': '≠',
      r'\ne': '≠',
      r'\approx': '≈',
      r'\infty': '∞',
      r'\circ': '°',
      r'\degree': '°',
      r'\rightarrow': '→',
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
      r'\triangle': '△',
      r'\angle': '∠',
      r'\perp': '⊥',
      r'\parallel': '∥',
    };
    replacements.forEach((k, v) {
      out = out.replaceAll(RegExp('${RegExp.escape(k)}(?![a-zA-Z])'), v);
    });
    return out;
  }

  @override
  Widget build(BuildContext context) {
    final raw = text.trim();
    if (raw.isEmpty) {
      return const SizedBox.shrink();
    }

    final bool hasMath = _latexPattern.hasMatch(raw);
    if (hasMath && maxLines == null) {
      return _KatexWebMathView(
        rawText: raw,
        style: style,
        fallbackText: _formatReadableMath(raw),
      );
    }

    return Text(
      hasMath ? _formatReadableMath(raw) : raw,
      style: style,
      maxLines: maxLines,
      overflow: overflow,
    );
  }
}

class _KatexWebMathView extends StatefulWidget {
  final String rawText;
  final TextStyle? style;
  final String fallbackText;

  const _KatexWebMathView({
    required this.rawText,
    required this.fallbackText,
    this.style,
  });

  @override
  State<_KatexWebMathView> createState() => _KatexWebMathViewState();
}

class _KatexWebMathViewState extends State<_KatexWebMathView> {
  WebViewController? _controller;
  double _height = 28;
  bool _ready = false;

  static const String _htmlTemplate = r'''<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: transparent !important;
    color: __COLOR__;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Telugu", sans-serif;
    font-size: __FONT_SIZE__px;
    font-weight: __FONT_WEIGHT__;
    line-height: __LINE_HEIGHT__;
    overflow: hidden;
    -webkit-user-select: none;
    user-select: none;
  }
  #root {
    padding: 2px 0;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }
  #root img {
    max-width: 100%;
    height: auto;
    border-radius: 10px;
    margin: 6px 0;
    display: block;
  }
  .katex {
    font-size: 1.05em !important;
    color: __COLOR__ !important;
  }
  .katex-display {
    margin: 6px 0 !important;
    overflow-x: auto;
    overflow-y: hidden;
  }
  .katex-error {
    color: __COLOR__ !important;
  }
</style>
</head>
<body>
<div id="root"></div>
<script>
  const RAW = __RAW_JSON__;

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderTex(tex, displayMode) {
    if (typeof window.katex !== 'undefined') {
      try {
        return window.katex.renderToString(tex, {
          displayMode: displayMode,
          throwOnError: false,
          strict: false
        });
      } catch (e) {}
    }
    return escapeHtml(tex);
  }

  function renderInlineBareTex(str) {
    const bareRe = /(\\(?:frac|sqrt|vec|hat|mathbf|mathrm|text|operatorname|binom)\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})?|\\[a-zA-Z]+(?:\^\{[^{}]*\}|_\{[^{}]*\})*)/g;
    let out = '';
    let last = 0;
    let m;
    while ((m = bareRe.exec(str)) !== null) {
      if (m.index > last) out += escapeHtml(str.slice(last, m.index)).replace(/\n/g, '<br/>');
      out += renderTex(m[0], false);
      last = bareRe.lastIndex;
    }
    if (last < str.length) out += escapeHtml(str.slice(last)).replace(/\n/g, '<br/>');
    return out;
  }

  function renderSegment(seg) {
    if (!seg) return '';
    let s = seg
      .replace(/\\\((.+?)\\\)/gs, (_, inner) => '$' + inner + '$')
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, inner) => '$$' + inner + '$$');

    // Pure LaTeX without any $ delimiters
    const hasDollar = s.indexOf('$') !== -1;
    const hasCmd = /\\[a-zA-Z]+|\^\{?[0-9a-zA-Z+\-]+\}?|_\{?[0-9a-zA-Z+\-]+\}?/.test(s);
    if (!hasDollar && hasCmd) {
      const plainWords = s.replace(/\\[a-zA-Z]+/g, '').replace(/[^a-zA-Z]+/g, ' ').trim().split(/\s+/).filter(w => w.length >= 3);
      if (plainWords.length <= 2) {
        return renderTex(s.trim(), false);
      }
      return renderInlineBareTex(s);
    }

    // Balance odd unescaped $ per line
    s = s.split('\n').map(line => {
      const matches = line.match(/(?<!\\)\$/g) || [];
      return matches.length % 2 !== 0 ? line + '$' : line;
    }).join('\n');

    const parts = s.split(/(\$\$[\s\S]*?\$\$|\$[^$]+?\$)/g);
    return parts.map(part => {
      if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
        return renderTex(part.slice(2, -2).trim(), true);
      }
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        return renderTex(part.slice(1, -1).trim(), false);
      }
      if (/\\(?:frac|sqrt|vec|hat|mathbf|mathrm|text|operatorname|alpha|beta|gamma|delta|theta|pi|varepsilon|times|pm|le|leq|ge|geq|neq|in|ln|log|sin|cos|tan|triangle|angle|perp|parallel)\b/.test(part)) {
        return renderInlineBareTex(part);
      }
      return escapeHtml(part).replace(/\n/g, '<br/>');
    }).join('');
  }

  function resolveImgUrl(u) {
    const s = String(u || '').trim();
    if (!s) return '';
    if (s.startsWith('data:') || s.startsWith('http://') || s.startsWith('https://')) return s;
    if (s.startsWith('/')) return '__API_BASE__' + s;
    return s;
  }

  function renderAll() {
    const root = document.getElementById('root');
    const trimmed = RAW.trim();
    if (/^(data:image\/|\/uploads\/|https?:\/\/.+\.(?:png|jpe?g|webp|gif))$/i.test(trimmed)) {
      root.innerHTML = '<img src="' + escapeHtml(resolveImgUrl(trimmed)) + '" />';
    } else {
      const imgParts = RAW.split(/(!\[[^\]]*\]\([^\)]+\)|\[IMAGE:[^\]]+\])/gi);
      root.innerHTML = imgParts.map(p => {
        const md = p.match(/^!\[([^\]]*)\]\(([^\)]+)\)$/);
        if (md) return '<img alt="' + escapeHtml(md[1]) + '" src="' + escapeHtml(resolveImgUrl(md[2])) + '" />';
        const tag = p.match(/^\[IMAGE:([^\]]+)\]$/i);
        if (tag) {
          const rawSrc = tag[1].split('|')[0].trim();
          return '<img alt="Diagram" src="' + escapeHtml(resolveImgUrl(rawSrc)) + '" />';
        }
        return renderSegment(p);
      }).join('');
    }
    notifyHeight();
  }

  function notifyHeight() {
    const root = document.getElementById('root');
    const h = Math.ceil(root.getBoundingClientRect().height || root.scrollHeight || 24);
    if (window.ResizeChannel) {
      window.ResizeChannel.postMessage(String(h + 2));
    }
  }

  renderAll();
  window.addEventListener('load', () => {
    renderAll();
    setTimeout(notifyHeight, 120);
    setTimeout(notifyHeight, 400);
  });
</script>
</body>
</html>''';

  @override
  void initState() {
    super.initState();
    _initController();
  }

  @override
  void didUpdateWidget(covariant _KatexWebMathView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.rawText != widget.rawText ||
        oldWidget.style?.fontSize != widget.style?.fontSize ||
        oldWidget.style?.color != widget.style?.color ||
        oldWidget.style?.fontWeight != widget.style?.fontWeight) {
      _loadHtml();
    }
  }

  void _initController() {
    try {
      final ctrl = WebViewController()
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..setBackgroundColor(Colors.transparent)
        ..addJavaScriptChannel(
          'ResizeChannel',
          onMessageReceived: (JavaScriptMessage msg) {
            final parsed = double.tryParse(msg.message.trim());
            if (parsed != null && parsed > 0 && mounted) {
              final next = parsed.clamp(20.0, 2400.0);
              if ((next - _height).abs() > 1.0 || !_ready) {
                setState(() {
                  _height = next;
                  _ready = true;
                });
              }
            }
          },
        );
      _controller = ctrl;
      _loadHtml();
    } catch (_) {
      _controller = null;
    }
  }

  String _colorHex(Color? c) {
    final color = c ?? const Color(0xFF0F172A);
    return '#${color.value.toRadixString(16).padLeft(8, '0').substring(2)}';
  }

  void _loadHtml() {
    final ctrl = _controller;
    if (ctrl == null) return;

    final fontSize = widget.style?.fontSize ?? 15.0;
    final fontWeight = widget.style?.fontWeight?.value ?? 600;
    final lineHeight = widget.style?.height ?? 1.5;
    final color = _colorHex(widget.style?.color);
    final safeJsonText = jsonEncode(widget.rawText).replaceAll('</', r'<\/');

    final html = _htmlTemplate
        .replaceAll('__COLOR__', color)
        .replaceAll('__FONT_SIZE__', fontSize.toString())
        .replaceAll('__FONT_WEIGHT__', fontWeight.toString())
        .replaceAll('__LINE_HEIGHT__', lineHeight.toString())
        .replaceAll('__API_BASE__', ApiService.baseUrl)
        .replaceAll('__RAW_JSON__', safeJsonText);

    ctrl.loadHtmlString(html);
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = _controller;
    if (ctrl == null) {
      return Text(widget.fallbackText, style: widget.style);
    }

    return SizedBox(
      height: _height,
      width: double.infinity,
      child: Stack(
        children: [
          if (!_ready)
            Text(
              widget.fallbackText,
              style: widget.style,
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
            ),
          Opacity(
            opacity: _ready ? 1.0 : 0.0,
            child: IgnorePointer(
              child: WebViewWidget(controller: ctrl),
            ),
          ),
        ],
      ),
    );
  }
}
