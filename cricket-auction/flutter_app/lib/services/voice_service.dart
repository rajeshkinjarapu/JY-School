import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';

class AuctionVoiceInfo {
  final String name;
  final String locale;
  final String label;

  const AuctionVoiceInfo({
    required this.name,
    required this.locale,
    required this.label,
  });
}

class AuctionVoiceService {
  final FlutterTts _tts = FlutterTts();
  bool isMuted = false;
  bool _initialized = false;
  Timer? _bidDebounce;
  double speechRate = kIsWeb ? 1.15 : 0.53;
  double pitch = 0.95;
  String? selectedVoiceName;
  List<AuctionVoiceInfo> availableVoices = [];

  static const List<String> _maleKeywords = [
    'prabhat',
    'rishi',
    'ravi',
    'david',
    'daniel',
    'mark',
    'george',
    'james',
    'alex',
    'richard',
    'guy',
    'male',
    'en-in-x-enm',
    'en-in-x-ahp',
    'en-in-x-enc-local',
  ];

  static const List<String> _curatedPatterns = [
    'neerja',
    'google uk english female',
    'samantha',
    'google us english',
    'heera',
    'veena',
    'lekha',
    'zira',
    'aria',
    'jenny',
    'sonia',
    'libby',
    'karen',
    'moira',
    'en-in',
    'en_in',
    'prabhat',
    'rishi',
    'daniel',
    'david',
    'ravi',
  ];

  static bool _isLikelyMale(String nameLower) {
    if (nameLower.contains('female')) return false;
    return _maleKeywords.any((k) => nameLower.contains(k));
  }

  static String _friendlyLabel(String name, String locale) {
    final lower = name.toLowerCase();
    if (lower.contains('neerja')) return 'Neerja (Indian Female)';
    if (lower.contains('google uk english female')) return 'Google UK Female (Refined)';
    if (lower.contains('samantha')) return 'Samantha (Natural Female)';
    if (lower.contains('google us english')) return 'Google US English (Female)';
    if (lower.contains('heera')) return 'Heera (Indian Female)';
    if (lower.contains('veena')) return 'Veena (Indian Female)';
    if (lower.contains('lekha')) return 'Lekha (Indian Female)';
    if (lower.contains('zira')) return 'Zira (Clear Female)';
    if (lower.contains('aria') || lower.contains('jenny')) return '${name.replaceAll('Microsoft', '').replaceAll('Online', '').replaceAll('Natural', '').trim()} (Female)';
    if (lower.contains('prabhat')) return 'Prabhat (Indian Male)';
    if (lower.contains('rishi')) return 'Rishi (Indian Male)';
    if (lower.contains('ravi')) return 'Ravi (Indian Male)';
    if (lower.contains('daniel')) return 'Daniel (UK Male)';
    if (lower.contains('david')) return 'David (Deep Male)';
    if (locale.toLowerCase().contains('in')) return '$name (Indian)';
    return name
        .replaceAll('Microsoft', '')
        .replaceAll('Google', '')
        .replaceAll('Desktop', '')
        .replaceAll('Natural', '')
        .replaceAll('Online', '')
        .trim();
  }

  Future<void> init() async {
    if (_initialized) return;
    _initialized = true;
    try {
      await _tts.setLanguage('en-IN');
      await _tts.setSpeechRate(speechRate);
      await _tts.setPitch(pitch);
      await _tts.setVolume(1.0);
      await _loadBestVoicesWithRetry();
    } catch (_) {
      // Fallback gracefully if device lacks voice enumeration
    }
  }

  Future<void> _loadBestVoicesWithRetry() async {
    await _loadBestVoices();
    if (availableVoices.isNotEmpty) return;
    // Chrome loads SpeechSynthesis voices asynchronously after first access
    for (final ms in const [250, 500, 900, 1500]) {
      await Future.delayed(Duration(milliseconds: ms));
      await _loadBestVoices();
      if (availableVoices.isNotEmpty) return;
    }
  }

  Future<void> _loadBestVoices() async {
    try {
      final raw = await _tts.getVoices;
      if (raw is! List || raw.isEmpty) return;

      final parsed = <AuctionVoiceInfo>[];
      final bestByLabel = <String, AuctionVoiceInfo>{};

      for (final item in raw) {
        if (item is! Map) continue;
        final name = (item['name'] ?? '').toString().trim();
        final locale = (item['locale'] ?? '').toString().trim();
        if (name.isEmpty) continue;
        final locLow = locale.toLowerCase();
        final nameLow = name.toLowerCase();

        final isSupported = locLow.startsWith('en-in') ||
            locLow.startsWith('en_in') ||
            (locLow.startsWith('en') && _curatedPatterns.any((p) => nameLow.contains(p)));
        if (!isSupported) continue;

        final label = _friendlyLabel(name, locale);
        final candidate = AuctionVoiceInfo(name: name, locale: locale, label: label);
        final existing = bestByLabel[label];
        if (existing == null || nameLow.contains('online') || nameLow.contains('natural')) {
          bestByLabel[label] = candidate;
        }
      }

      parsed.addAll(bestByLabel.values);

      // Strictly rank Female voices (matching crickauction-ref: Neerja -> Google UK Female -> Samantha -> en-IN Female) at the top!
      int score(AuctionVoiceInfo v) {
        final nl = v.name.toLowerCase();
        final ll = v.locale.toLowerCase();
        final naturalBonus = (nl.contains('online') || nl.contains('natural')) ? 10 : 0;

        if (nl.contains('neerja')) return 200 + naturalBonus;
        if (nl.contains('google uk english female')) return 180;
        if (nl.contains('samantha')) return 170;
        if (nl.contains('heera') || nl.contains('veena') || nl.contains('lekha')) return 160 + naturalBonus;
        if ((ll.contains('en-in') || ll.contains('en_in')) && !_isLikelyMale(nl)) {
          if (nl.contains('female') || nl.contains('ene') || nl.contains('end') || nl.contains('ena') || nl.contains('enc')) {
            return 155 + naturalBonus;
          }
          return 145 + naturalBonus;
        }
        if (nl.contains('google us english')) return 140;
        if (nl.contains('aria') || nl.contains('jenny') || nl.contains('sonia') || nl.contains('libby')) return 135 + naturalBonus;
        if (nl.contains('zira') || nl.contains('karen') || nl.contains('moira') || nl.contains('female')) return 125 + naturalBonus;
        if (ll.contains('en-in') || ll.contains('en_in')) return 60;
        if (nl.contains('daniel')) return 40;
        if (nl.contains('david')) return 35;
        return 25;
      }

      parsed.sort((a, b) => score(b).compareTo(score(a)));
      availableVoices = parsed.take(8).toList();

      if (availableVoices.isNotEmpty) {
        final keep = selectedVoiceName != null
            ? availableVoices.cast<AuctionVoiceInfo?>().firstWhere(
                  (v) => v?.name == selectedVoiceName,
                  orElse: () => null,
                )
            : null;
        final pick = keep ?? availableVoices.first;
        selectedVoiceName = pick.name;
        await _tts.setVoice({'name': pick.name, 'locale': pick.locale});
        await _tts.setSpeechRate(speechRate);
        await _tts.setPitch(pitch);
      }
    } catch (_) {}
  }

  Future<void> refreshVoices() async {
    await init();
    await _loadBestVoices();
  }

  Future<void> selectVoice(AuctionVoiceInfo voice) async {
    await init();
    selectedVoiceName = voice.name;
    try {
      await _tts.setVoice({'name': voice.name, 'locale': voice.locale});
      await _tts.setSpeechRate(speechRate);
      await _tts.setPitch(pitch);
      await speak('Voice selected.');
    } catch (_) {}
  }

  Future<void> setSpeed(double rate) async {
    speechRate = rate;
    try {
      await _tts.setSpeechRate(rate);
    } catch (_) {}
  }

  Future<void> setPitchValue(double value) async {
    pitch = value;
    try {
      await _tts.setPitch(value);
    } catch (_) {}
  }

  Future<void> toggleMute() async {
    isMuted = !isMuted;
    if (isMuted) {
      await stop();
    }
  }

  /// Exact crickauction-ref 900ms debounce so rapid bids never cut each other off!
  void speakBidDebounced(String text) {
    _bidDebounce?.cancel();
    if (isMuted || text.trim().isEmpty) return;
    _bidDebounce = Timer(const Duration(milliseconds: 900), () {
      speak(text);
    });
  }

  void cancelPendingBid() {
    _bidDebounce?.cancel();
    _bidDebounce = null;
  }

  Future<void> speak(String text) async {
    if (isMuted || text.trim().isEmpty) return;
    await init();
    try {
      await _tts.stop();
      await _tts.speak(text);
    } catch (_) {}
  }

  Future<void> stop() async {
    cancelPendingBid();
    try {
      await _tts.stop();
    } catch (_) {}
  }

  /// Natural Indian spoken price matching crickauction-ref (e.g. "2 crores 20 lakhs", "1 crore", "75 lakhs")
  static String spokenMoney(num amount, String mode) {
    final n = amount.round();
    if (mode == 'POINTS') return '$n points';
    if (mode == 'INR') return '$n rupees';
    if (n >= 100) {
      final cr = n ~/ 100;
      final rem = n % 100;
      final crLabel = cr == 1 ? 'crore' : 'crores';
      if (rem == 0) return '$cr $crLabel';
      final lkLabel = rem == 1 ? 'lakh' : 'lakhs';
      return '$cr $crLabel $rem $lkLabel';
    }
    return '$n ${n == 1 ? 'lakh' : 'lakhs'}';
  }

  void dispose() {
    stop();
  }
}
