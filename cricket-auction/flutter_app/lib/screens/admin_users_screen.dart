import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import '../config/app_config.dart';
import '../data/ipl_preset.dart';
import '../models/auction_models.dart';
import '../services/socket_service.dart';

class AdminUsersScreen extends StatefulWidget {
  const AdminUsersScreen({super.key});

  @override
  State<AdminUsersScreen> createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends State<AdminUsersScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  final SocketService _socket = SocketService();
  final TextEditingController _searchCtrl = TextEditingController();
  final TextEditingController _upiCtrl = TextEditingController();
  final TextEditingController _payeeCtrl = TextEditingController();
  final TextEditingController _feeCtrl = TextEditingController(text: '10');
  final TextEditingController _commCtrl = TextEditingController(text: '0');
  final TextEditingController _transferFeeCtrl = TextEditingController(text: '0');

  int _tabIndex = 0; // 0 = Users & Coins, 1 = Top-Up Requests, 2 = Fund & Setup, 3 = Players (200)
  final TextEditingController _playerSearchCtrl = TextEditingController();
  final ImagePicker _imagePicker = ImagePicker();
  late final List<AuctionPlayer> _builtInPlayers = IplPreset.buildPlayers();
  List<AuctionPlayer> get _allPlayers => [..._builtInPlayers, ...AppConfig.customPlayers];
  String _playerFilter = 'ALL'; // ALL, ADDED, CUSTOM, AUTO
  String? _uploadingPlayerName;
  List<Map<String, dynamic>> _users = [];
  List<Map<String, dynamic>> _requests = [];
  int _pendingRequests = 0;
  int _adminCommissionTotal = 0;
  int _fundBalance = 0;
  int _fundAdded = 0;
  int _fundWithdrawn = 0;
  List<Map<String, dynamic>> _fundTxs = [];
  int _total = 0;
  int _admins = 0;
  int _players = 0;
  bool _loading = true;
  bool _savingSettings = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadAll();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _playerSearchCtrl.dispose();
    _upiCtrl.dispose();
    _payeeCtrl.dispose();
    _feeCtrl.dispose();
    _commCtrl.dispose();
    _transferFeeCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadAll() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final usersRes = await _socket.fetchAdminUsers();
      final reqRes = await _socket.fetchAdminCoinRequests();
      final settingsBody = await _socket.fetchAdminCoinSettings();
      await _socket.fetchPlayerPhotoManifest();
      await _socket.fetchCustomPlayers();
      final settings = Map<String, dynamic>.from((settingsBody['settings'] as Map?) ?? {});
      final fund = Map<String, dynamic>.from((settingsBody['adminFund'] as Map?) ?? {});
      final counts = Map<String, dynamic>.from((usersRes['counts'] as Map?) ?? {});
      if (!mounted) return;
      setState(() {
        _users = ((usersRes['users'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)).toList();
        _total = (counts['total'] as num?)?.toInt() ?? _users.length;
        _admins = (counts['admins'] as num?)?.toInt() ?? 0;
        _players = (counts['players'] as num?)?.toInt() ?? 0;
        _requests = ((reqRes['requests'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)).toList();
        _pendingRequests = (reqRes['pendingCount'] as num?)?.toInt() ?? 0;
        _adminCommissionTotal = (settingsBody['adminCommissionTotal'] as num?)?.toInt() ?? 0;
        _fundBalance = (fund['balance'] as num?)?.toInt() ?? _adminCommissionTotal;
        _fundAdded = (fund['added'] as num?)?.toInt() ?? 0;
        _fundWithdrawn = (fund['withdrawn'] as num?)?.toInt() ?? 0;
        _fundTxs = ((fund['transactions'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)).toList();
        _upiCtrl.text = (settings['upiId'] ?? '').toString();
        _payeeCtrl.text = (settings['payeeName'] ?? 'Cricket Auction Live').toString();
        _feeCtrl.text = '${(settings['entryFee'] as num?)?.toInt() ?? 10}';
        _commCtrl.text = '${(settings['adminCommissionPct'] as num?)?.toInt() ?? 5}';
        _transferFeeCtrl.text = '${(settings['transferFeePct'] as num?)?.toInt() ?? 0}';
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString().replaceFirst('Exception: ', '');
        _loading = false;
      });
    }
  }

  Future<void> _openAdjustCoinsDialog(Map<String, dynamic> user) async {
    final name = (user['name'] ?? 'User').toString();
    final curCoins = (user['coins'] as num?)?.toInt() ?? 0;
    final amtCtrl = TextEditingController(text: '50');
    final noteCtrl = TextEditingController();
    bool isAdd = true;

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setDlg) => AlertDialog(
            backgroundColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
            title: Text('Manage Coins — $name', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink)),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Current Balance: $curCoins coins', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: _muted)),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: ChoiceChip(
                        label: const Text('+ Add Coins', style: TextStyle(fontWeight: FontWeight.w800)),
                        selected: isAdd,
                        selectedColor: const Color(0xFFDCFCE7),
                        onSelected: (_) => setDlg(() => isAdd = true),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ChoiceChip(
                        label: const Text('- Deduct', style: TextStyle(fontWeight: FontWeight.w800)),
                        selected: !isAdd,
                        selectedColor: const Color(0xFFFEE2E2),
                        onSelected: (_) => setDlg(() => isAdd = false),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  children: ['10', '50', '100', '200'].map((v) => ActionChip(
                    label: Text(v, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800)),
                    onPressed: () => setDlg(() => amtCtrl.text = v),
                  )).toList(),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: amtCtrl,
                  keyboardType: TextInputType.number,
                  decoration: InputDecoration(
                    labelText: 'Coins Amount',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: noteCtrl,
                  decoration: InputDecoration(
                    labelText: 'Note (Optional)',
                    hintText: 'e.g. Cash received',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ],
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: isAdd ? _emerald : const Color(0xFFDC2626), foregroundColor: Colors.white),
                onPressed: () => Navigator.pop(ctx, true),
                child: Text(isAdd ? 'Add Coins' : 'Deduct', style: const TextStyle(fontWeight: FontWeight.w900)),
              ),
            ],
          ),
        ),
      ),
    );
    if (saved != true) return;
    final raw = int.tryParse(amtCtrl.text.trim()) ?? 0;
    if (raw <= 0) return;
    final delta = isAdd ? raw : -raw;
    try {
      await _socket.adminAdjustUserCoins(user['id'].toString(), delta, note: noteCtrl.text.trim());
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$name: ${delta > 0 ? '+' : ''}$delta coins updated!'), backgroundColor: _emerald),
      );
      _loadAll();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  Future<void> _approveRequest(Map<String, dynamic> req) async {
    try {
      await _socket.approveCoinRequest(req['id'].toString());
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Approved +${req['coins']} coins for ${req['userName']}!'), backgroundColor: _emerald),
      );
      _loadAll();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  Future<void> _rejectRequest(Map<String, dynamic> req) async {
    try {
      await _socket.rejectCoinRequest(req['id'].toString());
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Request rejected')));
      _loadAll();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  Future<void> _openAdjustFundDialog({bool initialAdd = true}) async {
    final amtCtrl = TextEditingController(text: '500');
    final noteCtrl = TextEditingController();
    bool isAdd = initialAdd;

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setDlg) => AlertDialog(
            backgroundColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
            title: Text(
              isAdd ? 'Add Admin Fund' : 'Withdraw Admin Fund',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Current Treasury: $_fundBalance coins', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: _muted)),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: ChoiceChip(
                        label: const Text('+ Add Fund', style: TextStyle(fontWeight: FontWeight.w800)),
                        selected: isAdd,
                        selectedColor: const Color(0xFFDCFCE7),
                        onSelected: (_) => setDlg(() => isAdd = true),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ChoiceChip(
                        label: const Text('- Withdraw', style: TextStyle(fontWeight: FontWeight.w800)),
                        selected: !isAdd,
                        selectedColor: const Color(0xFFFEE2E2),
                        onSelected: (_) => setDlg(() => isAdd = false),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  children: ['100', '500', '1000', '5000'].map((v) => ActionChip(
                    label: Text(v, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800)),
                    onPressed: () => setDlg(() => amtCtrl.text = v),
                  )).toList(),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: amtCtrl,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  decoration: InputDecoration(
                    labelText: 'Fund Coins',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: noteCtrl,
                  decoration: InputDecoration(
                    labelText: 'Note (Optional)',
                    hintText: isAdd ? 'e.g. Initial treasury fund' : 'e.g. Settlement payout',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ],
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: isAdd ? _emerald : const Color(0xFFDC2626), foregroundColor: Colors.white),
                onPressed: () => Navigator.pop(ctx, true),
                child: Text(isAdd ? 'Add Fund' : 'Withdraw', style: const TextStyle(fontWeight: FontWeight.w900)),
              ),
            ],
          ),
        ),
      ),
    );
    if (saved != true) return;
    final raw = int.tryParse(amtCtrl.text.trim()) ?? 0;
    if (raw <= 0) return;
    final delta = isAdd ? raw : -raw;
    try {
      await _socket.adjustAdminFund(delta, note: noteCtrl.text.trim());
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Admin Fund updated: ${delta > 0 ? '+' : ''}$delta coins!'), backgroundColor: _emerald),
      );
      _loadAll();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  Future<void> _openQuickCoinsByMobileDialog() async {
    final mobileCtrl = TextEditingController();
    final amtCtrl = TextEditingController(text: '50');
    final noteCtrl = TextEditingController();
    bool isAdd = true;

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setDlg) => AlertDialog(
            backgroundColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
            title: const Text('Quick Coins by Mobile', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink)),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: mobileCtrl,
                  keyboardType: TextInputType.phone,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(10)],
                  decoration: InputDecoration(
                    labelText: 'Player Mobile Number',
                    hintText: '10-digit mobile',
                    prefixIcon: const Icon(Icons.phone_android_rounded, size: 19),
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: ChoiceChip(
                        label: const Text('+ Add', style: TextStyle(fontWeight: FontWeight.w800)),
                        selected: isAdd,
                        selectedColor: const Color(0xFFDCFCE7),
                        onSelected: (_) => setDlg(() => isAdd = true),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ChoiceChip(
                        label: const Text('- Deduct', style: TextStyle(fontWeight: FontWeight.w800)),
                        selected: !isAdd,
                        selectedColor: const Color(0xFFFEE2E2),
                        onSelected: (_) => setDlg(() => isAdd = false),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: amtCtrl,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  decoration: InputDecoration(
                    labelText: 'Coins Amount',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: noteCtrl,
                  decoration: InputDecoration(
                    labelText: 'Note (Optional)',
                    hintText: 'e.g. Direct deposit',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ],
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: isAdd ? _emerald : const Color(0xFFDC2626), foregroundColor: Colors.white),
                onPressed: () => Navigator.pop(ctx, true),
                child: Text(isAdd ? 'Add Coins' : 'Deduct', style: const TextStyle(fontWeight: FontWeight.w900)),
              ),
            ],
          ),
        ),
      ),
    );
    if (saved != true) return;
    final mobile = mobileCtrl.text.trim();
    final raw = int.tryParse(amtCtrl.text.trim()) ?? 0;
    if (mobile.length != 10 || raw <= 0) return;
    final delta = isAdd ? raw : -raw;
    try {
      final res = await _socket.adminAdjustUserCoinsByMobile(mobile: mobile, delta: delta, note: noteCtrl.text.trim());
      if (!mounted) return;
      final userObj = Map<String, dynamic>.from((res['user'] as Map?) ?? {});
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${userObj['name'] ?? mobile}: ${delta > 0 ? '+' : ''}$delta coins updated!'), backgroundColor: _emerald),
      );
      _loadAll();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  Future<void> _saveSettings() async {
    setState(() => _savingSettings = true);
    try {
      await _socket.updateAdminCoinSettings(
        upiId: _upiCtrl.text.trim(),
        payeeName: _payeeCtrl.text.trim().isEmpty ? 'Cricket Auction Live' : _payeeCtrl.text.trim(),
        entryFee: int.tryParse(_feeCtrl.text.trim()) ?? 10,
        adminCommissionPct: int.tryParse(_commCtrl.text.trim()) ?? 5,
        transferFeePct: int.tryParse(_transferFeeCtrl.text.trim()) ?? 0,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Coin & Transfer Settings saved!'), backgroundColor: _emerald),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    } finally {
      if (mounted) setState(() => _savingSettings = false);
    }
  }

  Future<void> _openEditUserDialog(Map<String, dynamic> user) async {
    final userId = user['id'].toString();
    final isDefault = user['isDefaultAdmin'] == true;
    final isMe = userId == AppConfig.userId;
    final protectedAcc = isDefault || isMe;
    final nameCtrl = TextEditingController(text: (user['name'] ?? '').toString());
    final mobileCtrl = TextEditingController(text: (user['mobile'] ?? '').toString());
    final pinCtrl = TextEditingController();
    String selectedRole = (user['role'] ?? 'PLAYER').toString().toUpperCase();
    bool obscurePin = true;
    String? inlineErr;

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setDlg) => AlertDialog(
            backgroundColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
            title: const Row(
              children: [
                Icon(Icons.edit_note_rounded, color: _navy, size: 24),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Edit Player Account',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink),
                  ),
                ),
              ],
            ),
            content: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    controller: nameCtrl,
                    textCapitalization: TextCapitalization.words,
                    style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w700),
                    decoration: InputDecoration(
                      labelText: 'Full Name',
                      prefixIcon: const Icon(Icons.person_rounded, size: 19, color: _navy),
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: mobileCtrl,
                    keyboardType: TextInputType.phone,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(10),
                    ],
                    style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w700, letterSpacing: 0.6),
                    decoration: InputDecoration(
                      labelText: '10-Digit Mobile Number',
                      prefixIcon: const Icon(Icons.phone_android_rounded, size: 19, color: _navy),
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                  const SizedBox(height: 10),
                  const Text('Role', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _muted)),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Expanded(
                        child: ChoiceChip(
                          label: const Text('PLAYER', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900)),
                          selected: selectedRole == 'PLAYER',
                          selectedColor: const Color(0xFFDCFCE7),
                          onSelected: protectedAcc ? null : (_) => setDlg(() => selectedRole = 'PLAYER'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: ChoiceChip(
                          label: const Text('ADMIN', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900)),
                          selected: selectedRole == 'ADMIN',
                          selectedColor: const Color(0xFFFEF3C7),
                          onSelected: protectedAcc ? null : (_) => setDlg(() => selectedRole = 'ADMIN'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: pinCtrl,
                    obscureText: obscurePin,
                    keyboardType: TextInputType.number,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(6),
                    ],
                    style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w700, letterSpacing: 1.8),
                    decoration: InputDecoration(
                      labelText: 'Reset PIN (Optional)',
                      hintText: 'Leave blank to keep old PIN',
                      prefixIcon: const Icon(Icons.lock_reset_rounded, size: 19, color: _navy),
                      suffixIcon: IconButton(
                        onPressed: () => setDlg(() => obscurePin = !obscurePin),
                        icon: Icon(
                          obscurePin ? Icons.visibility_rounded : Icons.visibility_off_rounded,
                          size: 18,
                          color: _muted,
                        ),
                      ),
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                  if (inlineErr != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      inlineErr!,
                      style: const TextStyle(fontSize: 11.5, color: Color(0xFFDC2626), fontWeight: FontWeight.w700),
                    ),
                  ],
                ],
              ),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
              FilledButton.icon(
                style: FilledButton.styleFrom(backgroundColor: _navy, foregroundColor: _gold),
                onPressed: () {
                  final n = nameCtrl.text.trim();
                  final m = mobileCtrl.text.trim();
                  final p = pinCtrl.text.trim();
                  if (n.length < 2) {
                    setDlg(() => inlineErr = 'Name must be at least 2 characters.');
                    return;
                  }
                  if (m.length != 10) {
                    setDlg(() => inlineErr = 'Enter a valid 10-digit mobile number.');
                    return;
                  }
                  if (p.isNotEmpty && !RegExp(r'^\d{4,6}$').hasMatch(p)) {
                    setDlg(() => inlineErr = 'PIN must be 4 to 6 numeric digits.');
                    return;
                  }
                  Navigator.pop(ctx, true);
                },
                icon: const Icon(Icons.save_rounded, size: 17),
                label: const Text('Save Changes', style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ],
          ),
        ),
      ),
    );

    if (saved != true) return;
    final cleanName = nameCtrl.text.trim();
    final cleanMobile = mobileCtrl.text.trim();
    final cleanPin = pinCtrl.text.trim();
    try {
      final res = await _socket.updateAdminUser(
        userId: userId,
        name: cleanName,
        mobile: cleanMobile,
        role: protectedAcc ? null : selectedRole,
        newPin: cleanPin.isNotEmpty ? cleanPin : null,
      );
      if (isMe && res['user'] is Map) {
        final u = Map<String, dynamic>.from(res['user'] as Map);
        await AppConfig.saveSession(
          token: AppConfig.authToken,
          id: u['id'].toString(),
          name: u['name'].toString(),
          mobile: (u['mobile'] ?? '').toString(),
          role: u['role'].toString(),
          userCoins: (u['coins'] as num?)?.toInt() ?? AppConfig.coins,
        );
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Updated $cleanName successfully!'), backgroundColor: _emerald),
      );
      _loadAll();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  Future<void> _toggleRole(Map<String, dynamic> user) async {
    final currentRole = (user['role'] ?? 'PLAYER').toString().toUpperCase();
    final nextRole = currentRole == 'ADMIN' ? 'PLAYER' : 'ADMIN';
    final name = (user['name'] ?? 'User').toString();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          title: const Text('Change Role?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Change "$name" from $currentRole to $nextRole?'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _navy, foregroundColor: Colors.white),
              onPressed: () => Navigator.pop(ctx, true),
              child: Text('Make $nextRole'),
            ),
          ],
        ),
      ),
    );
    if (ok != true) return;
    try {
      await _socket.updateUserRole(user['id'].toString(), nextRole);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$name updated to $nextRole')));
      _loadAll();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  Future<void> _deleteUser(Map<String, dynamic> user) async {
    final name = (user['name'] ?? 'User').toString();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          title: const Text('Delete Account?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Permanently delete "$name"?'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626), foregroundColor: Colors.white),
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Delete'),
            ),
          ],
        ),
      ),
    );
    if (ok != true) return;
    try {
      await _socket.deleteUser(user['id'].toString());
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$name deleted')));
      _loadAll();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = _searchCtrl.text.trim().toLowerCase();
    final filtered = q.isEmpty
        ? _users
        : _users.where((u) {
            final name = (u['name'] ?? '').toString().toLowerCase();
            final mobile = (u['mobile'] ?? '').toString().toLowerCase();
            final username = (u['username'] ?? '').toString().toLowerCase();
            return name.contains(q) || mobile.contains(q) || username.contains(q);
          }).toList();

    return Theme(
      data: Theme.of(context).copyWith(
        brightness: Brightness.light,
        colorScheme: ColorScheme.fromSeed(seedColor: _navy, brightness: Brightness.light, primary: _navy, surface: Colors.white),
      ),
      child: Scaffold(
        backgroundColor: _bgCanvas,
        appBar: PreferredSize(
          preferredSize: const Size.fromHeight(78),
          child: Container(
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [_navyDark, _navy]),
              border: const Border(bottom: BorderSide(color: _gold, width: 3)),
              boxShadow: [BoxShadow(color: _navyDark.withOpacity(0.18), blurRadius: 14, offset: const Offset(0, 4))],
            ),
            child: SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
                child: Row(
                  children: [
                    IconButton(icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 24), onPressed: () => Navigator.pop(context)),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: _gold.withOpacity(0.18),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: _gold.withOpacity(0.7), width: 1.4),
                      ),
                      child: const Icon(Icons.admin_panel_settings_rounded, color: _gold, size: 22),
                    ),
                    const SizedBox(width: 14),
                    const Expanded(
                      child: Text('Users & Coins Admin', style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900)),
                    ),
                    IconButton(icon: const Icon(Icons.refresh_rounded, color: Colors.white, size: 24), onPressed: _loadAll),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: SafeArea(
          bottom: true,
          top: false,
          child: Column(
            children: [
              // 4-Tab Segmented Switcher
              Container(
                margin: const EdgeInsets.fromLTRB(12, 12, 12, 4),
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: _border)),
                child: Row(
                  children: [
                    _AdminTabBtn(label: 'Users ($_total)', active: _tabIndex == 0, onTap: () => setState(() => _tabIndex = 0)),
                    _AdminTabBtn(label: 'Req${_pendingRequests > 0 ? ' ($_pendingRequests)' : ''}', active: _tabIndex == 1, onTap: () => setState(() => _tabIndex = 1)),
                    _AdminTabBtn(label: 'Players', active: _tabIndex == 3, onTap: () => setState(() => _tabIndex = 3)),
                    _AdminTabBtn(label: 'Fund', active: _tabIndex == 2, onTap: () => setState(() => _tabIndex = 2)),
                  ],
                ),
              ),
              Expanded(
                child: _loading
                    ? const Center(child: CircularProgressIndicator())
                    : _error != null
                        ? Center(child: Padding(padding: const EdgeInsets.all(20), child: Text(_error!, style: const TextStyle(color: Color(0xFF991B1B), fontWeight: FontWeight.w700))))
                        : _tabIndex == 0
                            ? _buildUsersTab(filtered)
                            : _tabIndex == 1
                                ? _buildRequestsTab()
                                : _tabIndex == 3
                                    ? _buildPlayersTab()
                                    : _buildSettingsTab(),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _pickAndUploadPhoto(AuctionPlayer p, ImageSource source) async {
    try {
      // On-device auto-compression: even 15-25 MB DSLR photos become ~25-45 KB instantly!
      final XFile? picked = await _imagePicker.pickImage(
        source: source,
        maxWidth: 480,
        maxHeight: 600,
        imageQuality: 78,
      );
      if (picked == null) return;
      if (!mounted) return;
      setState(() => _uploadingPlayerName = p.name);
      final bytes = await picked.readAsBytes();
      final b64 = base64Encode(bytes);
      final res = await _socket.uploadAdminPlayerPhoto(name: p.name, imageBase64: b64);
      final finalBytes = (res['bytes'] as num?)?.toInt() ?? bytes.length;
      final kb = (finalBytes / 1024).toStringAsFixed(0);
      if (!mounted) return;
      setState(() => _uploadingPlayerName = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Updated ${p.name} photo ($kb KB compressed)!'),
          backgroundColor: _emerald,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _uploadingPlayerName = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString().replaceFirst('Exception: ', '')),
          backgroundColor: const Color(0xFFDC2626),
        ),
      );
    }
  }

  Future<void> _resetPlayerPhoto(AuctionPlayer p) async {
    setState(() => _uploadingPlayerName = p.name);
    try {
      await _socket.deleteAdminPlayerPhoto(p.name);
      if (!mounted) return;
      setState(() => _uploadingPlayerName = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Reset ${p.name} to default auto-photo')),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _uploadingPlayerName = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString().replaceFirst('Exception: ', '')),
          backgroundColor: const Color(0xFFDC2626),
        ),
      );
    }
  }

  void _openChangePhotoSheet(AuctionPlayer p) {
    final hasCustom = AppConfig.playerPhotoVersions.containsKey(p.name.toLowerCase());
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: SafeArea(
          bottom: true,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(18, 12, 18, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 42,
                  height: 4,
                  decoration: BoxDecoration(color: _border, borderRadius: BorderRadius.circular(999)),
                ),
                const SizedBox(height: 14),
                Text('Update Photo — ${p.name}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink)),
                const SizedBox(height: 4),
                const Text(
                  'Any file size is automatically resized & compressed to ~25–40 KB.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 11.5, color: _muted, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: SizedBox(
                        height: 50,
                        child: FilledButton.icon(
                          onPressed: () {
                            Navigator.pop(ctx);
                            _pickAndUploadPhoto(p, ImageSource.gallery);
                          },
                          style: FilledButton.styleFrom(
                            backgroundColor: _navy,
                            foregroundColor: _gold,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          icon: const Icon(Icons.photo_library_rounded, size: 19),
                          label: const Text('GALLERY', style: TextStyle(fontWeight: FontWeight.w900)),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: SizedBox(
                        height: 50,
                        child: OutlinedButton.icon(
                          onPressed: () {
                            Navigator.pop(ctx);
                            _pickAndUploadPhoto(p, ImageSource.camera);
                          },
                          style: OutlinedButton.styleFrom(
                            foregroundColor: _navy,
                            side: const BorderSide(color: _navy, width: 1.4),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          icon: const Icon(Icons.camera_alt_rounded, size: 19),
                          label: const Text('CAMERA', style: TextStyle(fontWeight: FontWeight.w900)),
                        ),
                      ),
                    ),
                  ],
                ),
                if (hasCustom) ...[
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    height: 44,
                    child: TextButton.icon(
                      onPressed: () {
                        Navigator.pop(ctx);
                        _resetPlayerPhoto(p);
                      },
                      icon: const Icon(Icons.restart_alt_rounded, color: Color(0xFFDC2626), size: 19),
                      label: const Text('RESET TO AUTO PHOTO', style: TextStyle(color: Color(0xFFDC2626), fontWeight: FontWeight.w900)),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _deleteCustomPlayer(AuctionPlayer p) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Text('Remove Player?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Remove "${p.name}" from the auction pool? Existing live rooms keep their squads.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626), foregroundColor: Colors.white),
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Remove', style: TextStyle(fontWeight: FontWeight.w900)),
            ),
          ],
        ),
      ),
    );
    if (ok != true) return;
    try {
      await _socket.deleteAdminCustomPlayer(p.id, p.name);
      if (!mounted) return;
      setState(() {});
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Removed ${p.name} from auction pool')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  void _openAddPlayerSheet() {
    final nameCtrl = TextEditingController();
    final countryCtrl = TextEditingController(text: 'India');
    final matchesCtrl = TextEditingController();
    final runsCtrl = TextEditingController();
    final wktsCtrl = TextEditingController();
    final srCtrl = TextEditingController();
    final econCtrl = TextEditingController();
    String role = 'BAT';
    String setName = 'Batters';
    bool overseas = false;
    int basePrice = 50;
    double rating = 80;
    Uint8List? photoBytes;
    bool saving = false;
    String? inlineErr;

    String defaultSetFor(String r) {
      switch (r) {
        case 'BOWL':
          return 'Bowlers';
        case 'AR':
          return 'All-Rounders';
        case 'WK':
          return 'Wicketkeepers';
        default:
          return 'Batters';
      }
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setSheet) {
            Future<void> pickPhoto(ImageSource source) async {
              try {
                final XFile? picked = await _imagePicker.pickImage(
                  source: source,
                  maxWidth: 480,
                  maxHeight: 600,
                  imageQuality: 78,
                );
                if (picked == null) return;
                final bytes = await picked.readAsBytes();
                setSheet(() => photoBytes = bytes);
              } catch (_) {}
            }

            Future<void> savePlayer() async {
              final cleanName = nameCtrl.text.trim();
              final cleanCountry = countryCtrl.text.trim().isEmpty ? 'India' : countryCtrl.text.trim();
              if (cleanName.length < 2) {
                setSheet(() => inlineErr = 'Enter player name (min 2 characters).');
                return;
              }
              final stats = <String, dynamic>{};
              final m = int.tryParse(matchesCtrl.text.trim());
              final r = int.tryParse(runsCtrl.text.trim());
              final w = int.tryParse(wktsCtrl.text.trim());
              final sr = double.tryParse(srCtrl.text.trim());
              final econ = double.tryParse(econCtrl.text.trim());
              if (m != null && m > 0) stats['m'] = m;
              if (r != null && r >= 0) stats['r'] = r;
              if (w != null && w >= 0) stats['w'] = w;
              if (sr != null && sr > 0) stats['sr'] = sr;
              if (econ != null && econ > 0) stats['econ'] = econ;

              setSheet(() {
                saving = true;
                inlineErr = null;
              });
              try {
                final created = await _socket.addAdminCustomPlayer(
                  name: cleanName,
                  role: role,
                  country: cleanCountry,
                  overseas: overseas,
                  basePrice: basePrice,
                  set: setName,
                  rating: rating.round(),
                  stats: stats,
                );
                if (photoBytes != null) {
                  try {
                    await _socket.uploadAdminPlayerPhoto(
                      name: created.name,
                      imageBase64: base64Encode(photoBytes!),
                    );
                  } catch (_) {}
                }
                if (!mounted) return;
                if (ctx.mounted) Navigator.pop(ctx);
                setState(() {});
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text('Added "${created.name}" to the auction pool!'),
                    backgroundColor: _emerald,
                  ),
                );
              } catch (e) {
                setSheet(() {
                  saving = false;
                  inlineErr = e.toString().replaceFirst('Exception: ', '');
                });
              }
            }

            return SafeArea(
              bottom: true,
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(18, 12, 18, MediaQuery.of(ctx).viewInsets.bottom + 20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 42,
                        height: 4,
                        decoration: BoxDecoration(color: _border, borderRadius: BorderRadius.circular(999)),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        const Expanded(
                          child: Text(
                            'Add New Cricketer',
                            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: _ink),
                          ),
                        ),
                        IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                      ],
                    ),
                    const Text(
                      'Saved permanently on VPS — automatically included in all new auctions.',
                      style: TextStyle(fontSize: 11, color: _muted, fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 12),
                    // Optional Photo Row
                    Row(
                      children: [
                        Container(
                          width: 58,
                          height: 70,
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF2FF),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: _border),
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: photoBytes != null
                              ? Image.memory(photoBytes!, fit: BoxFit.cover, alignment: Alignment.topCenter)
                              : const Icon(Icons.person_add_alt_1_rounded, color: _navy, size: 26),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Wrap(
                            spacing: 8,
                            runSpacing: 6,
                            children: [
                              OutlinedButton.icon(
                                onPressed: () => pickPhoto(ImageSource.gallery),
                                icon: const Icon(Icons.photo_library_rounded, size: 16),
                                label: const Text('Gallery', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800)),
                              ),
                              OutlinedButton.icon(
                                onPressed: () => pickPhoto(ImageSource.camera),
                                icon: const Icon(Icons.camera_alt_rounded, size: 16),
                                label: const Text('Camera', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: nameCtrl,
                      textCapitalization: TextCapitalization.words,
                      style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w700),
                      decoration: InputDecoration(
                        labelText: 'Player Name *',
                        hintText: 'e.g. Suresh Raina',
                        prefixIcon: const Icon(Icons.sports_cricket_rounded, size: 19, color: _navy),
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                    const SizedBox(height: 10),
                    const Text('Role', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _muted)),
                    const SizedBox(height: 5),
                    Row(
                      children: ['BAT', 'BOWL', 'AR', 'WK'].map((r) {
                        final active = role == r;
                        return Expanded(
                          child: Padding(
                            padding: const EdgeInsets.only(right: 6),
                            child: ChoiceChip(
                              label: Center(
                                child: Text(r, style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: active ? Colors.white : _ink)),
                              ),
                              selected: active,
                              selectedColor: _navy,
                              backgroundColor: const Color(0xFFF1F5F9),
                              showCheckmark: false,
                              onSelected: (_) => setSheet(() {
                                role = r;
                                if (setName != 'Marquee') setName = defaultSetFor(r);
                              }),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          flex: 3,
                          child: TextField(
                            controller: countryCtrl,
                            textCapitalization: TextCapitalization.words,
                            onChanged: (v) {
                              final isInd = v.trim().toLowerCase() == 'india';
                              setSheet(() => overseas = !isInd);
                            },
                            style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w700),
                            decoration: InputDecoration(
                              labelText: 'Country',
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 2,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: _border),
                            ),
                            child: Row(
                              children: [
                                const Expanded(
                                  child: Text('OS', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _ink)),
                                ),
                                Switch(
                                  value: overseas,
                                  activeColor: _navy,
                                  onChanged: (v) => setSheet(() => overseas = v),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    const Text('Base Price', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _muted)),
                    const SizedBox(height: 5),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [(50, '₹50L'), (75, '₹75L'), (100, '₹1 Cr'), (150, '₹1.5 Cr'), (200, '₹2 Cr')].map((bp) {
                        final active = basePrice == bp.$1;
                        return ChoiceChip(
                          label: Text(bp.$2, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: active ? Colors.white : _ink)),
                          selected: active,
                          selectedColor: _emerald,
                          showCheckmark: false,
                          onSelected: (_) => setSheet(() => basePrice = bp.$1),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Set', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _muted)),
                        DropdownButton<String>(
                          value: setName,
                          underline: const SizedBox.shrink(),
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _navy),
                          items: const ['Marquee', 'Batters', 'Bowlers', 'All-Rounders', 'Wicketkeepers']
                              .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                              .toList(),
                          onChanged: (v) {
                            if (v != null) setSheet(() => setName = v);
                          },
                        ),
                      ],
                    ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Hidden Rating (Blind Mode)', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _muted)),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(color: const Color(0xFFEEF2FF), borderRadius: BorderRadius.circular(8)),
                          child: Text('${rating.round()} / 99', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _navy)),
                        ),
                      ],
                    ),
                    Slider(
                      value: rating,
                      min: 60,
                      max: 96,
                      divisions: 36,
                      activeColor: _navy,
                      onChanged: (v) => setSheet(() => rating = v),
                    ),
                    const Text('Stats (Optional — used for Winner Scoring)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: _muted)),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: matchesCtrl,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(
                              labelText: 'Matches',
                              isDense: true,
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: TextField(
                            controller: runsCtrl,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(
                              labelText: 'Runs',
                              isDense: true,
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: TextField(
                            controller: wktsCtrl,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(
                              labelText: 'Wickets',
                              isDense: true,
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: srCtrl,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            decoration: InputDecoration(
                              labelText: 'Strike Rate',
                              isDense: true,
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextField(
                            controller: econCtrl,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            decoration: InputDecoration(
                              labelText: 'Economy',
                              isDense: true,
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (inlineErr != null) ...[
                      const SizedBox(height: 8),
                      Text(inlineErr!, style: const TextStyle(fontSize: 11.5, color: Color(0xFFDC2626), fontWeight: FontWeight.w700)),
                    ],
                    const SizedBox(height: 14),
                    SizedBox(
                      width: double.infinity,
                      height: 50,
                      child: FilledButton.icon(
                        onPressed: saving ? null : savePlayer,
                        style: FilledButton.styleFrom(
                          backgroundColor: _navy,
                          foregroundColor: _gold,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        icon: saving
                            ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: _gold))
                            : const Icon(Icons.add_circle_rounded, size: 19),
                        label: Text(
                          saving ? 'SAVING...' : 'ADD TO AUCTION POOL',
                          style: const TextStyle(fontWeight: FontWeight.w900, letterSpacing: 0.4),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildPlayersTab() {
    final q = _playerSearchCtrl.text.trim().toLowerCase();
    final addedCount = AppConfig.customPlayers.length;
    final customCount = _allPlayers.where((p) => AppConfig.playerPhotoVersions.containsKey(p.name.toLowerCase())).length;
    final autoCount = _allPlayers.length - customCount;

    final list = _allPlayers.where((p) {
      final isCustomPhoto = AppConfig.playerPhotoVersions.containsKey(p.name.toLowerCase());
      final isAdded = p.id.startsWith('cp-');
      if (_playerFilter == 'ADDED' && !isAdded) return false;
      if (_playerFilter == 'CUSTOM' && !isCustomPhoto) return false;
      if (_playerFilter == 'AUTO' && isCustomPhoto) return false;
      if (q.isNotEmpty) {
        return p.name.toLowerCase().contains(q) ||
            p.role.toLowerCase().contains(q) ||
            p.country.toLowerCase().contains(q);
      }
      return true;
    }).toList();

    return RefreshIndicator(
      onRefresh: _loadAll,
      child: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _playerSearchCtrl,
                          onChanged: (_) => setState(() {}),
                          style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w700),
                          decoration: InputDecoration(
                            hintText: 'Search player, role or country...',
                            prefixIcon: const Icon(Icons.search_rounded, color: _navy),
                            suffixIcon: _playerSearchCtrl.text.isNotEmpty
                                ? IconButton(
                                    icon: const Icon(Icons.close_rounded, size: 18, color: _muted),
                                    onPressed: () {
                                      _playerSearchCtrl.clear();
                                      setState(() {});
                                    },
                                  )
                                : null,
                            filled: true,
                            fillColor: Colors.white,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _navy, width: 1.6)),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      SizedBox(
                        height: 46,
                        child: FilledButton.icon(
                          onPressed: _openAddPlayerSheet,
                          style: FilledButton.styleFrom(
                            backgroundColor: _emerald,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(horizontal: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
                          ),
                          icon: const Icon(Icons.add_rounded, size: 19),
                          label: const Text('ADD', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900)),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 9),
                  Row(
                    children: [
                      _adminPhotoFilterChip('ALL', 'All (${_allPlayers.length})'),
                      const SizedBox(width: 6),
                      _adminPhotoFilterChip('ADDED', 'Added ($addedCount)'),
                      const SizedBox(width: 6),
                      _adminPhotoFilterChip('CUSTOM', 'Photo ($customCount)'),
                      const SizedBox(width: 6),
                      _adminPhotoFilterChip('AUTO', 'Auto ($autoCount)'),
                    ],
                  ),
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 2, 16, 24),
            sliver: SliverList.separated(
              itemCount: list.length,
              separatorBuilder: (_, __) => const SizedBox(height: 9),
              itemBuilder: (_, idx) {
                final p = list[idx];
                final isAdded = p.id.startsWith('cp-');
                final isCustom = AppConfig.playerPhotoVersions.containsKey(p.name.toLowerCase());
                final isBusy = _uploadingPlayerName == p.name;
                final photoUrl = AppConfig.playerPhotoUrl(p.name);

                return Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: isCustom ? _emerald.withOpacity(0.5) : _border, width: isCustom ? 1.4 : 1),
                    boxShadow: [BoxShadow(color: _navyDark.withOpacity(0.03), blurRadius: 8, offset: const Offset(0, 3))],
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 56,
                        height: 70,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEEF2FF),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: _border),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Image.network(
                          photoUrl,
                          key: ValueKey(photoUrl),
                          width: 56,
                          height: 70,
                          fit: BoxFit.cover,
                          alignment: Alignment.topCenter,
                          errorBuilder: (_, __, ___) => Center(
                            child: Text(
                              p.role,
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: _navy),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              p.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: _ink),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '${p.role} • ${p.country}',
                              style: const TextStyle(fontSize: 11, color: _muted, fontWeight: FontWeight.w600),
                            ),
                            const SizedBox(height: 5),
                            Wrap(
                              spacing: 5,
                              runSpacing: 3,
                              children: [
                                if (isAdded)
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFFEF3C7),
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                    child: const Text(
                                      'ADDED',
                                      style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: Color(0xFF92400E)),
                                    ),
                                  ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: isCustom ? const Color(0xFFECFDF5) : const Color(0xFFF1F5F9),
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    isCustom ? 'CUSTOM PHOTO' : 'AUTO / DEFAULT',
                                    style: TextStyle(
                                      fontSize: 8.5,
                                      fontWeight: FontWeight.w900,
                                      color: isCustom ? _emerald : _muted,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 6),
                      if (isAdded)
                        IconButton(
                          onPressed: isBusy ? null : () => _deleteCustomPlayer(p),
                          icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFDC2626), size: 20),
                          tooltip: 'Remove Player',
                        ),
                      SizedBox(
                        height: 36,
                        child: FilledButton.icon(
                          onPressed: isBusy ? null : () => _openChangePhotoSheet(p),
                          style: FilledButton.styleFrom(
                            backgroundColor: _navy,
                            foregroundColor: _gold,
                            padding: const EdgeInsets.symmetric(horizontal: 11),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
                          ),
                          icon: isBusy
                              ? const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2, color: _gold))
                              : const Icon(Icons.photo_camera_rounded, size: 15),
                          label: Text(isBusy ? '...' : 'CHANGE', style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900)),
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _adminPhotoFilterChip(String value, String label) {
    final active = _playerFilter == value;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _playerFilter = value),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 7),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: active ? _navy : Colors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: active ? _navy : _border),
          ),
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: active ? Colors.white : _ink),
          ),
        ),
      ),
    );
  }

  Widget _buildUsersTab(List<Map<String, dynamic>> filtered) {
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              Expanded(child: _KpiTile(label: 'TOTAL', value: '$_total', color: _navy)),
              const SizedBox(width: 8),
              Expanded(child: _KpiTile(label: 'ADMINS', value: '$_admins', color: const Color(0xFFB45309))),
              const SizedBox(width: 8),
              Expanded(child: _KpiTile(label: 'PLAYERS', value: '$_players', color: _emerald)),
            ],
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _searchCtrl,
            onChanged: (_) => setState(() {}),
            style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w700),
            decoration: InputDecoration(
              hintText: 'Search by name, mobile or username...',
              prefixIcon: const Icon(Icons.search_rounded, color: _navy),
              filled: true,
              fillColor: Colors.white,
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
              focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _navy, width: 1.6)),
            ),
          ),
          const SizedBox(height: 12),
          ...filtered.map((u) {
            final role = (u['role'] ?? 'PLAYER').toString().toUpperCase();
            final isAdm = role == 'ADMIN';
            final isDefault = u['isDefaultAdmin'] == true;
            final isMe = u['id']?.toString() == AppConfig.userId;
            final protectedAcc = isDefault || isMe;
            final username = (u['username'] ?? '').toString();
            final mobile = (u['mobile'] ?? '').toString();
            final sub = username.isNotEmpty ? '@$username' : (mobile.isNotEmpty ? '+91 $mobile' : '-');
            final name = (u['name'] ?? 'User').toString();
            final coins = (u['coins'] as num?)?.toInt() ?? 0;

            return Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(13),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: _border)),
              child: Column(
                children: [
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 20,
                        backgroundColor: isAdm ? const Color(0xFFFEF3C7) : const Color(0xFFECFDF5),
                        child: Icon(isAdm ? Icons.admin_panel_settings_rounded : Icons.sports_cricket_rounded, color: isAdm ? const Color(0xFFB45309) : _emerald, size: 19),
                      ),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(name, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: _ink)),
                            Text('$sub • $role', style: const TextStyle(fontSize: 11, color: _muted, fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                      GestureDetector(
                        onTap: () => _openAdjustCoinsDialog(u),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFEF3C7),
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: const Color(0xFFFCD34D)),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(Icons.monetization_on_rounded, size: 14, color: Color(0xFFB45309)),
                              const SizedBox(width: 4),
                              Text(isAdm ? '∞' : '$coins', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF78350F))),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => _openAdjustCoinsDialog(u),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: _emerald,
                            side: BorderSide(color: _emerald.withOpacity(0.45)),
                            padding: const EdgeInsets.symmetric(vertical: 6),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          icon: const Icon(Icons.add_circle_outline_rounded, size: 15),
                          label: const Text('Add / Edit Coins', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800)),
                        ),
                      ),
                      const SizedBox(width: 6),
                      IconButton(
                        onPressed: () => _openEditUserDialog(u),
                        icon: const Icon(Icons.edit_rounded, color: _navy, size: 19),
                        tooltip: 'Edit Player',
                      ),
                      if (!protectedAcc) ...[
                        IconButton(
                          onPressed: () => _toggleRole(u),
                          icon: Icon(isAdm ? Icons.arrow_downward_rounded : Icons.upgrade_rounded, color: _navy, size: 20),
                          tooltip: isAdm ? 'Make Player' : 'Make Admin',
                        ),
                        IconButton(
                          onPressed: () => _deleteUser(u),
                          icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFDC2626), size: 20),
                          tooltip: 'Delete User',
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildRequestsTab() {
    if (_requests.isEmpty) {
      return const Center(child: Text('No coin top-up requests yet.', style: TextStyle(color: _muted, fontWeight: FontWeight.w700)));
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _requests.length,
        itemBuilder: (_, idx) {
          final req = _requests[idx];
          final status = (req['status'] ?? 'PENDING').toString();
          final isPending = status == 'PENDING';
          final col = status == 'APPROVED'
              ? _emerald
              : status == 'REJECTED'
                  ? const Color(0xFFDC2626)
                  : const Color(0xFFD97706);
          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: isPending ? const Color(0xFFFCD34D) : _border)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        '${req['userName']} (${req['userMobile']})',
                        style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: _ink),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(color: col.withOpacity(0.14), borderRadius: BorderRadius.circular(999)),
                      child: Text(status, style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: col)),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  '${req['coins']} Coins • ₹${req['priceInr'] ?? 0} • UTR: ${req['utr'] ?? '-'}',
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: _navy),
                ),
                if ((req['note'] ?? '').toString().isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 3),
                    child: Text('${req['note']}', style: const TextStyle(fontSize: 11, color: _muted)),
                  ),
                if (isPending) ...[
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => _rejectRequest(req),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: const Color(0xFFDC2626),
                            side: const BorderSide(color: Color(0xFFFCA5A5)),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          child: const Text('Reject', style: TextStyle(fontWeight: FontWeight.w800)),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: FilledButton(
                          onPressed: () => _approveRequest(req),
                          style: FilledButton.styleFrom(
                            backgroundColor: _emerald,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          child: const Text('Approve & Credit', style: TextStyle(fontWeight: FontWeight.w800)),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildSettingsTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // 1. Admin Fund & Platform Treasury Card
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [_navyDark, _navy]),
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: _gold.withOpacity(0.8), width: 1.6),
            boxShadow: [BoxShadow(color: _navyDark.withOpacity(0.2), blurRadius: 16, offset: const Offset(0, 6))],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('ADMIN FUND & TREASURY', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFFCBD5E1), letterSpacing: 1)),
              const SizedBox(height: 6),
              Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  const Icon(Icons.account_balance_wallet_rounded, color: _gold, size: 32),
                  const SizedBox(width: 8),
                  Text('$_fundBalance', style: const TextStyle(fontSize: 34, fontWeight: FontWeight.w900, color: Colors.white, height: 1)),
                  const SizedBox(width: 6),
                  const Padding(
                    padding: EdgeInsets.only(bottom: 4),
                    child: Text('Coins', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: Color(0xFFFDE68A))),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 6),
                      decoration: BoxDecoration(color: Colors.white.withOpacity(0.1), borderRadius: BorderRadius.circular(10)),
                      child: Column(
                        children: [
                          Text('$_fundAdded', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFF6EE7B7))),
                          const Text('ADDED', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Colors.white70)),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 6),
                      decoration: BoxDecoration(color: Colors.white.withOpacity(0.1), borderRadius: BorderRadius.circular(10)),
                      child: Column(
                        children: [
                          Text('$_adminCommissionTotal', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: _gold)),
                          const Text('COMMISSION', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Colors.white70)),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 6),
                      decoration: BoxDecoration(color: Colors.white.withOpacity(0.1), borderRadius: BorderRadius.circular(10)),
                      child: Column(
                        children: [
                          Text('$_fundWithdrawn', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFFFCA5A5))),
                          const Text('WITHDRAWN', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Colors.white70)),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: SizedBox(
                      height: 44,
                      child: FilledButton.icon(
                        onPressed: () => _openAdjustFundDialog(initialAdd: true),
                        style: FilledButton.styleFrom(
                          backgroundColor: _gold,
                          foregroundColor: _navyDark,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                        icon: const Icon(Icons.add_circle_rounded, size: 18),
                        label: const Text('ADD FUND', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: SizedBox(
                      height: 44,
                      child: OutlinedButton.icon(
                        onPressed: () => _openAdjustFundDialog(initialAdd: false),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.white,
                          side: const BorderSide(color: Colors.white54),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                        icon: const Icon(Icons.remove_circle_outline_rounded, size: 18),
                        label: const Text('WITHDRAW', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900)),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                height: 44,
                child: FilledButton.icon(
                  onPressed: _openQuickCoinsByMobileDialog,
                  style: FilledButton.styleFrom(
                    backgroundColor: _emerald,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  icon: const Icon(Icons.phone_android_rounded, size: 18),
                  label: const Text('QUICK ADD / DEDUCT BY MOBILE', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900)),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 2. Payment & Coin Rules
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: _border)),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Payment & Coin Rules', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: _ink)),
              const SizedBox(height: 4),
              const Text('Shown inside every player\'s Add Coins & Room setup.', style: TextStyle(fontSize: 11.5, color: _muted)),
              const SizedBox(height: 14),
              TextField(
                controller: _upiCtrl,
                decoration: InputDecoration(
                  labelText: 'Admin UPI ID',
                  hintText: 'e.g. yourname@okicici',
                  filled: true,
                  fillColor: const Color(0xFFF8FAFC),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _payeeCtrl,
                decoration: InputDecoration(
                  labelText: 'Payee Display Name',
                  filled: true,
                  fillColor: const Color(0xFFF8FAFC),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _feeCtrl,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(
                  labelText: 'Minimum Room Entry Fee (Coins)',
                  filled: true,
                  fillColor: const Color(0xFFF8FAFC),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _commCtrl,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(
                  labelText: 'Admin Commission Charge (%)',
                  hintText: 'Default: 5%',
                  filled: true,
                  fillColor: const Color(0xFFF8FAFC),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _transferFeeCtrl,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(
                  labelText: 'P2P Transfer Fee (%)',
                  hintText: 'Default: 0% (Free)',
                  filled: true,
                  fillColor: const Color(0xFFF8FAFC),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                ),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                height: 50,
                child: FilledButton.icon(
                  onPressed: _savingSettings ? null : _saveSettings,
                  style: FilledButton.styleFrom(backgroundColor: _navy, foregroundColor: _gold, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
                  icon: const Icon(Icons.save_rounded, size: 19),
                  label: Text(_savingSettings ? 'SAVING...' : 'SAVE SETTINGS', style: const TextStyle(fontWeight: FontWeight.w900)),
                ),
              ),
            ],
          ),
        ),

        // 3. Recent Treasury Ledger
        if (_fundTxs.isNotEmpty) ...[
          const SizedBox(height: 14),
          const Text('Recent Treasury Ledger', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: _ink)),
          const SizedBox(height: 8),
          ..._fundTxs.take(10).map((tx) {
            final amt = (tx['amount'] as num?)?.toInt() ?? 0;
            final isPos = amt >= 0;
            return Container(
              margin: const EdgeInsets.only(bottom: 7),
              padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: _border)),
              child: Row(
                children: [
                  Icon(isPos ? Icons.add_circle_outline_rounded : Icons.remove_circle_outline_rounded, color: isPos ? _emerald : const Color(0xFFDC2626), size: 19),
                  const SizedBox(width: 9),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text((tx['note'] ?? tx['type'] ?? '').toString(), style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _ink)),
                        Text('Fund Balance: ${tx['balanceAfter']} coins', style: const TextStyle(fontSize: 10, color: _muted)),
                      ],
                    ),
                  ),
                  Text('${isPos ? '+' : ''}$amt', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: isPos ? _emerald : const Color(0xFFDC2626))),
                ],
              ),
            );
          }),
        ],
      ],
    );
  }
}

class _AdminTabBtn extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;
  const _AdminTabBtn({required this.label, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 9),
          decoration: BoxDecoration(color: active ? const Color(0xFF0E2666) : Colors.transparent, borderRadius: BorderRadius.circular(10)),
          alignment: Alignment.center,
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: active ? Colors.white : const Color(0xFF64748B)),
          ),
        ),
      ),
    );
  }
}

class _KpiTile extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  const _KpiTile({required this.label, required this.value, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Column(
        children: [
          Text(value, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: color)),
          Text(label, style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: Color(0xFF64748B))),
        ],
      ),
    );
  }
}
