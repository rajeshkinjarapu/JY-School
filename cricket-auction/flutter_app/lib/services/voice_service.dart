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
  double speechRate = kIsWeb ? 1.0 : 0.48;
  double pitch = 0.98;
  String? selectedVoiceName;
  List<AuctionVoiceInfo> availableVoices = [];

  static const List<String> _preferredIndianPatterns = [
    'neerja',
    'rishi',
    'prabhat',
    'heera',
    'ravi',
    'google हिन्दी',
    'en-in',
    'en_in',
    'india',
    'daniel',
    'david',
    'google uk english male',
    'google us english',
  ];

  static String _friendlyLabel(String name, String locale) {
    final lower = name.toLowerCase();
    if (lower.contains('neerja')) return 'Neerja (Indian Female)';
    if (lower.contains('prabhat')) return 'Prabhat (Indian Male)';
    if (lower.contains('rishi')) return 'Rishi (Indian Male)';
    if (lower.contains('heera')) return 'Heera (Indian Female)';
    if (lower.contains('ravi')) return 'Ravi (Indian Male)';
    if (lower.contains('daniel')) return 'Daniel (UK Auctioneer)';
    if (lower.contains('david')) return 'David (Deep Male)';
    if (locale.toLowerCase().contains('in')) return '$name (Indian)';
    return name
        .replaceAll('Microsoft', '')
        .replaceAll('Google', '')
        .replaceAll('Desktop', '')
        .replaceAll('Natural', '')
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
      await _loadBestVoices();
    } catch (_) {
      // Fallback gracefully if device lacks voice enumeration
    }
  }

  Future<void> _loadBestVoices() async {
    try {
      final raw = await _tts.getVoices;
      if (raw is! List) return;

      final parsed = <AuctionVoiceInfo>[];
      final seenLabels = <String>{};

      for (final item in raw) {
        if (item is! Map) continue;
        final name = (item['name'] ?? '').toString().trim();
        final locale = (item['locale'] ?? '').toString().trim();
        if (name.isEmpty) continue;
        final locLow = locale.toLowerCase();
        final nameLow = name.toLowerCase();

        final isIndianOrEn = locLow.startsWith('en-in') ||
            locLow.startsWith('en_in') ||
            (locLow.startsWith('en') &&
                _preferredIndianPatterns.any((p) => nameLow.contains(p)));
        if (!isIndianOrEn) continue;

        final label = _friendlyLabel(name, locale);
        if (seenLabels.contains(label)) continue;
        seenLabels.add(label);
        parsed.add(AuctionVoiceInfo(name: name, locale: locale, label: label));
      }

      // Sort Indian voices (Neerja / Prabhat / Rishi / en-IN) strictly to the top!
      int score(AuctionVoiceInfo v) {
        final nl = v.name.toLowerCase();
        final ll = v.locale.toLowerCase();
        if (nl.contains('prabhat')) return 100;
        if (nl.contains('rishi')) return 95;
        if (nl.contains('neerja')) return 92;
        if (nl.contains('ravi')) return 90;
        if (nl.contains('heera')) return 85;
        if (ll.contains('en-in') || ll.contains('en_in')) return 80;
        if (nl.contains('daniel')) return 65;
        if (nl.contains('david')) return 60;
        return 40;
      }

      parsed.sort((a, b) => score(b).compareTo(score(a)));
      availableVoices = parsed.take(8).toList();

      if (availableVoices.isNotEmpty) {
        final pick = availableVoices.first;
        selectedVoiceName = pick.name;
        await _tts.setVoice({'name': pick.name, 'locale': pick.locale});
      }
    } catch (_) {}
  }

  Future<void> selectVoice(AuctionVoiceInfo voice) async {
    await init();
    selectedVoiceName = voice.name;
    try {
      await _tts.setVoice({'name': voice.name, 'locale': voice.locale});
      await speak('Voice ready.');
    } catch (_) {}
  }

  Future<void> setSpeed(double rate) async {
    speechRate = rate;
    try {
      await _tts.setSpeechRate(rate);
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

  /// Natural Indian spoken price (e.g. "2 crore 20 lakhs", "5 crore", "75 lakhs")
  static String spokenMoney(num amount, String mode) {
    final n = amount.round();
    if (mode == 'POINTS') return '$n points';
    if (mode == 'INR') return '$n rupees';
    if (n >= 100) {
      final cr = n ~/ 100;
      final rem = n % 100;
      if (rem == 0) return '$cr crore';
      return '$cr crore $rem lakhs';
    }
    return '$n lakhs';
  }

  void dispose() {
    stop();
  }
}
