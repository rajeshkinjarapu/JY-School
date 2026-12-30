import 'dart:async';
import 'package:agora_rtc_engine/agora_rtc_engine.dart';
import 'package:flutter/foundation.dart';
import 'package:permission_handler/permission_handler.dart';
import 'socket_service.dart';

class AgoraVoiceService {
  // Single shared native engine — Agora Android SDK is a global singleton!
  // Reusing it across rooms prevents ERR_NOT_INITIALIZED (-7) & ERR_JOIN_CHANNEL_REJECTED (-17).
  static RtcEngine? _sharedEngine;
  static String? _sharedAppId;
  static RtcEngineEventHandler? _sharedHandler;

  final SocketService _socket = SocketService();

  bool joining = false;
  bool joined = false;
  bool muted = false;
  bool speakerOn = true;
  String? activeChannel;
  int? localUid;
  String? lastError;
  final Set<int> speakingUids = <int>{};
  final Set<int> remoteUids = <int>{};

  Completer<String?>? _joinCompleter;
  VoidCallback? onStateChanged;

  bool get isSomeoneSpeaking => speakingUids.isNotEmpty;
  int get participantCount => (joined ? 1 : 0) + remoteUids.length;

  void _notify() {
    onStateChanged?.call();
  }

  void _finishJoin(String? err) {
    final c = _joinCompleter;
    _joinCompleter = null;
    if (c != null && !c.isCompleted) {
      c.complete(err);
    }
  }

  String _formatAgoraError(Object err) {
    if (err is AgoraRtcException) {
      switch (err.code) {
        case -7:
          return 'Voice engine not initialized (-7). Please try again.';
        case -17:
          return 'Voice join rejected (-17). Please close & reopen the app once.';
        case -101:
          return 'Invalid Agora App ID (-101). Check server config.';
        case -109:
          return 'Voice token expired (-109). Please try again.';
        case -110:
          return 'Invalid voice token (-110). Check Agora App Certificate.';
        default:
          return 'Voice error (${err.code}): ${err.message ?? 'Please try again.'}';
      }
    }
    return err.toString().replaceFirst('Exception: ', '');
  }

  Future<void> _applyPostJoinAudio() async {
    final eng = _sharedEngine;
    if (eng == null || !joined) return;
    try {
      await eng.setEnableSpeakerphone(speakerOn);
    } catch (_) {}
    try {
      await eng.muteLocalAudioStream(muted);
    } catch (_) {}
  }

  Future<RtcEngine> _ensureEngine(String appId) async {
    if (_sharedEngine != null && _sharedAppId == appId) {
      return _sharedEngine!;
    }
    // App ID changed — safely dispose old engine first
    if (_sharedEngine != null) {
      final old = _sharedEngine!;
      _sharedEngine = null;
      _sharedAppId = null;
      try {
        if (_sharedHandler != null) old.unregisterEventHandler(_sharedHandler!);
      } catch (_) {}
      _sharedHandler = null;
      try {
        await old.leaveChannel();
      } catch (_) {}
      try {
        await old.release();
      } catch (_) {}
    }

    final eng = createAgoraRtcEngine();
    try {
      await eng.initialize(
        RtcEngineContext(
          appId: appId,
          channelProfile: ChannelProfileType.channelProfileLiveBroadcasting,
        ),
      );
    } catch (e) {
      try {
        await eng.release();
      } catch (_) {}
      rethrow;
    }

    // Optional audio setup wrapped individually so no single call aborts joining
    try {
      await eng.enableAudio();
    } catch (_) {}
    try {
      await eng.setClientRole(role: ClientRoleType.clientRoleBroadcaster);
    } catch (_) {}
    try {
      await eng.setAudioProfile(
        profile: AudioProfileType.audioProfileSpeechStandard,
        scenario: AudioScenarioType.audioScenarioDefault,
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

    _sharedEngine = eng;
    _sharedAppId = appId;
    return eng;
  }

  void _attachHandler(RtcEngine eng, String channel, int uid) {
    if (_sharedHandler != null) {
      try {
        eng.unregisterEventHandler(_sharedHandler!);
      } catch (_) {}
      _sharedHandler = null;
    }

    final handler = RtcEngineEventHandler(
      onJoinChannelSuccess: (RtcConnection connection, int elapsed) {
        joined = true;
        joining = false;
        activeChannel = connection.channelId ?? channel;
        localUid = connection.localUid ?? uid;
        lastError = null;
        _finishJoin(null);
        _notify();
        _applyPostJoinAudio();
      },
      onLeaveChannel: (RtcConnection connection, RtcStats stats) {
        joined = false;
        if (_joinCompleter == null) {
          joining = false;
        }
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
      onConnectionStateChanged: (
        RtcConnection connection,
        ConnectionStateType state,
        ConnectionChangedReasonType reason,
      ) {
        if (state == ConnectionStateType.connectionStateFailed) {
          final msg = 'Voice connection failed (${reason.name}).';
          lastError = msg;
          joining = false;
          joined = false;
          _finishJoin(msg);
          _notify();
        }
      },
      onError: (ErrorCodeType err, String msg) {
        final text = msg.isNotEmpty ? msg : err.name;
        final formatted = 'Voice error (${err.name}): $text';
        lastError = formatted;
        // Stop spinner immediately on any join/auth/init error
        if (joining) {
          joining = false;
          joined = false;
          _finishJoin(formatted);
        }
        _notify();
      },
    );

    _sharedHandler = handler;
    eng.registerEventHandler(handler);
  }

  Future<void> _joinOnce(RtcEngine eng, String token, String channel, int uid) async {
    await eng.joinChannel(
      token: token,
      channelId: channel,
      uid: uid,
      options: const ChannelMediaOptions(
        clientRoleType: ClientRoleType.clientRoleBroadcaster,
        publishMicrophoneTrack: true,
        autoSubscribeAudio: true,
      ),
    );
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
      // 1. Request microphone permission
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

      if (appId.length != 32 || !RegExp(r'^[a-fA-F0-9]{32}$').hasMatch(appId)) {
        lastError = 'Server Agora App ID is invalid. Please configure a real 32-char App ID.';
        joining = false;
        _notify();
        return lastError;
      }
      if (channel.isEmpty) {
        lastError = 'Voice channel name missing from server.';
        joining = false;
        _notify();
        return lastError;
      }

      // 3. Initialize / reuse the global singleton engine safely
      final eng = await _ensureEngine(appId);

      // 4. Always leave any previous/stale channel BEFORE attaching handler (prevents -17 & stale leave race!)
      try {
        await eng.leaveChannel();
      } catch (_) {}
      await Future<void>.delayed(const Duration(milliseconds: 220));
      _attachHandler(eng, channel, uid);

      muted = false;
      speakerOn = true;
      _joinCompleter = Completer<String?>();

      // 5. Join channel with automatic single retry on -17 (ERR_JOIN_CHANNEL_REJECTED)
      try {
        await _joinOnce(eng, token, channel, uid);
      } catch (e) {
        if (e is AgoraRtcException && e.code == -17) {
          try {
            await eng.leaveChannel();
          } catch (_) {}
          await Future<void>.delayed(const Duration(milliseconds: 450));
          await _joinOnce(eng, token, channel, uid);
        } else {
          rethrow;
        }
      }

      // 6. Wait for actual onJoinChannelSuccess / onError (max 10s so spinner NEVER hangs!)
      final joinResult = await _joinCompleter!.future.timeout(
        const Duration(seconds: 10),
        onTimeout: () => 'Voice connection timed out. Please check internet & try again.',
      );

      if (joinResult != null) {
        lastError = joinResult;
        joining = false;
        joined = false;
        try {
          await eng.leaveChannel();
        } catch (_) {}
        _notify();
        return joinResult;
      }
      return null;
    } catch (e) {
      final msg = _formatAgoraError(e);
      lastError = msg;
      joining = false;
      joined = false;
      _finishJoin(msg);
      _notify();
      return msg;
    }
  }

  Future<void> toggleMute() async {
    final eng = _sharedEngine;
    if (eng == null || !joined) return;
    muted = !muted;
    try {
      await eng.muteLocalAudioStream(muted);
    } catch (_) {}
    _notify();
  }

  Future<void> toggleSpeaker() async {
    final eng = _sharedEngine;
    if (eng == null || !joined) return;
    speakerOn = !speakerOn;
    try {
      await eng.setEnableSpeakerphone(speakerOn);
    } catch (_) {}
    _notify();
  }

  Future<void> leave() async {
    final eng = _sharedEngine;
    if (eng != null) {
      try {
        await eng.leaveChannel();
      } catch (_) {}
    }
    joined = false;
    joining = false;
    activeChannel = null;
    speakingUids.clear();
    remoteUids.clear();
    _finishJoin(null);
    _notify();
  }

  Future<void> dispose() async {
    onStateChanged = null;
    final eng = _sharedEngine;
    if (eng != null) {
      if (joined || joining) {
        try {
          await eng.leaveChannel();
        } catch (_) {}
      }
      if (_sharedHandler != null) {
        try {
          eng.unregisterEventHandler(_sharedHandler!);
        } catch (_) {}
        _sharedHandler = null;
      }
    }
    joined = false;
    joining = false;
    activeChannel = null;
    speakingUids.clear();
    remoteUids.clear();
    _finishJoin(null);
  }
}
