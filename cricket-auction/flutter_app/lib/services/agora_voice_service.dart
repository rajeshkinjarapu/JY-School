import 'dart:async';
import 'package:agora_rtc_engine/agora_rtc_engine.dart';
import 'package:flutter/foundation.dart';
import 'package:permission_handler/permission_handler.dart';
import 'socket_service.dart';

class AgoraVoiceService {
  // Single shared native engine — Agora Android SDK is a process-wide singleton!
  static RtcEngine? _sharedEngine;
  static String? _sharedAppId;
  static RtcEngineEventHandler? _sharedHandler;
  static bool _isEngineInChannel = false;
  static Completer<void>? _leaveCompleter;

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

  static void _finishLeave() {
    final c = _leaveCompleter;
    _leaveCompleter = null;
    if (c != null && !c.isCompleted) {
      c.complete();
    }
  }

  String _formatAgoraError(
    Object err, {
    String? channel,
    int? uid,
    int? tokenLen,
    String? connState,
  }) {
    final diag = (channel != null || connState != null)
        ? ' [st=${connState ?? '?'} ch=${channel ?? '?'} uid=${uid ?? 0} tok=${tokenLen ?? 0}]'
        : '';
    if (err is AgoraRtcException) {
      switch (err.code) {
        case -7:
          return 'Voice engine not initialized (-7). Please try again.';
        case -17:
          return 'Voice join rejected (-17)$diag. Please close & reopen app.';
        case -101:
          return 'Invalid Agora App ID (-101). Check server config.';
        case -109:
          return 'Voice token expired (-109). Please try again.';
        case -110:
          return 'Invalid voice token (-110). Check Agora App Certificate.';
        default:
          return 'Voice error (${err.code}): ${err.message ?? 'Please try again.'}$diag';
      }
    }
    return '${err.toString().replaceFirst('Exception: ', '')}$diag';
  }

  Future<String> _readConnStateName(RtcEngine eng) async {
    try {
      final st = await eng.getConnectionState();
      return st.name;
    } catch (_) {
      return 'unknown';
    }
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

  Future<void> _hardResetEngine() async {
    final old = _sharedEngine;
    _sharedEngine = null;
    _sharedAppId = null;
    _isEngineInChannel = false;
    final oldHandler = _sharedHandler;
    _sharedHandler = null;
    _finishLeave();
    if (old != null) {
      try {
        if (oldHandler != null) old.unregisterEventHandler(oldHandler);
      } catch (_) {}
      try {
        await old.leaveChannel();
      } catch (_) {}
      await Future<void>.delayed(const Duration(milliseconds: 250));
      try {
        await old.release();
      } catch (_) {}
      await Future<void>.delayed(const Duration(milliseconds: 500));
    }
  }

  Future<RtcEngine> _ensureEngine(String appId, {bool forceRebuild = false}) async {
    if (!forceRebuild && _sharedEngine != null && _sharedAppId == appId) {
      return _sharedEngine!;
    }
    if (_sharedEngine != null) {
      await _hardResetEngine();
    }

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
      rethrow;
    }

    // Optional audio setup wrapped individually so no single call aborts joining
    try {
      await eng.enableAudio();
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
        _isEngineInChannel = true;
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
        _isEngineInChannel = false;
        joined = false;
        if (_joinCompleter == null) {
          joining = false;
        }
        activeChannel = null;
        speakingUids.clear();
        remoteUids.clear();
        _finishLeave();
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
        if (state == ConnectionStateType.connectionStateDisconnected) {
          _isEngineInChannel = false;
          _finishLeave();
        }
        if (state == ConnectionStateType.connectionStateFailed) {
          _isEngineInChannel = false;
          final msg = 'Voice connection failed (${reason.name}).';
          lastError = msg;
          joining = false;
          joined = false;
          _finishJoin(msg);
          _notify();
        }
      },
      onError: (ErrorCodeType err, String msg) {
        final name = err.name;
        // Ignore harmless state-transition callbacks while resetting or preparing
        if (name == 'errOk' ||
            name == 'errLeaveChannelRejected' ||
            name == 'errNotReady' ||
            name == 'errAlreadyInUse') {
          return;
        }
        if (name == 'errJoinChannelRejected' && _joinCompleter != null) {
          _finishJoin('__RETRY_17__');
          return;
        }
        final text = msg.isNotEmpty ? msg : name;
        final formatted = 'Voice error ($name): $text';
        lastError = formatted;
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

  Future<void> _safeLeaveAndWait(RtcEngine eng, {bool force = false}) async {
    bool needsLeave = force || _isEngineInChannel;
    if (!needsLeave) {
      try {
        final st = await eng.getConnectionState();
        needsLeave = st != ConnectionStateType.connectionStateDisconnected;
      } catch (_) {
        needsLeave = false;
      }
    }
    if (!needsLeave) return;

    final waiter = Completer<void>();
    _leaveCompleter = waiter;
    try {
      await eng.leaveChannel();
    } catch (_) {
      _finishLeave();
      return;
    }
    try {
      await waiter.future.timeout(const Duration(milliseconds: 2500));
    } catch (_) {
      _finishLeave();
    }
    _isEngineInChannel = false;
    await Future<void>.delayed(const Duration(milliseconds: 280));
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

  Future<String?> _attemptJoinFlow(
    RtcEngine eng, {
    required String token,
    required String channel,
    required int uid,
    bool forceLeaveFirst = false,
  }) async {
    _attachHandler(eng, channel, uid);
    if (forceLeaveFirst || _isEngineInChannel) {
      await _safeLeaveAndWait(eng, force: forceLeaveFirst);
    } else {
      await _safeLeaveAndWait(eng, force: false);
    }

    _joinCompleter = Completer<String?>();
    try {
      await _joinOnce(eng, token, channel, uid);
    } catch (e) {
      _finishJoin(null);
      if (e is AgoraRtcException && e.code == -17) {
        return '__RETRY_17__';
      }
      rethrow;
    }

    return _joinCompleter!.future.timeout(
      const Duration(seconds: 10),
      onTimeout: () => 'Voice connection timed out. Please check internet & try again.',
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

    String? channel;
    int? uid;
    int tokenLen = 0;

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
      channel = data['channel']?.toString().trim() ?? '';
      final token = data['token']?.toString() ?? '';
      uid = (data['uid'] as num?)?.toInt() ?? 0;
      tokenLen = token.length;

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

      muted = false;
      speakerOn = true;

      // 3. Stage 1 — Normal join (skips leaveChannel if engine is already disconnected)
      var eng = await _ensureEngine(appId);
      var result = await _attemptJoinFlow(eng, token: token, channel: channel, uid: uid);

      // 4. Stage 2 — If -17, force leave + wait for onLeaveChannel callback, then retry
      if (result == '__RETRY_17__') {
        result = await _attemptJoinFlow(
          eng,
          token: token,
          channel: channel,
          uid: uid,
          forceLeaveFirst: true,
        );
      }

      // 5. Stage 3 — If STILL -17, full native engine release + rebuild (zero app restart needed!)
      if (result == '__RETRY_17__') {
        eng = await _ensureEngine(appId, forceRebuild: true);
        result = await _attemptJoinFlow(eng, token: token, channel: channel, uid: uid);
      }

      if (result == '__RETRY_17__') {
        final st = await _readConnStateName(eng);
        result = 'Voice join rejected (-17) [st=$st ch=$channel uid=$uid tok=$tokenLen].';
      }

      if (result != null) {
        lastError = result;
        joining = false;
        joined = false;
        await _safeLeaveAndWait(eng, force: false);
        _notify();
        return result;
      }
      return null;
    } catch (e) {
      final st = _sharedEngine != null ? await _readConnStateName(_sharedEngine!) : 'null';
      final msg = _formatAgoraError(
        e,
        channel: channel,
        uid: uid,
        tokenLen: tokenLen,
        connState: st,
      );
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
      await _safeLeaveAndWait(eng, force: _isEngineInChannel || joined);
    }
    _isEngineInChannel = false;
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
    if (eng != null && (joined || joining || _isEngineInChannel)) {
      try {
        await eng.leaveChannel();
      } catch (_) {}
      _isEngineInChannel = false;
      _finishLeave();
    }
    if (eng != null && _sharedHandler != null) {
      try {
        eng.unregisterEventHandler(_sharedHandler!);
      } catch (_) {}
      _sharedHandler = null;
    }
    joined = false;
    joining = false;
    activeChannel = null;
    speakingUids.clear();
    remoteUids.clear();
    _finishJoin(null);
  }
}
