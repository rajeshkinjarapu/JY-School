import 'dart:async';
import 'dart:convert';
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:record/record.dart';
import '../config/app_config.dart';
import 'file_bytes_loader.dart';

class RecordedVoiceNote {
  final Uint8List bytes;
  final String? localUrl;
  final String audioBase64;
  final String mimeType;
  final int durationMs;

  const RecordedVoiceNote({
    required this.bytes,
    this.localUrl,
    required this.audioBase64,
    required this.mimeType,
    required this.durationMs,
  });
}

class VoiceChatService {
  static const int maxSeconds = 12;

  final AudioRecorder _recorder = AudioRecorder();
  final AudioPlayer _player = AudioPlayer();

  bool isRecording = false;
  bool isMuted = false;
  String? playingClipId;
  String? lastError;
  int recordElapsedSeconds = 0;

  DateTime? _recordStartedAt;
  Timer? _tickTimer;
  StreamSubscription<void>? _completeSub;
  final Map<String, Uint8List> _localClips = {};
  final Map<String, String> _localClipUrls = {};
  VoidCallback? onStateChanged;
  VoidCallback? onAutoStopLimit;

  void init() {
    _completeSub ??= _player.onPlayerComplete.listen((_) {
      playingClipId = null;
      onStateChanged?.call();
    });
  }

  Future<bool> startRecording() async {
    init();
    lastError = null;
    try {
      final permitted = await _recorder.hasPermission();
      if (!permitted) {
        lastError = 'Microphone permission denied in browser/app.';
        return false;
      }

      // Stop playback while speaking so mic doesn't record echo
      await stopPlayback();

      final tempPath = await getVoiceTempPath();
      if (tempPath == null) {
        lastError = 'Voice recorder not available on this platform.';
        return false;
      }

      if (kIsWeb) {
        // Use clean Chrome-safe defaults without forcing unsupported sampleRate
        try {
          await _recorder.start(const RecordConfig(encoder: AudioEncoder.opus), path: tempPath);
        } catch (_) {
          await _recorder.start(const RecordConfig(encoder: AudioEncoder.wav), path: tempPath);
        }
      } else {
        await _recorder.start(
          const RecordConfig(
            encoder: AudioEncoder.aacLc,
            bitRate: 32000,
            sampleRate: 16000,
            numChannels: 1,
          ),
          path: tempPath,
        );
      }

      isRecording = true;
      recordElapsedSeconds = 0;
      _recordStartedAt = DateTime.now();
      _tickTimer?.cancel();
      _tickTimer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (!isRecording || _recordStartedAt == null) return;
        recordElapsedSeconds = DateTime.now().difference(_recordStartedAt!).inSeconds;
        onStateChanged?.call();
        if (recordElapsedSeconds >= maxSeconds) {
          onAutoStopLimit?.call();
        }
      });
      onStateChanged?.call();
      return true;
    } catch (e) {
      lastError = 'Mic start failed: $e';
      isRecording = false;
      onStateChanged?.call();
      return false;
    }
  }

  Future<void> cancelRecording() async {
    _tickTimer?.cancel();
    _tickTimer = null;
    final wasRec = isRecording;
    isRecording = false;
    recordElapsedSeconds = 0;
    _recordStartedAt = null;
    if (wasRec) {
      try {
        final path = await _recorder.stop();
        if (path != null && !kIsWeb && path.isNotEmpty) {
          await readRecordedBytes(path); // cleans up temp file
        }
      } catch (_) {}
    }
    onStateChanged?.call();
  }

  Future<RecordedVoiceNote?> stopAndEncode() async {
    _tickTimer?.cancel();
    _tickTimer = null;
    lastError = null;
    if (!isRecording) return null;

    final elapsedMs = _recordStartedAt == null
        ? 1000
        : DateTime.now().difference(_recordStartedAt!).inMilliseconds;
    isRecording = false;
    recordElapsedSeconds = 0;
    _recordStartedAt = null;
    onStateChanged?.call();

    try {
      final path = await _recorder.stop();
      if (path == null || path.isEmpty) {
        lastError = 'No audio recorded. Speak for at least 1 second.';
        return null;
      }
      final bytes = await readRecordedBytes(path);
      if (bytes == null || bytes.isEmpty) {
        lastError = 'Could not read recorded audio bytes.';
        return null;
      }
      if (bytes.length > 500 * 1024) {
        lastError = 'Voice note too large (${(bytes.length / 1024).round()} KB). Keep it under 10s.';
        return null;
      }
      return RecordedVoiceNote(
        bytes: bytes,
        localUrl: kIsWeb ? path : null,
        audioBase64: base64Encode(bytes),
        mimeType: kIsWeb ? 'audio/webm' : 'audio/mp4',
        durationMs: elapsedMs.clamp(500, 15000).toInt(),
      );
    } catch (e) {
      lastError = 'Recording error: $e';
      return null;
    }
  }

  Future<void> togglePlayClip(String clipId) async {
    init();
    if (playingClipId == clipId) {
      await stopPlayback();
      return;
    }
    await playClip(clipId);
  }

  String storeLocalClip(Uint8List bytes, {String? localUrl}) {
    final id = 'local-${DateTime.now().microsecondsSinceEpoch}';
    if (_localClips.length >= 30) {
      final old = _localClips.keys.first;
      _localClips.remove(old);
      _localClipUrls.remove(old);
    }
    _localClips[id] = bytes;
    if (localUrl != null && localUrl.isNotEmpty) {
      _localClipUrls[id] = localUrl;
    }
    return id;
  }

  Future<void> playClip(String clipId) async {
    init();
    try {
      await _player.stop();
      playingClipId = clipId;
      onStateChanged?.call();
      await _player.setReleaseMode(ReleaseMode.stop);
      await _player.setVolume(1.0);
      final localUrl = _localClipUrls[clipId];
      if (localUrl != null && localUrl.isNotEmpty) {
        await _player.play(UrlSource(localUrl));
        return;
      }
      final localBytes = _localClips[clipId];
      if (localBytes != null) {
        await _player.play(BytesSource(localBytes, mimeType: kIsWeb ? 'audio/webm' : 'audio/mp4'));
        return;
      }
      final url = '${AppConfig.serverUrl}/api/voice-clips/${Uri.encodeComponent(clipId)}';
      await _player.play(UrlSource(url));
    } catch (_) {
      playingClipId = null;
      onStateChanged?.call();
    }
  }

  Future<void> autoPlayIncoming(String clipId) async {
    if (isMuted || isRecording) return;
    await playClip(clipId);
  }

  Future<void> stopPlayback() async {
    playingClipId = null;
    try {
      await _player.stop();
    } catch (_) {}
    onStateChanged?.call();
  }

  void toggleMute() {
    isMuted = !isMuted;
    if (isMuted) {
      stopPlayback();
    }
    onStateChanged?.call();
  }

  void dispose() {
    _tickTimer?.cancel();
    _completeSub?.cancel();
    _recorder.dispose();
    _player.dispose();
  }
}
