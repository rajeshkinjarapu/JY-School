import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'api_service.dart';

class FeaturePlacement {
  final String placement; // DASHBOARD, BOTTOM_NAV, MORE, HIDDEN
  final int order;

  const FeaturePlacement({
    required this.placement,
    required this.order,
  });
}

class AppPermissionsService {
  AppPermissionsService._();
  static final AppPermissionsService instance = AppPermissionsService._();

  final ValueNotifier<int> version = ValueNotifier<int>(0);
  Map<String, bool> _features = {};
  Map<String, FeaturePlacement> _layout = {};
  bool _loaded = false;
  String _lastSig = '';
  Timer? _syncTimer;

  bool get isLoaded => _loaded;

  void startAutoSync() {
    if (_syncTimer != null) return;
    _syncTimer = Timer.periodic(const Duration(seconds: 15), (_) {
      refresh();
    });
  }

  void stopAutoSync() {
    _syncTimer?.cancel();
    _syncTimer = null;
  }

  Future<void> refresh() async {
    try {
      final res = await ApiService.get('/api/app-permissions/my');
      if (res is Map) {
        final sig = jsonEncode({'f': res['features'], 'l': res['layout']});
        if (res['features'] is Map) {
          final raw = res['features'] as Map;
          final next = <String, bool>{};
          raw.forEach((k, v) {
            next[k.toString()] = v == true;
          });
          _features = next;
        }
        if (res['layout'] is Map) {
          final rawLayout = res['layout'] as Map;
          final nextLayout = <String, FeaturePlacement>{};
          rawLayout.forEach((k, v) {
            if (v is Map) {
              final pl = (v['placement'] ?? 'MORE').toString().toUpperCase();
              final ord = int.tryParse((v['order'] ?? 999).toString()) ?? 999;
              nextLayout[k.toString()] = FeaturePlacement(placement: pl, order: ord);
            }
          });
          _layout = nextLayout;
        }
        _loaded = true;
        if (sig != _lastSig) {
          _lastSig = sig;
          version.value++;
        }
      }
    } catch (_) {
      // Keep existing or default true if offline
    }
  }

  void clear() {
    _features = {};
    _layout = {};
    _loaded = false;
    _lastSig = '';
    version.value++;
  }

  bool isEnabled(String key) {
    if (!_loaded) return true;
    if (_features[key] == false) return false;
    final pl = _layout[key]?.placement;
    if (pl == 'HIDDEN') return false;
    return true;
  }

  String placementOf(String key, {required String fallback}) {
    if (!_loaded) return fallback;
    if (_features[key] == false) return 'HIDDEN';
    return _layout[key]?.placement ?? fallback;
  }

  int orderOf(String key, {int fallback = 999}) {
    if (!_loaded) return fallback;
    return _layout[key]?.order ?? fallback;
  }

  List<String> keysForZone(
    String zone,
    List<String> candidateKeys,
    Map<String, String> defaultZones,
  ) {
    final matched = <String>[];
    for (final key in candidateKeys) {
      final fallback = defaultZones[key] ?? 'MORE';
      if (placementOf(key, fallback: fallback) == zone && isEnabled(key)) {
        matched.add(key);
      }
    }
    matched.sort((a, b) {
      final oa = orderOf(a, fallback: candidateKeys.indexOf(a) + 1);
      final ob = orderOf(b, fallback: candidateKeys.indexOf(b) + 1);
      if (oa != ob) return oa.compareTo(ob);
      return candidateKeys.indexOf(a).compareTo(candidateKeys.indexOf(b));
    });
    return matched;
  }
}
