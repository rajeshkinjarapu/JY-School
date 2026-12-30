import 'package:shared_preferences/shared_preferences.dart';
import '../models/auction_models.dart';

class AppConfig {
  static const String serverUrl = 'http://66.116.252.191:20100';
  static const String _userNameKey = 'ca_user_name';
  static const String _clientIdKey = 'ca_client_id';
  static const String _authTokenKey = 'ca_auth_token';
  static const String _userIdKey = 'ca_user_id';
  static const String _userMobileKey = 'ca_user_mobile';
  static const String _userRoleKey = 'ca_user_role';

  static String userName = 'Auction Owner';
  static String clientId = 'm-guest';
  static String authToken = '';
  static String userId = '';
  static String userMobile = '';
  static String userRole = ''; // 'ADMIN' or 'PLAYER'
  static int coins = 0;
  static int entryFee = 10;
  static Map<String, int> playerPhotoVersions = {};
  static List<AuctionPlayer> customPlayers = [];

  static String playerPhotoUrl(String name) {
    final clean = name.trim();
    final key = clean.toLowerCase();
    final ver = playerPhotoVersions[key];
    final base = '$serverUrl/api/player-photo?name=${Uri.encodeComponent(clean)}';
    return ver != null ? '$base&v=$ver' : base;
  }

  static bool get isLoggedIn => authToken.isNotEmpty && userId.isNotEmpty && userRole.isNotEmpty;
  static bool get isAdmin => userRole == 'ADMIN';

  static Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('ca_server_url');
    userName = prefs.getString(_userNameKey)?.trim().isNotEmpty == true
        ? prefs.getString(_userNameKey)!.trim()
        : 'Auction Owner';

    authToken = prefs.getString(_authTokenKey) ?? '';
    userId = prefs.getString(_userIdKey) ?? '';
    userMobile = prefs.getString(_userMobileKey) ?? '';
    userRole = prefs.getString(_userRoleKey) ?? '';

    final savedId = prefs.getString(_clientIdKey);
    if (userId.isNotEmpty) {
      clientId = userId;
    } else if (savedId != null && savedId.isNotEmpty) {
      clientId = savedId;
    } else {
      clientId = 'm-${DateTime.now().millisecondsSinceEpoch}';
      await prefs.setString(_clientIdKey, clientId);
    }
  }

  static Future<void> saveSession({
    required String token,
    required String id,
    required String name,
    required String mobile,
    required String role,
    int? userCoins,
  }) async {
    authToken = token;
    userId = id;
    userName = name.trim().isEmpty ? 'Owner' : name.trim();
    userMobile = mobile.trim();
    userRole = role.toUpperCase();
    clientId = id;
    if (userCoins != null) coins = userCoins;

    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_authTokenKey, authToken);
    await prefs.setString(_userIdKey, userId);
    await prefs.setString(_userNameKey, userName);
    await prefs.setString(_userMobileKey, userMobile);
    await prefs.setString(_userRoleKey, userRole);
    await prefs.setString(_clientIdKey, clientId);
  }

  static Future<void> clearSession() async {
    authToken = '';
    userId = '';
    userMobile = '';
    userRole = '';
    coins = 0;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_authTokenKey);
    await prefs.remove(_userIdKey);
    await prefs.remove(_userMobileKey);
    await prefs.remove(_userRoleKey);
  }

  static Future<void> saveUserName(String name) async {
    final clean = name.trim();
    userName = clean.isEmpty ? 'Auction Owner' : clean;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_userNameKey, userName);
  }
}
