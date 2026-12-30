import 'dart:async';
import 'dart:convert';
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:http/http.dart' as http;
import '../config/app_config.dart';

class AuctionVoiceInfo {
  final String name;
  final String locale;
  final String label;
  final bool isNeural;

  const AuctionVoiceInfo({
    required this.name,
    required this.locale,
    required this.label,
    this.isNeural = false,
  });
}

class AuctionVoiceService {
  final FlutterTts _tts = FlutterTts();
  final AudioPlayer _neuralPlayer = AudioPlayer();
  bool isMuted = false;
  bool _initialized = false;
  bool _neuralReady = false;
  bool _isSpeaking = false;
  int _speechGen = 0;
  String? _pendingText;
  String? _pendingImportantText; // SOLD / UNSOLD / New Player / Champion (queued right after current speech finishes)
  Timer? _bidDebounce;
  Timer? _speechWatchdog;
  StreamSubscription<void>? _completeSub;
  double speechRate = kIsWeb ? 1.28 : 0.61;
  double pitch = 0.95;
  String? selectedVoiceName = 'en-IN-NeerjaNeural';
  List<AuctionVoiceInfo> availableVoices = [];
  final Map<String, Uint8List> _mp3Cache = {};
  final Set<String> _prefetchInFlight = {};
  static const int _maxMp3Cache = 180;

  static const List<AuctionVoiceInfo> _neuralPresets = [
    AuctionVoiceInfo(
      name: 'en-IN-NeerjaNeural',
      locale: 'en-IN',
      label: 'Neerja (Authentic Indian Female)',
      isNeural: true,
    ),
    AuctionVoiceInfo(
      name: 'en-IN-NeerjaExpressiveNeural',
      locale: 'en-IN',
      label: 'Neerja Expressive (Indian Female)',
      isNeural: true,
    ),
    AuctionVoiceInfo(
      name: 'en-IN-PrabhatNeural',
      locale: 'en-IN',
      label: 'Prabhat (Indian Male)',
      isNeural: true,
    ),
    AuctionVoiceInfo(
      name: 'en-US-AriaNeural',
      locale: 'en-US',
      label: 'Aria (Clear US Female)',
      isNeural: true,
    ),
  ];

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
    if (lower.contains('aria') || lower.contains('jenny')) {
      return '${name.replaceAll('Microsoft', '').replaceAll('Online', '').replaceAll('Natural', '').trim()} (Female)';
    }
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
    _completeSub ??= _neuralPlayer.onPlayerComplete.listen((_) {
      _onSpeechFinished(_speechGen);
    });
    try {
      await _neuralPlayer.setReleaseMode(ReleaseMode.stop);
      await _neuralPlayer.setVolume(1.0);
    } catch (_) {}
    try {
      _tts.setCompletionHandler(() => _onSpeechFinished(_speechGen));
      _tts.setErrorHandler((_) => _onSpeechFinished(_speechGen));
    } catch (_) {}
    await _probeNeuralServer();
    try {
      await _tts.setLanguage('en-IN');
      await _tts.setSpeechRate(speechRate);
      await _tts.setPitch(pitch);
      await _tts.setVolume(1.0);
    } catch (_) {}

    if (_neuralReady) {
      availableVoices = List<AuctionVoiceInfo>.from(_neuralPresets);
      selectedVoiceName ??= 'en-IN-NeerjaNeural';
      // Pre-warm common rapid auction calls in background so they play in ~15ms!
      unawaited(Future.wait([
        prefetch('Going once!'),
        prefetch('Going twice!'),
        prefetch('Last call!'),
        prefetch('Unsold.'),
        prefetch('Paused.'),
        prefetch('Resumed.'),
      ]));
    } else {
      await _loadBestVoicesWithRetry();
    }
  }

  Future<void> _probeNeuralServer() async {
    try {
      final res = await http
          .get(Uri.parse('${AppConfig.serverUrl}/api/tts/status'))
          .timeout(const Duration(seconds: 3));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data is Map && data['ok'] == true) {
          _neuralReady = true;
          return;
        }
      }
    } catch (_) {}
    _neuralReady = false;
  }

  Future<void> _loadBestVoicesWithRetry() async {
    await _loadBestVoices();
    if (availableVoices.isNotEmpty) return;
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
    await _probeNeuralServer();
    if (_neuralReady) {
      availableVoices = List<AuctionVoiceInfo>.from(_neuralPresets);
      if (selectedVoiceName == null || !availableVoices.any((v) => v.name == selectedVoiceName)) {
        selectedVoiceName = 'en-IN-NeerjaNeural';
      }
    } else {
      await _loadBestVoices();
    }
  }

  Future<void> selectVoice(AuctionVoiceInfo voice) async {
    await init();
    selectedVoiceName = voice.name;
    if (voice.isNeural && _neuralReady) {
      await speak('Virat Kohli, base 2 crores.', interrupt: true);
      return;
    }
    try {
      await _tts.setVoice({'name': voice.name, 'locale': voice.locale});
      await _tts.setSpeechRate(speechRate);
      await _tts.setPitch(pitch);
      await speak('Voice selected.', interrupt: true);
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

  String _buildTtsUrl(String clean) {
    final voice = (selectedVoiceName != null && _neuralPresets.any((v) => v.name == selectedVoiceName))
        ? selectedVoiceName!
        : 'en-IN-NeerjaNeural';
    return '${AppConfig.serverUrl}/api/tts?voice=${Uri.encodeComponent(voice)}&rate=${_neuralRatePct()}&text=${Uri.encodeComponent(clean)}';
  }

  /// Background MP3 downloader into RAM cache so upcoming bids / SOLD play in ~15ms!
  Future<Uint8List?> _fetchMp3Bytes(String clean, {Duration timeout = const Duration(milliseconds: 1200)}) async {
    if (!_neuralReady || clean.isEmpty) return null;
    final url = _buildTtsUrl(clean);
    final cached = _mp3Cache[url];
    if (cached != null && cached.isNotEmpty) return cached;
    try {
      final res = await http.get(Uri.parse(url)).timeout(timeout);
      if (res.statusCode == 200 && res.bodyBytes.length > 100) {
        final bytes = res.bodyBytes;
        if (_mp3Cache.length >= _maxMp3Cache) {
          final oldest = _mp3Cache.keys.first;
          _mp3Cache.remove(oldest);
        }
        _mp3Cache[url] = bytes;
        return bytes;
      }
    } catch (_) {}
    return null;
  }

  Future<void> prefetch(String text) async {
    final clean = text.trim();
    if (!_neuralReady || isMuted || clean.isEmpty) return;
    final url = _buildTtsUrl(clean);
    if (_mp3Cache.containsKey(url) || _prefetchInFlight.contains(url)) return;
    _prefetchInFlight.add(url);
    try {
      await _fetchMp3Bytes(clean, timeout: const Duration(seconds: 3));
    } finally {
      _prefetchInFlight.remove(url);
    }
  }

  /// Instant bid announcer (0ms when idle!):
  /// Never cuts off current speech — skips stale bids & prefetches the latest bid MP3
  /// in the background so it plays with ZERO gap the instant current speech ends!
  void speakBidDebounced(String text) {
    final clean = text.trim();
    _bidDebounce?.cancel();
    _bidDebounce = null;
    if (isMuted || clean.isEmpty) return;
    if (_isSpeaking) {
      // Never cut off mid-sentence — keep ONLY latest pending bid & pre-fetch it now!
      _pendingText = clean;
      if (_neuralReady) unawaited(prefetch(clean));
      return;
    }
    speak(clean, fastBid: true);
  }

  void cancelPendingBid() {
    _bidDebounce?.cancel();
    _bidDebounce = null;
    _pendingText = null;
  }

  void _onSpeechFinished(int gen) {
    if (gen != _speechGen) return;
    _speechWatchdog?.cancel();
    _speechWatchdog = null;
    _isSpeaking = false;
    if (isMuted) {
      _pendingText = null;
      _pendingImportantText = null;
      return;
    }
    // Always prioritize SOLD / UNSOLD / New Player / Champion right after current sentence finishes!
    if (_pendingImportantText != null) {
      final nextImportant = _pendingImportantText!;
      _pendingImportantText = null;
      _pendingText = null;
      _startSpeaking(nextImportant);
      return;
    }
    if (_pendingText != null) {
      final next = _pendingText!;
      _pendingText = null;
      _startSpeaking(next);
    }
  }

  int _neuralRatePct() {
    if (kIsWeb) {
      return ((speechRate - 1.0) * 100).round().clamp(-25, 50).toInt();
    }
    // On mobile FlutterTts uses ~0.5x scale; map 0.45..0.65 cleanly to 0%..+30%
    return (((speechRate - 0.48) / 0.48) * 100).round().clamp(-20, 45).toInt();
  }

  /// Never cuts off mid-sentence unless [interrupt] is explicitly true (e.g., Voice Test button).
  /// When [important] is true (SOLD/UNSOLD/New Player), it replaces stale bids & speaks immediately
  /// after the current sentence finishes cleanly.
  Future<void> speak(
    String text, {
    bool important = false,
    bool interrupt = false,
    bool fastBid = false,
  }) async {
    final clean = text.trim();
    if (isMuted || clean.isEmpty) return;
    await init();

    if (interrupt) {
      _pendingText = null;
      _pendingImportantText = null;
      _bidDebounce?.cancel();
      _startSpeaking(clean, fastBid: fastBid);
      return;
    }

    if (_isSpeaking) {
      if (important) {
        _pendingImportantText = clean;
        _pendingText = null; // Skip any older queued bid
        if (_neuralReady) unawaited(prefetch(clean));
      } else if (_pendingImportantText == null) {
        // Keep ONLY the latest normal call (skip intermediate bids!)
        _pendingText = clean;
        if (_neuralReady) unawaited(prefetch(clean));
      }
      return;
    }

    _startSpeaking(clean, fastBid: fastBid);
  }

  Future<void> _startSpeaking(String clean, {bool fastBid = false}) async {
    if (isMuted || clean.isEmpty) return;
    final myGen = ++_speechGen;
    _isSpeaking = true;
    _speechWatchdog?.cancel();
    // Tighter watchdog for snappy bid calls so voice never stalls
    _speechWatchdog = Timer(Duration(milliseconds: fastBid ? 2800 : 4200), () {
      _onSpeechFinished(myGen);
    });

    // Primary: EXACT Microsoft Neerja Neural Indian Female voice from RAM cache (or fast fetch!)
    if (_neuralReady) {
      final url = _buildTtsUrl(clean);
      final cachedBytes = _mp3Cache[url];
      if (cachedBytes != null && cachedBytes.isNotEmpty) {
        try {
          if (myGen != _speechGen || isMuted) return;
          await _neuralPlayer.play(BytesSource(cachedBytes));
          return;
        } catch (_) {
          if (myGen != _speechGen || isMuted) return;
        }
      }

      // Fetch bytes with tight timeout for live bids so cold server hits never feel sluggish
      final fetched = await _fetchMp3Bytes(
        clean,
        timeout: Duration(milliseconds: fastBid ? 900 : 2200),
      );
      if (myGen != _speechGen || isMuted) return;
      if (fetched != null && fetched.isNotEmpty) {
        try {
          await _neuralPlayer.play(BytesSource(fetched));
          return;
        } catch (_) {
          if (myGen != _speechGen || isMuted) return;
        }
      }
      // If fastBid timed out, fall straight through to instant local TTS (0ms!)
      if (!fastBid) {
        try {
          await _neuralPlayer.play(UrlSource(url));
          return;
        } catch (_) {
          if (myGen != _speechGen || isMuted) return;
        }
      }
    }

    try {
      await _tts.speak(clean);
    } catch (_) {
      _onSpeechFinished(myGen);
    }
  }

  Future<void> stop() async {
    cancelPendingBid();
    _pendingImportantText = null;
    _speechWatchdog?.cancel();
    _speechWatchdog = null;
    _speechGen++;
    _isSpeaking = false;
    try {
      await _neuralPlayer.stop();
    } catch (_) {}
    try {
      await _tts.stop();
    } catch (_) {}
  }

  /// Short snappy IPL auctioneer bid call (cuts speaking time ~45% so bids keep up!)
  static String spokenBidShort(num amount, String mode) {
    final n = amount.round();
    if (mode == 'POINTS') return '$n';
    if (mode == 'INR') return '$n';
    if (n >= 100) {
      final cr = n ~/ 100;
      final rem = n % 100;
      if (rem == 0) return '$cr crore';
      return '$cr $rem';
    }
    return '$n lakh';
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
    _completeSub?.cancel();
    _neuralPlayer.dispose();
  }
}
