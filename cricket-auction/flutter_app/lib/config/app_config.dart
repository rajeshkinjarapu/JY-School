import 'package:shared_preferences/shared_preferences.dart';

class AppConfig {
  static const String defaultServerUrl = 'http://66.116.252.191:20100';
  static const String _serverUrlKey = 'ca_server_url';
  static const String _userNameKey = 'ca_user_name';
  static const String _clientIdKey = 'ca_client_id';

  static String serverUrl = defaultServerUrl;
  static String userName = 'Auction Owner';
  static String clientId = 'm-guest';

  static Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    serverUrl = prefs.getString(_serverUrlKey)?.trim().isNotEmpty == true
        ? prefs.getString(_serverUrlKey)!.trim()
        : defaultServerUrl;
    userName = prefs.getString(_userNameKey)?.trim().isNotEmpty == true
        ? prefs.getString(_userNameKey)!.trim()
        : 'Auction Owner';

    final savedId = prefs.getString(_clientIdKey);
    if (savedId != null && savedId.isNotEmpty) {
      clientId = savedId;
    } else {
      clientId = 'm-${DateTime.now().millisecondsSinceEpoch}';
      await prefs.setString(_clientIdKey, clientId);
    }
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
