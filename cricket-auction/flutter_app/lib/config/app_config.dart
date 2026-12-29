import 'package:shared_preferences/shared_preferences.dart';

class AppConfig {
  static const String defaultServerUrl = 'http://66.116.252.191:20100';
  static const String _serverUrlKey = 'ca_server_url';
  static const String _userNameKey = 'ca_user_name';
  static const String _clientIdKey = 'ca_client_id';
  static const String _authTokenKey = 'ca_auth_token';
  static const String _userIdKey = 'ca_user_id';
  static const String _userMobileKey = 'ca_user_mobile';
  static const String _userRoleKey = 'ca_user_role';

  static String serverUrl = defaultServerUrl;
  static String userName = 'Auction Owner';
  static String clientId = 'm-guest';
  static String authToken = '';
  static String userId = '';
  static String userMobile = '';
  static String userRole = ''; // 'ADMIN' or 'PLAYER'

  static bool get isLoggedIn => authToken.isNotEmpty && userId.isNotEmpty && userRole.isNotEmpty;
  static bool get isAdmin => userRole == 'ADMIN';

  static Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    serverUrl = prefs.getString(_serverUrlKey)?.trim().isNotEmpty == true
        ? prefs.getString(_serverUrlKey)!.trim()
        : defaultServerUrl;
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
  }) async {
    authToken = token;
    userId = id;
    userName = name.trim().isEmpty ? 'Owner' : name.trim();
    userMobile = mobile.trim();
    userRole = role.toUpperCase();
    clientId = id;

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
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_authTokenKey);
    await prefs.remove(_userIdKey);
    await prefs.remove(_userMobileKey);
    await prefs.remove(_userRoleKey);
  }

  static Future<void> saveServerUrl(String url) async {
    final clean = url.trim().replaceAll(RegExp(r'/+$'), '');
    serverUrl = clean.isEmpty ? defaultServerUrl : clean;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_serverUrlKey, serverUrl);
  }

  static Future<void> saveUserName(String name) async {
    final clean = name.trim();
    userName = clean.isEmpty ? 'Auction Owner' : clean;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_userNameKey, userName);
  }
}
