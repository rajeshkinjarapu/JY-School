import 'api_service.dart';

class AppPermissionsService {
  AppPermissionsService._();
  static final AppPermissionsService instance = AppPermissionsService._();

  Map<String, bool> _features = {};
  bool _loaded = false;

  bool get isLoaded => _loaded;

  Future<void> refresh() async {
    try {
      final res = await ApiService.get('/api/app-permissions/my');
      if (res is Map && res['features'] is Map) {
        final raw = res['features'] as Map;
        final next = <String, bool>{};
        raw.forEach((k, v) {
          next[k.toString()] = v == true;
        });
        _features = next;
        _loaded = true;
      }
    } catch (_) {
      // Keep existing or default true if offline
    }
  }

  void clear() {
    _features = {};
    _loaded = false;
  }

  bool isEnabled(String key) {
    if (!_loaded) return true;
    return _features[key] ?? true;
  }
}
