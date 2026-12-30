import 'dart:async';
import 'package:agora_rtc_engine/agora_rtc_engine.dart';
import 'package:flutter/foundation.dart';
import 'package:permission_handler/permission_handler.dart';
import 'socket_service.dart';

class AgoraVoiceService {
  final SocketService _socket = SocketService();

  RtcEngine? _engine;
  bool joining = false;
  bool joined = false;
  bool muted = false;
  bool speakerOn = true;
  String? activeChannel;
  int? localUid;
  String? lastError;
  final Set<int> speakingUids = <int>{};
  final Set<int> remoteUids = <int>{};

  VoidCallback? onStateChanged;

  bool get isSomeoneSpeaking => speakingUids.isNotEmpty;
  int get participantCount => (joined ? 1 : 0) + remoteUids.length;

  void _notify() {
    onStateChanged?.call();
  }

  String _formatAgoraError(Object err) {
    if (err is AgoraRtcException) {
      if (err.code == -7) {
        return 'Voice engine not initialized (-7). Please check Agora App ID & try again.';
      }
      if (err.code == -109 || err.code == -110) {
        return 'Voice token invalid or expired (${err.code}). Please check server Agora Certificate.';
      }
      return 'Voice error (${err.code}): ${err.message ?? 'Please try again.'}';
    }
    return err.toString().replaceFirst('Exception: ', '');
  }

  Future<void> _resetEngine() async {
    final eng = _engine;
    _engine = null;
    if (eng != null) {
      try {
        await eng.leaveChannel();
      } catch (_) {}
      try {
        await eng.release();
      } catch (_) {}
    }
  }

  Future<void> _applyPostJoinAudio() async {
    final eng = _engine;
    if (eng == null || !joined) return;
    try {
      await eng.setEnableSpeakerphone(speakerOn);
    } catch (_) {}
    try {
      await eng.muteLocalAudioStream(muted);
    } catch (_) {}
  }

  Future<String?> joinRoom(String roomCode) async {
    if (kIsWeb) {
      return 'Live Voice Call is supported on the Android app.';
    }
    if (joining || joined) return null;

    joining = true;
    lastError = null;
    _notify();

    try {
      // 1. Request microphone (and Bluetooth connect on Android 12+)
      final micStatus = await Permission.microphone.request();
      if (!micStatus.isGranted) {
        lastError = 'Microphone permission is required for Live Voice.';
        joining = false;
        _notify();
        return lastError;
      }
      try {
        await Permission.bluetoothConnect.request();
      } catch (_) {}

      // 2. Fetch Admin-room-gated Agora token from server
      final data = await _socket.fetchAgoraToken(roomCode);
      final appId = data['appId']?.toString().trim() ?? '';
      final channel = data['channel']?.toString().trim() ?? '';
      final token = data['token']?.toString() ?? '';
      final uid = (data['uid'] as num?)?.toInt() ?? 0;

      if (appId.length < 10 || channel.isEmpty) {
        lastError = 'Agora configuration is incomplete on server. Check AGORA_APP_ID.';
        joining = false;
        _notify();
        return lastError;
      }

      // 3. Initialize Audio-Only Agora RTC Engine safely
      if (_engine == null) {
        final eng = createAgoraRtcEngine();
        try {
          await eng.initialize(
            RtcEngineContext(
              appId: appId,
              channelProfile: ChannelProfileType.channelProfileCommunication,
            ),
          );
        } catch (e) {
          try {
            await eng.release();
          } catch (_) {}
          lastError = _formatAgoraError(e);
          joining = false;
          _notify();
          return lastError;
        }

        eng.registerEventHandler(
          RtcEngineEventHandler(
            onJoinChannelSuccess: (RtcConnection connection, int elapsed) {
              joined = true;
              joining = false;
              activeChannel = connection.channelId ?? channel;
              localUid = connection.localUid ?? uid;
              lastError = null;
              _notify();
              // Configure speakerphone & mic strictly AFTER joining the channel
              _applyPostJoinAudio();
            },
            onLeaveChannel: (RtcConnection connection, RtcStats stats) {
              joined = false;
              joining = false;
              activeChannel = null;
              speakingUids.clear();
              remoteUids.clear();
              _notify();
            },
            onUserJoined: (RtcConnection connection, int remoteUid, int elapsed) {
              remoteUids.add(remoteUid);
              _notify();
            },
            onUserOffline: (RtcConnection connection, int remoteUid, UserOfflineReasonType reason) {
              remoteUids.remove(remoteUid);
              speakingUids.remove(remoteUid);
              _notify();
            },
            onAudioVolumeIndication: (
              RtcConnection connection,
              List<AudioVolumeInfo> speakers,
              int speakerNumber,
              int totalVolume,
            ) {
              final next = <int>{};
              for (final sp in speakers) {
                final u = sp.uid;
                final vol = sp.volume ?? 0;
                if (u != null && vol > 12) {
                  next.add(u);
                }
              }
              if (!setEquals(next, speakingUids)) {
                speakingUids
                  ..clear()
                  ..addAll(next);
                _notify();
              }
            },
            onError: (ErrorCodeType err, String msg) {
              final text = msg.isNotEmpty ? msg : err.name;
              lastError = 'Voice error (${err.name}): $text';
              if (err == ErrorCodeType.errInvalidToken ||
                  err == ErrorCodeType.errTokenExpired ||
                  err == ErrorCodeType.errNotInitialized) {
                joining = false;
                joined = false;
              }
              _notify();
            },
          ),
        );

        // Optional audio tuning wrapped individually so one unsupported call never aborts join
        try {
          await eng.enableAudio();
        } catch (_) {}
        try {
          await eng.setAudioProfile(
            profile: AudioProfileType.audioProfileSpeechStandard,
            scenario: AudioScenarioType.audioScenarioGameStreaming,
          );
        } catch (_) {}
        try {
          await eng.setDefaultAudioRouteToSpeakerphone(true);
        } catch (_) {}
        try {
          await eng.enableAudioVolumeIndication(
            interval: 300,
            smooth: 3,
            reportVad: true,
          );
        } catch (_) {}

        _engine = eng;
      }

      muted = false;
      speakerOn = true;

      // Join channel FIRST — speakerphone & mute are applied safely inside onJoinChannelSuccess!
      try {
        await _engine!.joinChannel(
          token: token,
          channelId: channel,
          uid: uid,
          options: const ChannelMediaOptions(
            clientRoleType: ClientRoleType.clientRoleBroadcaster,
            publishMicrophoneTrack: true,
            autoSubscribeAudio: true,
          ),
        );
      } catch (e) {
        if (e is AgoraRtcException && e.code == -7) {
          await _resetEngine();
        }
        lastError = _formatAgoraError(e);
        joining = false;
        joined = false;
        _notify();
        return lastError;
      }
      return null;
    } catch (e) {
      lastError = _formatAgoraError(e);
      joining = false;
      joined = false;
      _notify();
      return lastError;
    }
  }

  Future<void> toggleMute() async {
    if (_engine == null || !joined) return;
    muted = !muted;
    try {
      await _engine!.muteLocalAudioStream(muted);
    } catch (_) {}
    _notify();
  }

  Future<void> toggleSpeaker() async {
    if (_engine == null || !joined) return;
    speakerOn = !speakerOn;
    try {
      await _engine!.setEnableSpeakerphone(speakerOn);
    } catch (_) {}
    _notify();
  }

  Future<void> leave() async {
    if (_engine == null) {
      joined = false;
      joining = false;
      speakingUids.clear();
      remoteUids.clear();
      _notify();
      return;
    }
    try {
      if (joined || joining) {
        await _engine!.leaveChannel();
      }
    } catch (_) {}
    joined = false;
    joining = false;
    activeChannel = null;
    speakingUids.clear();
    remoteUids.clear();
    _notify();
  }

  Future<void> dispose() async {
    onStateChanged = null;
    await _resetEngine();
    joined = false;
    joining = false;
    speakingUids.clear();
    remoteUids.clear();
  }
}
