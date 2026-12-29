import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';

class AuctionVoiceService {
  final FlutterTts _tts = FlutterTts();
  bool isMuted = false;
  bool _initialized = false;

  Future<void> init() async {
    if (_initialized) return;
    _initialized = true;
    try {
      await _tts.setLanguage('en-IN');
      await _tts.setSpeechRate(kIsWeb ? 1.05 : 0.50);
      await _tts.setPitch(1.0);
      await _tts.setVolume(1.0);
    } catch (_) {
      // Some browsers/devices fallback to default voice silently
    }
  }

  Future<void> toggleMute() async {
    isMuted = !isMuted;
    if (isMuted) {
      await stop();
    }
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
    try {
      await _tts.stop();
    } catch (_) {}
  }

  static String spokenMoney(num amount, String mode) {
    final n = amount.round();
    if (mode == 'POINTS') return '$n points';
    if (mode == 'INR') return '$n rupees';
    if (n >= 100) {
      final cr = (n / 100.0).toStringAsFixed(2).replaceAll(RegExp(r'\.?0+$'), '');
      return '$cr crore';
    }
    return '$n lakhs';
  }

  static String spokenRole(String role) {
    switch (role.toUpperCase()) {
      case 'BAT':
        return 'Batsman';
      case 'BOWL':
        return 'Bowler';
      case 'AR':
        return 'All-Rounder';
      case 'WK':
        return 'Wicketkeeper';
      default:
        return role;
    }
  }

  void dispose() {
    stop();
  }
}
