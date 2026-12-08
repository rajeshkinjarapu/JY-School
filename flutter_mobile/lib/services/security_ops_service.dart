import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// ============================================================================
/// Security Operations local store (offline-first).
/// ----------------------------------------------------------------------------
/// Persists the Security Officer app's field data (visitor check-ins, incident
/// reports, emergency/SOS log and the active gate selection) locally using
/// [SharedPreferences]. This keeps the app fully usable with little or no
/// network connectivity — a core principle from `Security_Officer_App_Plan.md`
/// (§4.6 Offline & Field Reliability, §13 Offline-first).
///
/// Data is namespaced under `security_*` keys so it never collides with the
/// other app flavours sharing the same store.
/// ============================================================================

/// A single visitor check-in / check-out record.
class VisitorEntry {
  VisitorEntry({
    required this.id,
    required this.name,
    required this.phone,
    required this.purpose,
    required this.host,
    required this.gate,
    this.photoPath,
    required this.checkedInAt,
    this.checkedOutAt,
  });

  final String id;
  final String name;
  final String phone;
  final String purpose;
  final String host;
  final String gate;
  final String? photoPath;
  final DateTime checkedInAt;
  DateTime? checkedOutAt;

  bool get isInside => checkedOutAt == null;

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'phone': phone,
        'purpose': purpose,
        'host': host,
        'gate': gate,
        'photoPath': photoPath,
        'checkedInAt': checkedInAt.toIso8601String(),
        'checkedOutAt': checkedOutAt?.toIso8601String(),
      };

  factory VisitorEntry.fromJson(Map<String, dynamic> j) => VisitorEntry(
        id: (j['id'] ?? '') as String,
        name: (j['name'] ?? '') as String,
        phone: (j['phone'] ?? '') as String,
        purpose: (j['purpose'] ?? '') as String,
        host: (j['host'] ?? '') as String,
        gate: (j['gate'] ?? '') as String,
        photoPath: j['photoPath'] as String?,
        checkedInAt:
            DateTime.tryParse((j['checkedInAt'] ?? '') as String) ?? DateTime.now(),
        checkedOutAt: j['checkedOutAt'] == null
            ? null
            : DateTime.tryParse(j['checkedOutAt'] as String),
      );
}

/// Severity levels for an incident report.
enum IncidentSeverity { low, medium, high }

extension IncidentSeverityX on IncidentSeverity {
  String get label => switch (this) {
        IncidentSeverity.low => 'Low',
        IncidentSeverity.medium => 'Medium',
        IncidentSeverity.high => 'High',
      };

  static IncidentSeverity fromName(String? name) => switch (name) {
        'high' => IncidentSeverity.high,
        'medium' => IncidentSeverity.medium,
        _ => IncidentSeverity.low,
      };
}

/// A field incident / event report raised by the officer.
class IncidentEntry {
  IncidentEntry({
    required this.id,
    required this.title,
    required this.category,
    required this.severity,
    required this.description,
    required this.location,
    this.photoPath,
    required this.createdAt,
  });

  final String id;
  final String title;
  final String category;
  final IncidentSeverity severity;
  final String description;
  final String location;
  final String? photoPath;
  final DateTime createdAt;

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'category': category,
        'severity': severity.name,
        'description': description,
        'location': location,
        'photoPath': photoPath,
        'createdAt': createdAt.toIso8601String(),
      };

  factory IncidentEntry.fromJson(Map<String, dynamic> j) => IncidentEntry(
        id: (j['id'] ?? '') as String,
        title: (j['title'] ?? '') as String,
        category: (j['category'] ?? 'General') as String,
        severity: IncidentSeverityX.fromName(j['severity'] as String?),
        description: (j['description'] ?? '') as String,
        location: (j['location'] ?? '') as String,
        photoPath: j['photoPath'] as String?,
        createdAt:
            DateTime.tryParse((j['createdAt'] ?? '') as String) ?? DateTime.now(),
      );
}

/// An SOS / panic event raised from the officer's device.
class SosEvent {
  SosEvent({required this.id, required this.gate, required this.createdAt});

  final String id;
  final String gate;
  final DateTime createdAt;

  Map<String, dynamic> toJson() => {
        'id': id,
        'gate': gate,
        'createdAt': createdAt.toIso8601String(),
      };

  factory SosEvent.fromJson(Map<String, dynamic> j) => SosEvent(
        id: (j['id'] ?? '') as String,
        gate: (j['gate'] ?? '') as String,
        createdAt:
            DateTime.tryParse((j['createdAt'] ?? '') as String) ?? DateTime.now(),
      );
}

/// Watch-list / block-list entry (visible to the officer for gate checks).
class WatchlistEntry {
  WatchlistEntry({
    required this.id,
    required this.name,
    required this.level,
    required this.reason,
    required this.addedAt,
  });

  final String id;
  final String name;

  /// Either `watch` (monitor) or `block` (deny entry).
  final String level;
  final String reason;
  final DateTime addedAt;

  bool get isBlocked => level == 'block';

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'level': level,
        'reason': reason,
        'addedAt': addedAt.toIso8601String(),
      };

  factory WatchlistEntry.fromJson(Map<String, dynamic> j) => WatchlistEntry(
        id: (j['id'] ?? '') as String,
        name: (j['name'] ?? '') as String,
        level: (j['level'] ?? 'watch') as String,
        reason: (j['reason'] ?? '') as String,
        addedAt:
            DateTime.tryParse((j['addedAt'] ?? '') as String) ?? DateTime.now(),
      );
}

/// A broadcast message pushed by the admin (emergency inbox).
class BroadcastMessage {
  BroadcastMessage({
    required this.id,
    required this.title,
    required this.body,
    required this.priority,
    required this.createdAt,
    this.read = false,
  });

  final String id;
  final String title;
  final String body;

  /// One of `info`, `warning` or `critical`.
  final String priority;
  final DateTime createdAt;
  bool read;

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'body': body,
        'priority': priority,
        'createdAt': createdAt.toIso8601String(),
        'read': read,
      };

  factory BroadcastMessage.fromJson(Map<String, dynamic> j) => BroadcastMessage(
        id: (j['id'] ?? '') as String,
        title: (j['title'] ?? '') as String,
        body: (j['body'] ?? '') as String,
        priority: (j['priority'] ?? 'info') as String,
        createdAt:
            DateTime.tryParse((j['createdAt'] ?? '') as String) ?? DateTime.now(),
        read: (j['read'] ?? false) as bool,
      );
}

/// A locally queued gate action waiting to sync to the backend.
class QueuedAction {
  QueuedAction({
    required this.id,
    required this.label,
    required this.type,
    required this.createdAt,
    this.synced = false,
  });

  final String id;
  final String label;

  /// e.g. `SCAN_IN`, `SCAN_OUT`, `VISITOR`, `INCIDENT`.
  final String type;
  final DateTime createdAt;
  bool synced;

  Map<String, dynamic> toJson() => {
        'id': id,
        'label': label,
        'type': type,
        'createdAt': createdAt.toIso8601String(),
        'synced': synced,
      };

  factory QueuedAction.fromJson(Map<String, dynamic> j) => QueuedAction(
        id: (j['id'] ?? '') as String,
        label: (j['label'] ?? '') as String,
        type: (j['type'] ?? '') as String,
        createdAt:
            DateTime.tryParse((j['createdAt'] ?? '') as String) ?? DateTime.now(),
        synced: (j['synced'] ?? false) as bool,
      );
}

/// A completed shift record (roster history).
class ShiftRecord {
  ShiftRecord({
    required this.id,
    required this.officer,
    required this.gate,
    required this.shiftLabel,
    required this.startAt,
    required this.endAt,
    this.note = '',
  });

  final String id;
  final String officer;
  final String gate;
  final String shiftLabel;
  final DateTime startAt;
  final DateTime endAt;
  final String note;

  Map<String, dynamic> toJson() => {
        'id': id,
        'officer': officer,
        'gate': gate,
        'shiftLabel': shiftLabel,
        'startAt': startAt.toIso8601String(),
        'endAt': endAt.toIso8601String(),
        'note': note,
      };

  factory ShiftRecord.fromJson(Map<String, dynamic> j) => ShiftRecord(
        id: (j['id'] ?? '') as String,
        officer: (j['officer'] ?? '') as String,
        gate: (j['gate'] ?? '') as String,
        shiftLabel: (j['shiftLabel'] ?? '') as String,
        startAt:
            DateTime.tryParse((j['startAt'] ?? '') as String) ?? DateTime.now(),
        endAt: DateTime.tryParse((j['endAt'] ?? '') as String) ?? DateTime.now(),
        note: (j['note'] ?? '') as String,
      );
}

/// A single handover checklist task.
class HandoverTask {
  HandoverTask({required this.id, required this.label, this.done = false});

  final String id;
  final String label;
  bool done;

  Map<String, dynamic> toJson() =>
      {'id': id, 'label': label, 'done': done};

  factory HandoverTask.fromJson(Map<String, dynamic> j) => HandoverTask(
        id: (j['id'] ?? '') as String,
        label: (j['label'] ?? '') as String,
        done: (j['done'] ?? false) as bool,
      );
}

/// Static, offline-first store for Security field data.
class SecurityOpsService {
  SecurityOpsService._();

  static const String _kVisitors = 'security_visitors';
  static const String _kIncidents = 'security_incidents';
  static const String _kSos = 'security_sos_log';
  static const String _kActiveGate = 'security_active_gate';
  static const String _kWatchlist = 'security_watchlist';
  static const String _kBroadcasts = 'security_broadcasts';
  static const String _kQueue = 'security_offline_queue';
  static const String _kShifts = 'security_shifts';
  static const String _kHandover = 'security_handover';
  static const String _kBesafe = 'security_besafe';
  static const String _kCctv = 'security_cctv_status';

  /// Gates available for the multi-gate selector.
  static const List<String> gates = <String>[
    'Main Gate',
    'Back Gate',
    'Parking Gate',
  ];

  // ------------------------------------------------------------- helpers ----
  static Future<List<Map<String, dynamic>>> _readList(String key) async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(key);
    if (raw == null || raw.isEmpty) return <Map<String, dynamic>>[];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is List) {
        return decoded
            .whereType<Map>()
            .map((e) => e.cast<String, dynamic>())
            .toList();
      }
    } catch (_) {
      // Corrupt payload — start clean rather than crash the field device.
    }
    return <Map<String, dynamic>>[];
  }

  static Future<void> _writeList(
    String key,
    List<Map<String, dynamic>> value,
  ) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(key, jsonEncode(value));
  }

  // ------------------------------------------------------------ visitors ----
  static Future<List<VisitorEntry>> loadVisitors() async {
    final list = await _readList(_kVisitors);
    final entries = list.map(VisitorEntry.fromJson).toList();
    entries.sort((a, b) => b.checkedInAt.compareTo(a.checkedInAt));
    return entries;
  }

  static Future<void> addVisitor(VisitorEntry entry) async {
    final list = await _readList(_kVisitors);
    list.insert(0, entry.toJson());
    await _writeList(_kVisitors, list);
  }

  /// Marks the visitor as checked out at [time] (defaults to now).
  static Future<void> checkOutVisitor(String id, {DateTime? time}) async {
    final list = await _readList(_kVisitors);
    for (final e in list) {
      if (e['id'] == id) {
        e['checkedOutAt'] = (time ?? DateTime.now()).toIso8601String();
        break;
      }
    }
    await _writeList(_kVisitors, list);
  }

  // ----------------------------------------------------------- incidents ----
  static Future<List<IncidentEntry>> loadIncidents() async {
    final list = await _readList(_kIncidents);
    final entries = list.map(IncidentEntry.fromJson).toList();
    entries.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return entries;
  }

  static Future<void> addIncident(IncidentEntry entry) async {
    final list = await _readList(_kIncidents);
    list.insert(0, entry.toJson());
    await _writeList(_kIncidents, list);
  }

  // ----------------------------------------------------------------- SOS ----
  static Future<List<SosEvent>> loadSosEvents() async {
    final list = await _readList(_kSos);
    final entries = list.map(SosEvent.fromJson).toList();
    entries.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return entries;
  }

  static Future<void> addSosEvent(SosEvent event) async {
    final list = await _readList(_kSos);
    // Keep the log bounded — the field device only needs recent history.
    list.insert(0, event.toJson());
    if (list.length > 50) list.removeRange(50, list.length);
    await _writeList(_kSos, list);
  }

  // ---------------------------------------------------------- active gate ---
  static Future<String> loadActiveGate() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_kActiveGate) ?? gates.first;
  }

  static Future<void> saveActiveGate(String gate) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kActiveGate, gate);
  }

  // ----------------------------------------------------------- watchlist ----
  static Future<List<WatchlistEntry>> loadWatchlist() async {
    final list = await _readList(_kWatchlist);
    final entries = list.map(WatchlistEntry.fromJson).toList();
    entries.sort((a, b) => b.addedAt.compareTo(a.addedAt));
    return entries;
  }

  static Future<void> addWatchlist(WatchlistEntry entry) async {
    final list = await _readList(_kWatchlist);
    list.insert(0, entry.toJson());
    await _writeList(_kWatchlist, list);
  }

  static Future<void> removeWatchlist(String id) async {
    final list = await _readList(_kWatchlist);
    list.removeWhere((e) => e['id'] == id);
    await _writeList(_kWatchlist, list);
  }

  // ---------------------------------------------------------- broadcasts ----
  static Future<List<BroadcastMessage>> loadBroadcasts() async {
    final list = await _readList(_kBroadcasts);
    final entries = list.map(BroadcastMessage.fromJson).toList();
    entries.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return entries;
  }

  static Future<void> addBroadcast(BroadcastMessage msg) async {
    final list = await _readList(_kBroadcasts);
    list.insert(0, msg.toJson());
    await _writeList(_kBroadcasts, list);
  }

  static Future<void> markBroadcastRead(String id) async {
    final list = await _readList(_kBroadcasts);
    for (final e in list) {
      if (e['id'] == id) {
        e['read'] = true;
        break;
      }
    }
    await _writeList(_kBroadcasts, list);
  }

  static Future<int> unreadBroadcastCount() async {
    final list = await loadBroadcasts();
    return list.where((b) => !b.read).length;
  }

  // -------------------------------------------------------- offline queue ---
  static Future<List<QueuedAction>> loadQueue() async {
    final list = await _readList(_kQueue);
    final entries = list.map(QueuedAction.fromJson).toList();
    entries.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return entries;
  }

  static Future<void> enqueue(QueuedAction action) async {
    final list = await _readList(_kQueue);
    list.insert(0, action.toJson());
    await _writeList(_kQueue, list);
  }

  static Future<void> markAllSynced() async {
    final list = await _readList(_kQueue);
    for (final e in list) {
      e['synced'] = true;
    }
    await _writeList(_kQueue, list);
  }

  static Future<void> clearSynced() async {
    final list = await _readList(_kQueue);
    list.removeWhere((e) => e['synced'] == true);
    await _writeList(_kQueue, list);
  }

  // --------------------------------------------------------------- shifts ---
  static Future<List<ShiftRecord>> loadShifts() async {
    final list = await _readList(_kShifts);
    final entries = list.map(ShiftRecord.fromJson).toList();
    entries.sort((a, b) => b.startAt.compareTo(a.startAt));
    return entries;
  }

  static Future<void> addShift(ShiftRecord record) async {
    final list = await _readList(_kShifts);
    list.insert(0, record.toJson());
    await _writeList(_kShifts, list);
  }

  // ------------------------------------------------------------- handover ---
  static const List<String> defaultHandoverTasks = <String>[
    'Gate keys & access card handed over',
    'Visitor log reconciled',
    'CCTV monitors checked',
    'Pending incidents briefed',
    'First-aid kit & torch verified',
  ];

  static Future<List<HandoverTask>> loadHandover() async {
    final list = await _readList(_kHandover);
    if (list.isEmpty) {
      return defaultHandoverTasks
          .map((label) => HandoverTask(id: label, label: label))
          .toList();
    }
    return list.map(HandoverTask.fromJson).toList();
  }

  static Future<void> saveHandover(List<HandoverTask> tasks) async {
    await _writeList(_kHandover, tasks.map((t) => t.toJson()).toList());
  }

  // ------------------------------------------------------ lockdown state ----
  static Future<bool> loadLockdown() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_kBesafe) ?? false;
  }

  static Future<void> saveLockdown(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kBesafe, value);
  }

  // ----------------------------------------------------- CCTV gate status ---
  static Future<Map<String, bool>> loadCctvStatus() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_kCctv);
    if (raw == null || raw.isEmpty) return <String, bool>{};
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map) {
        return decoded.map(
          (k, v) => MapEntry(k.toString(), v == true),
        );
      }
    } catch (_) {
      // ignore — fall back to defaults
    }
    return <String, bool>{};
  }

  static Future<void> saveCctvStatus(Map<String, bool> status) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kCctv, jsonEncode(status));
  }
}
