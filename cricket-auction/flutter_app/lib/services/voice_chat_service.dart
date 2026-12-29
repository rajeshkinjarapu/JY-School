import 'dart:async';
import 'dart:convert';
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:record/record.dart';
import '../config/app_config.dart';
import 'file_bytes_loader.dart';

class RecordedVoiceNote {
  final Uint8List bytes;
  final String audioBase64;
  final String mimeType;
  final int durationMs;

  const RecordedVoiceNote({
    required this.bytes,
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
  int recordElapsedSeconds = 0;

  DateTime? _recordStartedAt;
  Timer? _tickTimer;
  StreamSubscription<void>? _completeSub;
  final Map<String, Uint8List> _localClips = {};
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
    try {
      final permitted = await _recorder.hasPermission();
      if (!permitted) return false;

      // Stop playback while speaking so mic doesn't record echo
      await stopPlayback();

      final tempPath = await getVoiceTempPath();
      if (tempPath == null) return false;

      final config = kIsWeb
          ? const RecordConfig(
              encoder: AudioEncoder.opus,
              bitRate: 32000,
              sampleRate: 16000,
              numChannels: 1,
            )
          : const RecordConfig(
              encoder: AudioEncoder.aacLc,
              bitRate: 32000,
              sampleRate: 16000,
              numChannels: 1,
            );

      await _recorder.start(config, path: tempPath);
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
    } catch (_) {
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
      if (path == null || path.isEmpty) return null;
      final bytes = await readRecordedBytes(path);
      if (bytes == null || bytes.length < 100 || bytes.length > 350 * 1024) {
        return null;
      }
      return RecordedVoiceNote(
        bytes: bytes,
        audioBase64: base64Encode(bytes),
        mimeType: kIsWeb ? 'audio/webm' : 'audio/mp4',
        durationMs: elapsedMs.clamp(500, 15000).toInt(),
      );
    } catch (_) {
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

  String storeLocalClip(Uint8List bytes) {
    final id = 'local-${DateTime.now().microsecondsSinceEpoch}';
    if (_localClips.length >= 30) {
      _localClips.remove(_localClips.keys.first);
    }
    _localClips[id] = bytes;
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
      final localBytes = _localClips[clipId];
      if (localBytes != null) {
        await _player.play(BytesSource(localBytes));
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
