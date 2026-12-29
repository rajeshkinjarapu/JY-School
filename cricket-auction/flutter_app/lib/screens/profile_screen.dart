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
                    // Player Identity Card
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: _border),
                      ),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 26,
                            backgroundColor: isAdmin ? const Color(0xFFFEF3C7) : const Color(0xFFEEF2FF),
                            child: Icon(
                              isAdmin ? Icons.admin_panel_settings_rounded : Icons.sports_cricket_rounded,
                              color: isAdmin ? const Color(0xFFB45309) : _navy,
                              size: 26,
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(AppConfig.userName, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: _ink)),
                                const SizedBox(height: 2),
                                Text(
                                  AppConfig.userMobile.isNotEmpty ? '+91 ${AppConfig.userMobile}' : AppConfig.userRole,
                                  style: const TextStyle(fontSize: 12.5, color: _muted, fontWeight: FontWeight.w700),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: isAdmin ? const Color(0xFFFEF3C7) : const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              AppConfig.userRole,
                              style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: isAdmin ? const Color(0xFF92400E) : _emerald),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Elevated Gold/Navy Wallet Hero Card
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(colors: [_navyDark, _navy]),
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(color: _gold.withOpacity(0.8), width: 1.8),
                        boxShadow: [BoxShadow(color: _navyDark.withOpacity(0.22), blurRadius: 18, offset: const Offset(0, 8))],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text('COIN WALLET BALANCE', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFFCBD5E1), letterSpacing: 1)),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                                decoration: BoxDecoration(color: Colors.white.withOpacity(0.14), borderRadius: BorderRadius.circular(999)),
                                child: Text('$_entryFee Coins / Match', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Color(0xFFFDE68A))),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              const Icon(Icons.monetization_on_rounded, color: _gold, size: 36),
                              const SizedBox(width: 8),
                              Text(
                                isAdmin ? '∞ Admin' : '$_coins',
                                style: const TextStyle(fontSize: 36, fontWeight: FontWeight.w900, color: Colors.white, height: 1),
                              ),
                              if (!isAdmin) ...[
                                const SizedBox(width: 6),
                                const Padding(
                                  padding: EdgeInsets.only(bottom: 4),
                                  child: Text('Coins', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Color(0xFFFDE68A))),
                                ),
                              ],
                            ],
                          ),
                          const SizedBox(height: 14),
                          Row(
                            children: [
                              Expanded(
                                child: SizedBox(
                                  height: 48,
                                  child: FilledButton.icon(
                                    onPressed: _openAddCoinsSheet,
                                    style: FilledButton.styleFrom(
                                      backgroundColor: _gold,
                                      foregroundColor: _navyDark,
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                    ),
                                    icon: const Icon(Icons.add_circle_rounded, size: 19),
                                    label: const Text('ADD COINS', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900)),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: SizedBox(
                                  height: 48,
                                  child: FilledButton.icon(
                                    onPressed: _openSendCoinsSheet,
                                    style: FilledButton.styleFrom(
                                      backgroundColor: _emerald,
                                      foregroundColor: Colors.white,
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                    ),
                                    icon: const Icon(Icons.send_rounded, size: 18),
                                    label: const Text('SEND COINS', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900)),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          if (!isAdmin && _coins < _entryFee)
                            const Padding(
                              padding: EdgeInsets.only(top: 10),
                              child: Text(
                                'Minimum 10 coins required to create or join an online room. Solo vs Bots is FREE!',
                                style: TextStyle(fontSize: 11, color: Color(0xFFFCA5A5), fontWeight: FontWeight.w700),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Segmented Tabs: Requests | History
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: _border)),
                      child: Row(
                        children: [
                          Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() => _tabIndex = 0),
                              child: Container(
                                padding: const EdgeInsets.symmetric(vertical: 9),
                                decoration: BoxDecoration(color: _tabIndex == 0 ? _navy : Colors.transparent, borderRadius: BorderRadius.circular(10)),
                                alignment: Alignment.center,
                                child: Text(
                                  'Top-Up Requests (${_requests.length})',
                                  style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _tabIndex == 0 ? Colors.white : _muted),
                                ),
                              ),
                            ),
                          ),
                          Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() => _tabIndex = 1),
                              child: Container(
                                padding: const EdgeInsets.symmetric(vertical: 9),
                                decoration: BoxDecoration(color: _tabIndex == 1 ? _navy : Colors.transparent, borderRadius: BorderRadius.circular(10)),
                                alignment: Alignment.center,
                                child: Text(
                                  'Coin History (${_transactions.length})',
                                  style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _tabIndex == 1 ? Colors.white : _muted),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),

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

  List<Widget> _buildRequestsList() {
    if (_requests.isEmpty) {
      return [
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: _border)),
          child: const Text('No coin top-up requests yet.', textAlign: TextAlign.center, style: TextStyle(color: _muted, fontWeight: FontWeight.w700)),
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
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: _border)),
          child: const Text('No coin transactions yet.', textAlign: TextAlign.center, style: TextStyle(color: _muted, fontWeight: FontWeight.w700)),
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
