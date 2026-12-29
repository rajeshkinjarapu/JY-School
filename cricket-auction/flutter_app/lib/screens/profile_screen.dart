import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../config/app_config.dart';
import '../services/socket_service.dart';
import 'home_screen.dart';

class ProfileScreen extends StatefulWidget {
  final bool isOnboarding;
  const ProfileScreen({super.key, this.isOnboarding = false});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  final SocketService _socket = SocketService();
  bool _loading = true;
  int _coins = AppConfig.coins;
  int _entryFee = AppConfig.entryFee;
  int _transferFeePct = 0;
  String _upiId = '';
  String _payeeName = 'Cricket Auction Live';
  List<Map<String, dynamic>> _packs = [];
  List<Map<String, dynamic>> _requests = [];
  List<Map<String, dynamic>> _transactions = [];
  int _tabIndex = 0;

  @override
  void initState() {
    super.initState();
    _loadWallet();
  }

  Future<void> _loadWallet() async {
    setState(() => _loading = true);
    try {
      final data = await _socket.fetchMyWallet();
      final settings = Map<String, dynamic>.from((data['settings'] as Map?) ?? {});
      if (!mounted) return;
      setState(() {
        _coins = (data['coins'] as num?)?.toInt() ?? 0;
        _entryFee = (data['entryFee'] as num?)?.toInt() ?? 10;
        _transferFeePct = (data['transferFeePct'] as num?)?.toInt() ?? 0;
        _upiId = (settings['upiId'] ?? '').toString();
        _payeeName = (settings['payeeName'] ?? 'Cricket Auction Live').toString();
        _packs = ((settings['packs'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)).toList();
        _requests = ((data['requests'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)).toList();
        _transactions = ((data['transactions'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)).toList();
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  void _openSendCoinsSheet() {
    final mobileCtrl = TextEditingController();
    final amtCtrl = TextEditingController(text: '10');
    final noteCtrl = TextEditingController();
    final pinCtrl = TextEditingController();
    bool obscurePin = true;
    bool lookingUp = false;
    bool submitting = false;
    String? lookupError;
    Map<String, dynamic>? recipient;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setSheet) {
            final amt = int.tryParse(amtCtrl.text.trim()) ?? 0;
            final fee = ((amt * _transferFeePct) / 100).floor();
            final receiveAmt = (amt - fee).clamp(0, 100000).toInt();

            Future<void> doLookup() async {
              final mobile = mobileCtrl.text.trim();
              if (mobile.length != 10) {
                setSheet(() {
                  recipient = null;
                  lookupError = 'Enter a valid 10-digit mobile number.';
                });
                return;
              }
              setSheet(() {
                lookingUp = true;
                lookupError = null;
                recipient = null;
              });
              try {
                final found = await _socket.lookupUserByMobile(mobile);
                setSheet(() {
                  recipient = found;
                  lookingUp = false;
                });
              } catch (e) {
                setSheet(() {
                  lookupError = e.toString().replaceFirst('Exception: ', '');
                  lookingUp = false;
                });
              }
            }

            return SafeArea(
              bottom: true,
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(18, 14, 18, MediaQuery.of(ctx).viewInsets.bottom + 20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(width: 42, height: 4, decoration: BoxDecoration(color: _border, borderRadius: BorderRadius.circular(999))),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Send Coins to Player', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: _ink)),
                        IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                      ],
                    ),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEEF2FF),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: _navy.withOpacity(0.18)),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Available: $_coins Coins', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _navy)),
                          Text(
                            _transferFeePct == 0 ? 'Fee: FREE (0%)' : 'Fee: $_transferFeePct%',
                            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: _transferFeePct == 0 ? _emerald : const Color(0xFFB45309)),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: TextField(
                            controller: mobileCtrl,
                            keyboardType: TextInputType.phone,
                            inputFormatters: [
                              FilteringTextInputFormatter.digitsOnly,
                              LengthLimitingTextInputFormatter(10),
                            ],
                            onChanged: (_) {
                              if (recipient != null || lookupError != null) {
                                setSheet(() {
                                  recipient = null;
                                  lookupError = null;
                                });
                              }
                            },
                            style: const TextStyle(color: _ink, fontWeight: FontWeight.w800, letterSpacing: 0.6),
                            decoration: InputDecoration(
                              labelText: 'Recipient Mobile Number',
                              hintText: '10-digit mobile number',
                              prefixIcon: const Icon(Icons.phone_android_rounded, color: _navy, size: 19),
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        SizedBox(
                          height: 54,
                          child: FilledButton(
                            onPressed: lookingUp ? null : doLookup,
                            style: FilledButton.styleFrom(
                              backgroundColor: _navy,
                              foregroundColor: _gold,
                              padding: const EdgeInsets.symmetric(horizontal: 14),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            ),
                            child: lookingUp
                                ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: _gold))
                                : const Text('VERIFY', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900)),
                          ),
                        ),
                      ],
                    ),
                    if (lookupError != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 6),
                        child: Text(lookupError!, style: const TextStyle(fontSize: 11.5, color: Color(0xFFDC2626), fontWeight: FontWeight.w700)),
                      ),
                    if (recipient != null)
                      Container(
                        width: double.infinity,
                        margin: const EdgeInsets.only(top: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        decoration: BoxDecoration(
                          color: const Color(0xFFECFDF5),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: _emerald.withOpacity(0.5)),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.verified_rounded, color: _emerald, size: 20),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                '${recipient!['name']} (${recipient!['maskedMobile']})',
                                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: _ink),
                              ),
                            ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 6,
                      children: [10, 20, 50, 100].map((v) => ChoiceChip(
                        label: Text('$v Coins', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800)),
                        selected: amt == v,
                        selectedColor: const Color(0xFFFEF3C7),
                        onSelected: (_) => setSheet(() => amtCtrl.text = '$v'),
                      )).toList(),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: amtCtrl,
                      keyboardType: TextInputType.number,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(5)],
                      onChanged: (_) => setSheet(() {}),
                      style: const TextStyle(color: _ink, fontWeight: FontWeight.w900, fontSize: 15),
                      decoration: InputDecoration(
                        labelText: 'Coins to Send',
                        hintText: '1 to 10,000',
                        prefixIcon: const Icon(Icons.monetization_on_rounded, color: Color(0xFFD97706), size: 20),
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: noteCtrl,
                      maxLength: 80,
                      style: const TextStyle(color: _ink, fontWeight: FontWeight.w700),
                      decoration: InputDecoration(
                        labelText: 'Note (Optional)',
                        hintText: 'e.g. Match split',
                        counterText: '',
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: pinCtrl,
                      obscureText: obscurePin,
                      keyboardType: TextInputType.number,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
                      style: const TextStyle(color: _ink, fontWeight: FontWeight.w800, letterSpacing: 2),
                      decoration: InputDecoration(
                        labelText: 'Your 4-6 Digit Wallet PIN',
                        hintText: 'Enter PIN to confirm transfer',
                        prefixIcon: const Icon(Icons.lock_rounded, color: _navy, size: 19),
                        suffixIcon: IconButton(
                          onPressed: () => setSheet(() => obscurePin = !obscurePin),
                          icon: Icon(obscurePin ? Icons.visibility_rounded : Icons.visibility_off_rounded, size: 19, color: _muted),
                        ),
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                      ),
                    ),
                    if (_transferFeePct > 0 && amt > 0)
                      Padding(
                        padding: const EdgeInsets.only(top: 6),
                        child: Text(
                          'Fee: $fee coins ($_transferFeePct%) • Recipient gets: $receiveAmt coins',
                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFFB45309)),
                        ),
                      ),
                    const SizedBox(height: 14),
                    SizedBox(
                      width: double.infinity,
                      height: 52,
                      child: FilledButton.icon(
                        onPressed: submitting
                            ? null
                            : () async {
                                final mobile = mobileCtrl.text.trim();
                                final pin = pinCtrl.text.trim();
                                if (mobile.length != 10) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(content: Text('Enter a valid 10-digit mobile number.'), backgroundColor: Color(0xFFDC2626)),
                                  );
                                  return;
                                }
                                if (recipient == null) {
                                  await doLookup();
                                  if (recipient == null) return;
                                }
                                if (amt < 1 || amt > 10000) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(content: Text('Enter a valid amount (1 to 10,000 coins).'), backgroundColor: Color(0xFFDC2626)),
                                  );
                                  return;
                                }
                                if (!RegExp(r'^\d{4,6}$').hasMatch(pin)) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(content: Text('Enter your 4-6 digit Wallet PIN.'), backgroundColor: Color(0xFFDC2626)),
                                  );
                                  return;
                                }
                                setSheet(() => submitting = true);
                                try {
                                  final res = await _socket.transferCoins(
                                    mobile: mobile,
                                    amount: amt,
                                    pin: pin,
                                    note: noteCtrl.text.trim(),
                                  );
                                  if (!mounted) return;
                                  if (ctx.mounted) Navigator.pop(ctx);
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(res['message']?.toString() ?? 'Coins sent!'),
                                      backgroundColor: _emerald,
                                    ),
                                  );
                                  _loadWallet();
                                } catch (e) {
                                  setSheet(() => submitting = false);
                                  if (!mounted) return;
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
                                  );
                                }
                              },
                        style: FilledButton.styleFrom(
                          backgroundColor: _emerald,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
                        ),
                        icon: const Icon(Icons.send_rounded, size: 19),
                        label: Text(
                          submitting
                              ? 'SENDING...'
                              : recipient != null
                                  ? 'SEND $amt COINS TO ${(recipient!['name'] ?? '').toString().toUpperCase()}'
                                  : 'VERIFY & SEND COINS',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900),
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

  void _openAddCoinsSheet() {
    final packs = _packs.isNotEmpty
        ? _packs
        : [
            {'coins': 50, 'priceInr': 49, 'label': 'Starter'},
            {'coins': 120, 'priceInr': 99, 'label': 'Popular'},
            {'coins': 300, 'priceInr': 199, 'label': 'Best Value'},
          ];
    int selectedCoins = (packs.first['coins'] as num?)?.toInt() ?? 50;
    int selectedPrice = (packs.first['priceInr'] as num?)?.toInt() ?? 49;
    final utrCtrl = TextEditingController();
    final noteCtrl = TextEditingController();
    bool submitting = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setSheet) => SafeArea(
            bottom: true,
            child: SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(18, 14, 18, MediaQuery.of(ctx).viewInsets.bottom + 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(width: 42, height: 4, decoration: BoxDecoration(color: _border, borderRadius: BorderRadius.circular(999))),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Add / Purchase Coins', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: _ink)),
                      IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                    ],
                  ),
                  // UPI Info Card
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(13),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFFBEB),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFFCD34D)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.account_balance_rounded, color: Color(0xFFB45309), size: 22),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(_payeeName, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: Color(0xFF92400E))),
                              Text(
                                _upiId.isNotEmpty ? _upiId : 'Contact Admin for UPI / Direct Coins',
                                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: _ink),
                              ),
                            ],
                          ),
                        ),
                        if (_upiId.isNotEmpty)
                          TextButton(
                            onPressed: () {
                              Clipboard.setData(ClipboardData(text: _upiId));
                              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('UPI ID copied!')));
                            },
                            child: const Text('COPY', style: TextStyle(fontWeight: FontWeight.w900, color: _navy)),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  const Text('Select Coin Pack', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _muted)),
                  const SizedBox(height: 8),
                  Row(
                    children: packs.take(3).map((pack) {
                      final c = (pack['coins'] as num?)?.toInt() ?? 50;
                      final p = (pack['priceInr'] as num?)?.toInt() ?? 49;
                      final active = selectedCoins == c;
                      return Expanded(
                        child: GestureDetector(
                          onTap: () => setSheet(() {
                            selectedCoins = c;
                            selectedPrice = p;
                          }),
                          child: Container(
                            margin: const EdgeInsets.symmetric(horizontal: 4),
                            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 6),
                            decoration: BoxDecoration(
                              color: active ? const Color(0xFFEEF2FF) : const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: active ? _navy : _border, width: active ? 2 : 1.2),
                            ),
                            child: Column(
                              children: [
                                Text('$c', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: active ? _navy : _ink)),
                                const Text('COINS', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: _muted)),
                                const SizedBox(height: 4),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: active ? _navy : const Color(0xFFE2E8F0),
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    '₹$p',
                                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: active ? _gold : _ink),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: utrCtrl,
                    style: const TextStyle(color: _ink, fontWeight: FontWeight.w800),
                    decoration: InputDecoration(
                      labelText: 'UPI / UTR Reference No.',
                      hintText: 'e.g. 432198765432',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: noteCtrl,
                    style: const TextStyle(color: _ink, fontWeight: FontWeight.w700),
                    decoration: InputDecoration(
                      labelText: 'Note (Optional)',
                      hintText: 'e.g. Paid via PhonePe',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                    ),
                  ),
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    height: 52,
                    child: FilledButton.icon(
                      onPressed: submitting
                          ? null
                          : () async {
                              final utr = utrCtrl.text.trim();
                              if (utr.length < 4) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Please enter your UPI / UTR Reference No.'), backgroundColor: Color(0xFFDC2626)),
                                );
                                return;
                              }
                              setSheet(() => submitting = true);
                              try {
                                await _socket.submitCoinRequest(
                                  coins: selectedCoins,
                                  priceInr: selectedPrice,
                                  utr: utr,
                                  note: noteCtrl.text.trim(),
                                );
                                if (!mounted) return;
                                if (ctx.mounted) Navigator.pop(ctx);
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text('Request submitted! Admin will approve & credit your coins.'),
                                    backgroundColor: _emerald,
                                  ),
                                );
                                _loadWallet();
                              } catch (e) {
                                setSheet(() => submitting = false);
                                if (!mounted) return;
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: const Color(0xFFDC2626)),
                                );
                              }
                            },
                      style: FilledButton.styleFrom(
                        backgroundColor: _emerald,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
                      ),
                      icon: const Icon(Icons.send_rounded, size: 19),
                      label: Text(
                        submitting ? 'SUBMITTING...' : 'REQUEST $selectedCoins COINS (₹$selectedPrice)',
                        style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _goHome() {
    if (widget.isOnboarding) {
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const HomeScreen()),
        (_) => false,
      );
    } else {
      Navigator.pop(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isAdmin = AppConfig.isAdmin;
    return Theme(
      data: Theme.of(context).copyWith(
        brightness: Brightness.light,
        colorScheme: ColorScheme.fromSeed(seedColor: _navy, brightness: Brightness.light, primary: _navy, surface: Colors.white),
        textTheme: ThemeData.light().textTheme,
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
                    if (!widget.isOnboarding)
                      IconButton(
                        icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 24),
                        onPressed: () => Navigator.pop(context),
                      )
                    else
                      const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: _gold.withOpacity(0.18),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: _gold.withOpacity(0.75), width: 1.4),
                      ),
                      child: const Icon(Icons.person_rounded, color: _gold, size: 22),
                    ),
                    const SizedBox(width: 14),
                    const Expanded(
                      child: Text('My Profile & Wallet', style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900)),
                    ),
                    IconButton(
                      icon: const Icon(Icons.refresh_rounded, color: Colors.white, size: 23),
                      onPressed: _loadWallet,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: Column(
          children: [
            Expanded(
              child: RefreshIndicator(
                onRefresh: _loadWallet,
                child: ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    // 1. Clean Player Identity Card
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(22),
                        border: Border.all(color: _border),
                        boxShadow: [
                          BoxShadow(
                            color: _navyDark.withOpacity(0.045),
                            blurRadius: 16,
                            offset: const Offset(0, 6),
                          ),
                        ],
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 52,
                            height: 52,
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: isAdmin
                                    ? const [Color(0xFFFEF3C7), Color(0xFFFDE68A)]
                                    : const [Color(0xFFE0E7FF), Color(0xFFDBEAFE)],
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              ),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: isAdmin ? const Color(0xFFF59E0B).withOpacity(0.5) : _navy.withOpacity(0.18),
                                width: 1.4,
                              ),
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              _userInitials(AppConfig.userName),
                              style: TextStyle(
                                fontSize: 19,
                                fontWeight: FontWeight.w900,
                                color: isAdmin ? const Color(0xFF92400E) : _navy,
                                letterSpacing: 0.4,
                              ),
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  AppConfig.userName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: _ink, letterSpacing: -0.2),
                                ),
                                const SizedBox(height: 3),
                                Row(
                                  children: [
                                    const Icon(Icons.phone_android_rounded, size: 13, color: _muted),
                                    const SizedBox(width: 4),
                                    Text(
                                      AppConfig.userMobile.isNotEmpty ? '+91 ${AppConfig.userMobile}' : AppConfig.userRole,
                                      style: const TextStyle(fontSize: 12.5, color: _muted, fontWeight: FontWeight.w700),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
                            decoration: BoxDecoration(
                              color: isAdmin ? const Color(0xFFFEF3C7) : const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(
                                color: isAdmin ? const Color(0xFFFCD34D) : _emerald.withOpacity(0.35),
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  isAdmin ? Icons.verified_user_rounded : Icons.circle,
                                  size: isAdmin ? 12 : 7,
                                  color: isAdmin ? const Color(0xFFB45309) : _emerald,
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  AppConfig.userRole,
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 0.4,
                                    color: isAdmin ? const Color(0xFF92400E) : _emerald,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // 2. Bright Pearl-Gold Premium Wallet Hero Card (NO dark background!)
                    Container(
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFFFFFFFF), Color(0xFFFFFDF4), Color(0xFFF1F6FF)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(color: const Color(0xFFF5B700).withOpacity(0.55), width: 1.5),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(0xFFD97706).withOpacity(0.10),
                            blurRadius: 24,
                            offset: const Offset(0, 10),
                          ),
                          BoxShadow(
                            color: _navyDark.withOpacity(0.04),
                            blurRadius: 10,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Crisp Gold Accent Top Bar
                          Container(
                            height: 4.5,
                            decoration: const BoxDecoration(
                              gradient: LinearGradient(
                                colors: [_gold, Color(0xFFF59E0B), _emerald],
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.fromLTRB(18, 16, 18, 18),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    const Text(
                                      'AVAILABLE BALANCE',
                                      style: TextStyle(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w900,
                                        color: _muted,
                                        letterSpacing: 1.0,
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFFEF3C7),
                                        borderRadius: BorderRadius.circular(999),
                                        border: Border.all(color: const Color(0xFFFCD34D)),
                                      ),
                                      child: Text(
                                        'Min $_entryFee Coins / Match',
                                        style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w900,
                                          color: Color(0xFF92400E),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 12),
                                Row(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    Container(
                                      width: 50,
                                      height: 50,
                                      decoration: BoxDecoration(
                                        gradient: const LinearGradient(
                                          colors: [Color(0xFFFDE047), Color(0xFFF59E0B)],
                                          begin: Alignment.topLeft,
                                          end: Alignment.bottomRight,
                                        ),
                                        shape: BoxShape.circle,
                                        border: Border.all(color: Colors.white, width: 2.5),
                                        boxShadow: [
                                          BoxShadow(
                                            color: const Color(0xFFF59E0B).withOpacity(0.35),
                                            blurRadius: 12,
                                            offset: const Offset(0, 4),
                                          ),
                                        ],
                                      ),
                                      child: const Icon(Icons.monetization_on_rounded, color: Color(0xFF78350F), size: 28),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Row(
                                        crossAxisAlignment: CrossAxisAlignment.baseline,
                                        textBaseline: TextBaseline.alphabetic,
                                        children: [
                                          Text(
                                            isAdmin ? '∞' : '$_coins',
                                            style: const TextStyle(
                                              fontSize: 40,
                                              fontWeight: FontWeight.w900,
                                              color: _ink,
                                              height: 1,
                                              letterSpacing: -0.8,
                                            ),
                                          ),
                                          const SizedBox(width: 7),
                                          Text(
                                            isAdmin ? 'Admin' : 'Coins',
                                            style: const TextStyle(
                                              fontSize: 15.5,
                                              fontWeight: FontWeight.w800,
                                              color: Color(0xFFB45309),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 14),
                                // Soft 3-Stat Info Strip
                                Container(
                                  padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
                                  decoration: BoxDecoration(
                                    color: Colors.white.withOpacity(0.85),
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(color: _border),
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: _WalletMiniStat(
                                          label: 'MATCHES',
                                          value: isAdmin ? '∞' : '${_entryFee > 0 ? (_coins ~/ _entryFee) : 0}',
                                          color: _navy,
                                        ),
                                      ),
                                      Container(width: 1, height: 24, color: _border),
                                      Expanded(
                                        child: _WalletMiniStat(
                                          label: 'SEND FEE',
                                          value: _transferFeePct == 0 ? 'FREE' : '$_transferFeePct%',
                                          color: _emerald,
                                        ),
                                      ),
                                      Container(width: 1, height: 24, color: _border),
                                      const Expanded(
                                        child: _WalletMiniStat(
                                          label: 'SOLO BOTS',
                                          value: 'FREE',
                                          color: Color(0xFF2563EB),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 14),
                                Row(
                                  children: [
                                    Expanded(
                                      child: SizedBox(
                                        height: 50,
                                        child: DecoratedBox(
                                          decoration: BoxDecoration(
                                            gradient: const LinearGradient(colors: [Color(0xFFFACC15), Color(0xFFF59E0B)]),
                                            borderRadius: BorderRadius.circular(14),
                                            boxShadow: [
                                              BoxShadow(
                                                color: const Color(0xFFF59E0B).withOpacity(0.28),
                                                blurRadius: 10,
                                                offset: const Offset(0, 4),
                                              ),
                                            ],
                                          ),
                                          child: ElevatedButton.icon(
                                            onPressed: _openAddCoinsSheet,
                                            style: ElevatedButton.styleFrom(
                                              backgroundColor: Colors.transparent,
                                              shadowColor: Colors.transparent,
                                              foregroundColor: _navyDark,
                                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                            ),
                                            icon: const Icon(Icons.add_circle_rounded, size: 19),
                                            label: const Text('ADD COINS', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, letterSpacing: 0.3)),
                                          ),
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: SizedBox(
                                        height: 50,
                                        child: DecoratedBox(
                                          decoration: BoxDecoration(
                                            gradient: const LinearGradient(colors: [Color(0xFF10B981), Color(0xFF059669)]),
                                            borderRadius: BorderRadius.circular(14),
                                            boxShadow: [
                                              BoxShadow(
                                                color: _emerald.withOpacity(0.28),
                                                blurRadius: 10,
                                                offset: const Offset(0, 4),
                                              ),
                                            ],
                                          ),
                                          child: ElevatedButton.icon(
                                            onPressed: _openSendCoinsSheet,
                                            style: ElevatedButton.styleFrom(
                                              backgroundColor: Colors.transparent,
                                              shadowColor: Colors.transparent,
                                              foregroundColor: Colors.white,
                                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                            ),
                                            icon: const Icon(Icons.send_rounded, size: 18),
                                            label: const Text('SEND COINS', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, letterSpacing: 0.3)),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                if (!isAdmin && _coins < _entryFee)
                                  Container(
                                    width: double.infinity,
                                    margin: const EdgeInsets.only(top: 12),
                                    padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 9),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFFFF7ED),
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(color: const Color(0xFFFDBA74)),
                                    ),
                                    child: Row(
                                      children: [
                                        const Icon(Icons.info_outline_rounded, size: 16, color: Color(0xFFEA580C)),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: Text(
                                            'Add $_entryFee+ coins to host or join online rooms. Solo vs Bots is FREE!',
                                            style: const TextStyle(fontSize: 11, color: Color(0xFF9A3412), fontWeight: FontWeight.w700, height: 1.3),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),

                    // 3. Clean Segmented Tabs: Requests | History
                    Container(
                      padding: const EdgeInsets.all(4.5),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: _border),
                        boxShadow: [
                          BoxShadow(color: _navyDark.withOpacity(0.03), blurRadius: 10, offset: const Offset(0, 3)),
                        ],
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() => _tabIndex = 0),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 160),
                                padding: const EdgeInsets.symmetric(vertical: 10),
                                decoration: BoxDecoration(
                                  color: _tabIndex == 0 ? _navy : Colors.transparent,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(Icons.receipt_long_rounded, size: 15, color: _tabIndex == 0 ? _gold : _muted),
                                    const SizedBox(width: 6),
                                    Text(
                                      'Requests (${_requests.length})',
                                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _tabIndex == 0 ? Colors.white : _muted),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 4),
                          Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() => _tabIndex = 1),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 160),
                                padding: const EdgeInsets.symmetric(vertical: 10),
                                decoration: BoxDecoration(
                                  color: _tabIndex == 1 ? _navy : Colors.transparent,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(Icons.history_rounded, size: 15, color: _tabIndex == 1 ? _gold : _muted),
                                    const SizedBox(width: 6),
                                    Text(
                                      'History (${_transactions.length})',
                                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _tabIndex == 1 ? Colors.white : _muted),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    if (_loading)
                      const Padding(padding: EdgeInsets.all(28), child: Center(child: CircularProgressIndicator()))
                    else if (_tabIndex == 0)
                      ..._buildRequestsList()
                    else
                      ..._buildHistoryList(),
                  ],
                ),
              ),
            ),

            // Sticky SafeArea Bottom Bar
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                border: const Border(top: BorderSide(color: _border)),
                boxShadow: [BoxShadow(color: _navyDark.withOpacity(0.08), blurRadius: 16, offset: const Offset(0, -4))],
              ),
              child: SafeArea(
                bottom: true,
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                  child: SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: FilledButton.icon(
                      onPressed: _goHome,
                      style: FilledButton.styleFrom(
                        backgroundColor: _navy,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
                      ),
                      icon: const Icon(Icons.home_rounded, size: 20, color: _gold),
                      label: Text(
                        widget.isOnboarding ? 'CONTINUE TO HOME' : 'BACK TO HOME',
                        style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, letterSpacing: 0.5),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _userInitials(String name) {
    final parts = name.trim().split(RegExp(r'\s+')).where((e) => e.isNotEmpty).toList();
    if (parts.isEmpty) return 'P';
    if (parts.length == 1) return parts.first.substring(0, parts.first.length >= 2 ? 2 : 1).toUpperCase();
    return (parts.first[0] + parts.last[0]).toUpperCase();
  }

  List<Widget> _buildRequestsList() {
    if (_requests.isEmpty) {
      return [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 30),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _border),
          ),
          child: Column(
            children: [
              Container(
                width: 52,
                height: 52,
                decoration: BoxDecoration(
                  color: const Color(0xFFFFFBEB),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFFDE68A)),
                ),
                child: const Icon(Icons.receipt_long_rounded, size: 26, color: Color(0xFFD97706)),
              ),
              const SizedBox(height: 12),
              const Text('No top-up requests yet', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: _ink)),
              const SizedBox(height: 4),
              const Text(
                'Tap ADD COINS above to purchase coins via UPI.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 11.5, color: _muted, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ];
    }
    return _requests.map((req) {
      final status = (req['status'] ?? 'PENDING').toString();
      final col = status == 'APPROVED'
          ? _emerald
          : status == 'REJECTED'
              ? const Color(0xFFDC2626)
              : const Color(0xFFD97706);
      return Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: _border)),
        child: Row(
          children: [
            Icon(
              status == 'APPROVED' ? Icons.check_circle_rounded : status == 'REJECTED' ? Icons.cancel_rounded : Icons.schedule_rounded,
              color: col,
              size: 24,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${req['coins']} Coins${(req['priceInr'] ?? 0) != 0 ? ' (₹${req['priceInr']})' : ''}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: _ink)),
                  Text('UTR: ${req['utr'] ?? '-'}', style: const TextStyle(fontSize: 10.5, color: _muted, fontWeight: FontWeight.w700)),
                  if ((req['adminNote'] ?? '').toString().isNotEmpty)
                    Text('${req['adminNote']}', style: TextStyle(fontSize: 10.5, color: col, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: col.withOpacity(0.12), borderRadius: BorderRadius.circular(999)),
              child: Text(status, style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: col)),
            ),
          ],
        ),
      );
    }).toList();
  }

  List<Widget> _buildHistoryList() {
    if (_transactions.isEmpty) {
      return [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 30),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _border),
          ),
          child: Column(
            children: [
              Container(
                width: 52,
                height: 52,
                decoration: BoxDecoration(
                  color: const Color(0xFFEEF2FF),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFC7D2FE)),
                ),
                child: const Icon(Icons.history_rounded, size: 26, color: _navy),
              ),
              const SizedBox(height: 12),
              const Text('No coin transactions yet', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: _ink)),
              const SizedBox(height: 4),
              const Text(
                'Deposits, transfers, entry fees and prize wins will appear here.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 11.5, color: _muted, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ];
    }
    return _transactions.map((tx) {
      final amt = (tx['amount'] as num?)?.toInt() ?? 0;
      final isCredit = amt >= 0;
      final type = (tx['type'] ?? '').toString();
      final isTransfer = type == 'TRANSFER_OUT' || type == 'TRANSFER_IN';
      return Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 11),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: _border)),
        child: Row(
          children: [
            Icon(
              isTransfer
                  ? (isCredit ? Icons.call_received_rounded : Icons.call_made_rounded)
                  : (isCredit ? Icons.arrow_downward_rounded : Icons.arrow_upward_rounded),
              color: isCredit ? _emerald : const Color(0xFFDC2626),
              size: 20,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text((tx['note'] ?? tx['type'] ?? '').toString(), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: _ink)),
                  Text('Balance: ${tx['balanceAfter']} coins', style: const TextStyle(fontSize: 10, color: _muted, fontWeight: FontWeight.w600)),
                ],
              ),
            ),
            Text(
              '${isCredit ? '+' : ''}$amt',
              style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: isCredit ? _emerald : const Color(0xFFDC2626)),
            ),
          ],
        ),
      );
    }).toList();
  }
}

class _WalletMiniStat extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  const _WalletMiniStat({required this.label, required this.value, required this.color});

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          value,
          style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: color),
        ),
        const SizedBox(height: 1),
        Text(
          label,
          style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Color(0xFF64748B), letterSpacing: 0.4),
        ),
      ],
    );
  }
}
