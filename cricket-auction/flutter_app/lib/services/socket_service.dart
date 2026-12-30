import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../config/app_config.dart';
import '../models/auction_models.dart';

class SocketService {
  io.Socket? _socket;
  int serverOffsetMs = 0;

  void Function(AuctionRoomSnapshot snapshot)? onRoomState;
  void Function(bool connected)? onConnectionChange;
  void Function(String code)? onRoomDeleted;
  void Function(String message)? onError;
  void Function(Map<String, dynamic> reaction)? onReaction;
  void Function(Map<String, dynamic> voiceNote)? onVoiceNote;

  bool get isConnected => _socket?.connected == true;

  Map<String, String> _jsonHeaders({bool withAuth = false}) => {
        'Content-Type': 'application/json',
        if (withAuth && AppConfig.authToken.isNotEmpty)
          'Authorization': 'Bearer ${AppConfig.authToken}',
      };

  Map<String, dynamic> _decodeJson(http.Response res) {
    final raw = res.body.trim();
    if (!raw.startsWith('{') && !raw.startsWith('[')) {
      throw Exception('Server needs update or returned HTML (HTTP ${res.statusCode}).');
    }
    final decoded = jsonDecode(raw);
    if (decoded is Map<String, dynamic>) return decoded;
    return Map<String, dynamic>.from(decoded as Map);
  }

  Future<Map<String, dynamic>> register({
    required String name,
    required String mobile,
    required String pin,
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/auth/register');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(),
          body: jsonEncode({
            'name': name.trim(),
            'mobile': mobile.trim(),
            'pin': pin.trim(),
            'role': 'PLAYER',
          }),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Registration failed');
    }
    final user = Map<String, dynamic>.from(body['user'] as Map);
    await AppConfig.saveSession(
      token: body['token'].toString(),
      id: user['id'].toString(),
      name: user['name'].toString(),
      mobile: (user['mobile'] ?? '').toString(),
      role: user['role'].toString(),
      userCoins: (user['coins'] as num?)?.toInt() ?? 0,
    );
    return user;
  }

  Future<Map<String, dynamic>> login({
    required String identifier,
    required String pin,
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/auth/login');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(),
          body: jsonEncode({
            'identifier': identifier.trim(),
            'pin': pin.trim(),
          }),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (body['requirePin'] == true) {
      throw Exception('PIN_REQUIRED:${body['message'] ?? 'Please enter your 4-6 digit PIN.'}');
    }
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Login failed');
    }
    final user = Map<String, dynamic>.from(body['user'] as Map);
    await AppConfig.saveSession(
      token: body['token'].toString(),
      id: user['id'].toString(),
      name: user['name'].toString(),
      mobile: (user['mobile'] ?? '').toString(),
      role: user['role'].toString(),
      userCoins: (user['coins'] as num?)?.toInt() ?? 0,
    );
    return user;
  }

  Future<Map<String, dynamic>> fetchAdminUsers() async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/users');
    final res = await http
        .get(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to load users');
    }
    return body;
  }

  Future<void> updateUserRole(String userId, String role) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/users/${Uri.encodeComponent(userId)}/role');
    final res = await http
        .patch(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({'role': role.toUpperCase()}),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to update role');
    }
  }

  Future<Map<String, dynamic>> updateAdminUser({
    required String userId,
    required String name,
    required String mobile,
    String? role,
    String? newPin,
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/users/${Uri.encodeComponent(userId)}');
    final payload = <String, dynamic>{
      'name': name.trim(),
      'mobile': mobile.trim(),
      if (role != null) 'role': role.toUpperCase(),
      if (newPin != null && newPin.trim().isNotEmpty) 'newPin': newPin.trim(),
    };
    final res = await http
        .patch(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode(payload),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to update player');
    }
    return body;
  }

  Future<void> deleteUser(String userId) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/users/${Uri.encodeComponent(userId)}');
    final res = await http
        .delete(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to delete user');
    }
  }

  // ── Coins Wallet & Admin Top-Up APIs ──
  Future<Map<String, dynamic>> fetchMyWallet() async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/wallet/me');
    final res = await http
        .get(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to load wallet');
    }
    AppConfig.coins = (body['coins'] as num?)?.toInt() ?? AppConfig.coins;
    AppConfig.entryFee = (body['entryFee'] as num?)?.toInt() ?? 10;
    return body;
  }

  Future<Map<String, dynamic>> submitCoinRequest({
    required int coins,
    required int priceInr,
    required String utr,
    String note = '',
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/coins/request');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({
            'coins': coins,
            'priceInr': priceInr,
            'utr': utr.trim(),
            'note': note.trim(),
          }),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to submit request');
    }
    return body;
  }

  Future<Map<String, dynamic>> fetchAdminCoinRequests() async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/coin-requests');
    final res = await http
        .get(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to load coin requests');
    }
    return body;
  }

  Future<void> approveCoinRequest(String requestId, {String note = ''}) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/coin-requests/${Uri.encodeComponent(requestId)}/approve');
    final res = await http
        .post(uri, headers: _jsonHeaders(withAuth: true), body: jsonEncode({'note': note}))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to approve request');
    }
  }

  Future<void> rejectCoinRequest(String requestId, {String note = ''}) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/coin-requests/${Uri.encodeComponent(requestId)}/reject');
    final res = await http
        .post(uri, headers: _jsonHeaders(withAuth: true), body: jsonEncode({'note': note}))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to reject request');
    }
  }

  Future<int> adminAdjustUserCoins(String userId, int delta, {String note = ''}) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/users/${Uri.encodeComponent(userId)}/coins');
    final res = await http
        .post(uri, headers: _jsonHeaders(withAuth: true), body: jsonEncode({'delta': delta, 'note': note}))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to update coins');
    }
    return (body['coins'] as num?)?.toInt() ?? 0;
  }

  Future<Map<String, dynamic>> fetchAdminCoinSettings() async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/coin-settings');
    final res = await http
        .get(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to load settings');
    }
    return body;
  }

  Future<Map<String, dynamic>> lookupUserByMobile(String mobile) async {
    final uri = Uri.parse(
      '${AppConfig.serverUrl}/api/coins/lookup-user?mobile=${Uri.encodeComponent(mobile.trim())}',
    );
    final res = await http
        .get(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Player not found');
    }
    return Map<String, dynamic>.from(body['recipient'] as Map);
  }

  Future<Map<String, dynamic>> transferCoins({
    required String mobile,
    required int amount,
    required String pin,
    String note = '',
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/coins/transfer');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({
            'mobile': mobile.trim(),
            'amount': amount,
            'pin': pin.trim(),
            'note': note.trim(),
          }),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Transfer failed');
    }
    AppConfig.coins = (body['coins'] as num?)?.toInt() ?? AppConfig.coins;
    return body;
  }

  Future<Map<String, dynamic>> fetchAdminFund() async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/fund');
    final res = await http
        .get(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to load admin fund');
    }
    return Map<String, dynamic>.from(body['fund'] as Map);
  }

  Future<Map<String, dynamic>> adjustAdminFund(int delta, {String note = ''}) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/fund');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({'delta': delta, 'note': note.trim()}),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to update admin fund');
    }
    return Map<String, dynamic>.from(body['fund'] as Map);
  }

  Future<Map<String, dynamic>> adminAdjustUserCoinsByMobile({
    required String mobile,
    required int delta,
    String note = '',
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/users/by-mobile/coins');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({
            'mobile': mobile.trim(),
            'delta': delta,
            'note': note.trim(),
          }),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to update coins');
    }
    return body;
  }

  Future<Map<String, dynamic>> updateAdminCoinSettings({
    required String upiId,
    required String payeeName,
    required int entryFee,
    int? adminCommissionPct,
    int? transferFeePct,
    List<Map<String, dynamic>>? packs,
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/coin-settings');
    final res = await http
        .put(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({
            'upiId': upiId.trim(),
            'payeeName': payeeName.trim(),
            'entryFee': entryFee,
            if (adminCommissionPct != null) 'adminCommissionPct': adminCommissionPct,
            if (transferFeePct != null) 'transferFeePct': transferFeePct,
            if (packs != null) 'packs': packs,
          }),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to save settings');
    }
    return body;
  }

  Future<bool> verifySession() async {
    if (!AppConfig.isLoggedIn) return false;
    try {
      final uri = Uri.parse('${AppConfig.serverUrl}/api/auth/me');
      final res = await http
          .get(uri, headers: _jsonHeaders(withAuth: true))
          .timeout(const Duration(seconds: 5));
      if (res.statusCode == 401) {
        return false;
      }
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body) as Map<String, dynamic>;
        final user = Map<String, dynamic>.from(body['user'] as Map);
        await AppConfig.saveSession(
          token: AppConfig.authToken,
          id: user['id'].toString(),
          name: user['name'].toString(),
          mobile: (user['mobile'] ?? '').toString(),
          role: user['role'].toString(),
          userCoins: (user['coins'] as num?)?.toInt() ?? AppConfig.coins,
        );
      }
      return true;
    } catch (_) {
      // Keep offline session intact if server is temporarily unreachable
      return true;
    }
  }

  Future<List<PublicRoomSummary>> fetchPublicRooms() async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/rooms');
    final res = await http.get(uri).timeout(const Duration(seconds: 6));
    if (res.statusCode != 200) throw Exception('Server error ${res.statusCode}');
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    final list = (body['rooms'] as List?) ?? [];
    return list
        .map((e) => PublicRoomSummary.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
  }

  Future<bool> checkHealth() async {
    try {
      final uri = Uri.parse('${AppConfig.serverUrl}/api/health');
      final res = await http.get(uri).timeout(const Duration(seconds: 4));
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  Future<Map<String, int>> fetchPlayerPhotoManifest() async {
    try {
      final uri = Uri.parse('${AppConfig.serverUrl}/api/player-photos/manifest');
      final res = await http.get(uri).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final body = _decodeJson(res);
        final raw = body['versions'];
        if (raw is Map) {
          final parsed = <String, int>{};
          raw.forEach((k, v) {
            final ts = (v as num?)?.toInt() ?? 0;
            if (ts > 0) parsed[k.toString().toLowerCase()] = ts;
          });
          AppConfig.playerPhotoVersions = parsed;
          return parsed;
        }
      }
    } catch (_) {}
    return AppConfig.playerPhotoVersions;
  }

  Future<Map<String, dynamic>> uploadAdminPlayerPhoto({
    required String name,
    required String imageBase64,
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/player-photo');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({
            'name': name.trim(),
            'imageBase64': imageBase64,
          }),
        )
        .timeout(const Duration(seconds: 30));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Photo upload failed');
    }
    final ver = (body['version'] as num?)?.toInt() ?? DateTime.now().millisecondsSinceEpoch;
    AppConfig.playerPhotoVersions[name.trim().toLowerCase()] = ver;
    return body;
  }

  Future<void> deleteAdminPlayerPhoto(String name) async {
    final uri = Uri.parse(
      '${AppConfig.serverUrl}/api/admin/player-photo?name=${Uri.encodeComponent(name.trim())}',
    );
    final res = await http
        .delete(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 10));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to reset photo');
    }
    AppConfig.playerPhotoVersions.remove(name.trim().toLowerCase());
  }

  Future<List<AuctionPlayer>> fetchCustomPlayers() async {
    try {
      final uri = Uri.parse('${AppConfig.serverUrl}/api/custom-players');
      final res = await http.get(uri).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final body = _decodeJson(res);
        final raw = body['players'];
        if (raw is List) {
          final parsed = raw
              .whereType<Map>()
              .map((m) => AuctionPlayer.fromJson(Map<String, dynamic>.from(m)))
              .toList();
          AppConfig.customPlayers = parsed;
          return parsed;
        }
      }
    } catch (_) {}
    return AppConfig.customPlayers;
  }

  Future<AuctionPlayer> addAdminCustomPlayer({
    required String name,
    required String role,
    required String country,
    required bool overseas,
    required int basePrice,
    required String set,
    required int rating,
    Map<String, dynamic>? stats,
    List<String>? traits,
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/custom-players');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({
            'name': name.trim(),
            'role': role.toUpperCase(),
            'country': country.trim(),
            'overseas': overseas,
            'basePrice': basePrice,
            'set': set,
            'rating': rating,
            if (stats != null && stats.isNotEmpty) 'stats': stats,
            if (traits != null && traits.isNotEmpty) 'traits': traits,
          }),
        )
        .timeout(const Duration(seconds: 10));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to add player');
    }
    final player = AuctionPlayer.fromJson(Map<String, dynamic>.from(body['player'] as Map));
    AppConfig.customPlayers = [...AppConfig.customPlayers, player];
    return player;
  }

  Future<void> deleteAdminCustomPlayer(String id, String name) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/admin/custom-players/${Uri.encodeComponent(id)}');
    final res = await http
        .delete(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 10));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Failed to delete player');
    }
    AppConfig.customPlayers = AppConfig.customPlayers.where((p) => p.id != id).toList();
    AppConfig.playerPhotoVersions.remove(name.trim().toLowerCase());
  }

  Future<AuctionRoomSnapshot> createRoom({
    required String name,
    required String mode,
    required bool isPublic,
    required bool enableBots,
    required int timerSeconds,
    required int purse,
    required int minSquad,
    required int maxSquad,
    required int maxOverseas,
    required String currencyMode,
    required int customIncrement,
    int? entryFee,
    bool? liveVoiceEnabled,
    List<Map<String, dynamic>>? teams,
    List<Map<String, dynamic>>? players,
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/rooms');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({
            'name': name,
            'mode': mode,
            'isPublic': isPublic,
            'hostName': AppConfig.userName,
            'hostClientId': AppConfig.clientId,
            'enableBots': enableBots,
            'timerSeconds': timerSeconds,
            'purse': purse,
            'minSquad': minSquad,
            'maxSquad': maxSquad,
            'maxOverseas': maxOverseas,
            'currencyMode': currencyMode,
            'customIncrement': customIncrement,
            if (entryFee != null) 'entryFee': entryFee,
            if (liveVoiceEnabled != null) 'liveVoiceEnabled': liveVoiceEnabled,
            if (teams != null && teams.isNotEmpty) 'teams': teams,
            if (players != null && players.isNotEmpty) 'players': players,
          }),
        )
        .timeout(const Duration(seconds: 8));
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Could not create room');
    }
    if (body['coins'] is num) {
      AppConfig.coins = (body['coins'] as num).toInt();
    }
    return AuctionRoomSnapshot.fromJson(Map<String, dynamic>.from(body['room'] as Map));
  }

  Future<Map<String, dynamic>> fetchAgoraToken(String roomCode) async {
    final uri = Uri.parse(
      '${AppConfig.serverUrl}/api/voice/agora-token?room=${Uri.encodeComponent(roomCode.trim().toUpperCase())}',
    );
    final res = await http
        .get(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Could not join live voice.');
    }
    return body;
  }

  Future<int> fetchRoomEntryFee(String code) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/rooms/${Uri.encodeComponent(code.trim().toUpperCase())}');
    final res = await http.get(uri).timeout(const Duration(seconds: 6));
    final body = _decodeJson(res);
    if (res.statusCode == 404 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Room not found.');
    }
    final room = Map<String, dynamic>.from(body['room'] as Map);
    if (room['isFreeRoom'] == true) return 0;
    return (room['entryFee'] as num?)?.toInt() ?? AppConfig.entryFee;
  }

  Future<void> deleteRoom(String code) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/rooms/${Uri.encodeComponent(code.toUpperCase())}');
    final res = await http
        .delete(uri, headers: _jsonHeaders(withAuth: true))
        .timeout(const Duration(seconds: 6));
    if (res.statusCode >= 400) {
      String msg = 'Could not delete room';
      try {
        final body = jsonDecode(res.body) as Map<String, dynamic>;
        msg = body['message']?.toString() ?? msg;
      } catch (_) {}
      throw Exception(msg);
    }
  }

  void connectAndJoin(String code) {
    disconnect();
    final sock = io.io(
      AppConfig.serverUrl,
      io.OptionBuilder()
          .setTransports(['websocket', 'polling'])
          .setAuth({'token': AppConfig.authToken})
          .enableForceNew()
          .disableAutoConnect()
          .enableReconnection()
          .setReconnectionAttempts(999)
          .setReconnectionDelay(1000)
          .build(),
    );
    _socket = sock;

    sock.onConnect((_) {
      onConnectionChange?.call(true);
      sock.emit('room:join', {
        'code': code.toUpperCase(),
        'name': AppConfig.userName,
        'clientId': AppConfig.clientId,
        'token': AppConfig.authToken,
      });
    });

    sock.onDisconnect((_) {
      onConnectionChange?.call(false);
    });

    sock.onConnectError((_) {
      onConnectionChange?.call(false);
    });

    sock.on('room:state', (data) {
      if (data is Map) {
        final snap = AuctionRoomSnapshot.fromJson(Map<String, dynamic>.from(data));
        serverOffsetMs = snap.serverTime - DateTime.now().millisecondsSinceEpoch;
        onRoomState?.call(snap);
      }
    });

    sock.on('room:deleted', (data) {
      final delCode = data is Map ? (data['code']?.toString() ?? code) : code;
      onRoomDeleted?.call(delCode);
    });

    sock.on('room:error', (data) {
      final msg = data is Map ? (data['message']?.toString() ?? 'Action rejected') : 'Action rejected';
      onError?.call(msg);
    });

    sock.on('room:reaction', (data) {
      if (data is Map) {
        onReaction?.call(Map<String, dynamic>.from(data));
      }
    });

    sock.on('room:voice_note', (data) {
      if (data is Map) {
        onVoiceNote?.call(Map<String, dynamic>.from(data));
      }
    });

    sock.connect();
  }

  void claimTeam(String code, String teamId) {
    _socket?.emit('room:claim_team', {
      'code': code,
      'teamId': teamId,
      'ownerName': AppConfig.userName,
      'clientId': AppConfig.clientId,
    });
  }

  void startAuction(String code) {
    _socket?.emit('room:start', {'code': code});
  }

  void placeBid(String code, String teamId, {void Function(String? err)? onDone}) {
    final sock = _socket;
    if (sock == null || !sock.connected) {
      sock?.connect();
      onDone?.call('Reconnecting to server... please tap again.');
      return;
    }
    sock.emitWithAck(
      'room:bid',
      {
        'code': code,
        'teamId': teamId,
        'bidderName': AppConfig.userName,
      },
      ack: (res) {
        if (res is Map && res['ok'] != true) {
          onDone?.call(res['reason']?.toString() ?? 'Bid rejected');
        } else {
          onDone?.call(null);
        }
      },
    );
  }

  void hostAction(String code, String event) {
    _socket?.emit(event, {'code': code});
  }

  void passLot(String code, {void Function(String? err)? onDone}) {
    final sock = _socket;
    if (sock == null || !sock.connected) {
      sock?.connect();
      onDone?.call('Reconnecting to server...');
      return;
    }
    sock.emitWithAck('room:pass', {'code': code}, ack: (res) {
      if (res is Map && res['ok'] != true) {
        onDone?.call(res['reason']?.toString() ?? res['message']?.toString() ?? 'Cannot pass');
      } else {
        onDone?.call(null);
      }
    });
  }

  void sendReaction(String code, String emoji) {
    _socket?.emit('room:reaction', {'code': code, 'emoji': emoji});
  }

  Future<AuctionRoomSnapshot> proposeTrade({
    required String code,
    required String fromTeamId,
    required String toTeamId,
    required List<String> offerPlayerIds,
    required List<String> requestPlayerIds,
  }) async {
    final uri = Uri.parse('${AppConfig.serverUrl}/api/rooms/${Uri.encodeComponent(code.toUpperCase())}/trade');
    final res = await http
        .post(
          uri,
          headers: _jsonHeaders(withAuth: true),
          body: jsonEncode({
            'fromTeamId': fromTeamId,
            'toTeamId': toTeamId,
            'offerPlayerIds': offerPlayerIds,
            'requestPlayerIds': requestPlayerIds,
          }),
        )
        .timeout(const Duration(seconds: 8));
    final body = _decodeJson(res);
    if (res.statusCode >= 400 || body['ok'] != true) {
      throw Exception(body['message']?.toString() ?? 'Trade failed');
    }
    return AuctionRoomSnapshot.fromJson(Map<String, dynamic>.from(body['room'] as Map));
  }

  void sendChat(String code, String text) {
    _socket?.emit('room:chat', {
      'code': code,
      'sender': AppConfig.userName,
      'text': text,
    });
  }

  void sendVoiceNote({
    required String code,
    required String audioBase64,
    required String mimeType,
    required int durationMs,
    void Function(String? error)? onDone,
  }) {
    _socket?.emitWithAck(
      'room:voice_note',
      {
        'code': code,
        'audioBase64': audioBase64,
        'mimeType': mimeType,
        'durationMs': durationMs,
      },
      ack: (res) {
        if (onDone == null) return;
        if (res is Map && res['ok'] == true) {
          onDone(null);
        } else {
          onDone(res is Map ? (res['message']?.toString() ?? 'Voice send failed') : 'Voice send failed');
        }
      },
    );
  }

  void disconnect() {
    if (_socket != null) {
      _socket!.dispose();
      _socket = null;
    }
  }
}
