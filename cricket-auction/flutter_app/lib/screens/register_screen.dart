import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/socket_service.dart';
import 'home_screen.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  final _socket = SocketService();
  final _nameCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();
  final _pinCtrl = TextEditingController();
  final _confirmPinCtrl = TextEditingController();

  bool _obscurePin = true;
  bool _loading = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _mobileCtrl.dispose();
    _pinCtrl.dispose();
    _confirmPinCtrl.dispose();
    super.dispose();
  }

  InputDecoration _inputDeco({
    required String label,
    required String hint,
    required IconData icon,
    Widget? prefix,
    Widget? suffix,
  }) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      labelStyle: const TextStyle(color: _muted, fontSize: 12.5, fontWeight: FontWeight.w700),
      floatingLabelStyle: const TextStyle(color: _navy, fontSize: 12.5, fontWeight: FontWeight.w800),
      hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12.5),
      prefixIcon: prefix ??
          Container(
            margin: const EdgeInsets.only(left: 10, right: 8),
            padding: const EdgeInsets.all(7),
            decoration: BoxDecoration(
              color: const Color(0xFFEEF2FF),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 17, color: _navy),
          ),
      prefixIconConstraints: const BoxConstraints(minWidth: 48, minHeight: 40),
      suffixIcon: suffix,
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(15),
        borderSide: const BorderSide(color: _border, width: 1.3),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(15),
        borderSide: const BorderSide(color: _navy, width: 1.8),
      ),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(15),
        borderSide: const BorderSide(color: _border),
      ),
    );
  }

  void _showErr(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg, style: const TextStyle(fontWeight: FontWeight.w700)),
        backgroundColor: const Color(0xFFDC2626),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  Future<void> _submit() async {
    final name = _nameCtrl.text.trim();
    final mobile = _mobileCtrl.text.trim();
    final pin = _pinCtrl.text.trim();
    final confirmPin = _confirmPinCtrl.text.trim();

    if (name.length < 2) {
      _showErr('Please enter your full name.');
      return;
    }
    if (mobile.length != 10) {
      _showErr('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (pin.length < 4) {
      _showErr('Please create a 4 to 6 digit numeric PIN.');
      return;
    }
    if (pin != confirmPin) {
      _showErr('PIN and Confirm PIN do not match.');
      return;
    }

    setState(() => _loading = true);
    try {
      await _socket.register(
        name: name,
        mobile: mobile,
        pin: pin,
        role: 'PLAYER',
      );
      if (!mounted) return;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const HomeScreen()),
        (_) => false,
      );
    } catch (e) {
      if (!mounted) return;
      _showErr(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: Theme.of(context).copyWith(
        brightness: Brightness.light,
        colorScheme: ColorScheme.fromSeed(
          seedColor: _navy,
          brightness: Brightness.light,
          primary: _navy,
          surface: Colors.white,
        ),
        textTheme: ThemeData.light().textTheme,
      ),
      child: Scaffold(
        backgroundColor: _bgCanvas,
        appBar: PreferredSize(
          preferredSize: const Size.fromHeight(78),
          child: Container(
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [_navyDark, _navy],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              border: const Border(bottom: BorderSide(color: _gold, width: 3)),
              boxShadow: [
                BoxShadow(
                  color: _navyDark.withOpacity(0.18),
                  blurRadius: 14,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 24),
                      onPressed: () => Navigator.pop(context),
                    ),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: _gold.withOpacity(0.18),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: _gold.withOpacity(0.7), width: 1.4),
                      ),
                      child: const Icon(Icons.sports_cricket_rounded, color: _gold, size: 22),
                    ),
                    const SizedBox(width: 14),
                    const Expanded(
                      child: Text(
                        'Player Registration',
                        style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900, letterSpacing: 0.3),
                      ),
                    ),
                    const SizedBox(width: 12),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: SafeArea(
          bottom: true,
          top: false,
          child: LayoutBuilder(
            builder: (context, constraints) {
              return SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 22),
                child: ConstrainedBox(
                  constraints: BoxConstraints(minHeight: (constraints.maxHeight - 44).clamp(0.0, double.infinity).toDouble()),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 440),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          // Main Floating Registration Card
                          Container(
                            padding: const EdgeInsets.fromLTRB(22, 26, 22, 24),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(28),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                              boxShadow: [
                                BoxShadow(
                                  color: _navyDark.withOpacity(0.08),
                                  blurRadius: 32,
                                  offset: const Offset(0, 14),
                                ),
                              ],
                            ),
                            child: Column(
                              children: [
                                // Center Emblem Badge
                                Container(
                                  width: 68,
                                  height: 68,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    gradient: const LinearGradient(
                                      colors: [Color(0xFFECFDF5), Color(0xFFD1FAE5)],
                                      begin: Alignment.topLeft,
                                      end: Alignment.bottomRight,
                                    ),
                                    border: Border.all(color: _emerald.withOpacity(0.45), width: 2.5),
                                    boxShadow: [
                                      BoxShadow(
                                        color: _emerald.withOpacity(0.18),
                                        blurRadius: 16,
                                        offset: const Offset(0, 6),
                                      ),
                                    ],
                                  ),
                                  child: const Icon(Icons.sports_cricket_rounded, size: 32, color: _emerald),
                                ),
                                const SizedBox(height: 14),
                                const Text(
                                  'Create Player Account',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    color: _ink,
                                    fontSize: 21,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: -0.2,
                                  ),
                                ),
                                const SizedBox(height: 5),
                                const Text(
                                  'Enter your name, mobile number & a quick PIN\nto claim your franchise and bid live.',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    color: _muted,
                                    fontSize: 12,
                                    height: 1.4,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                const SizedBox(height: 16),

                                // Subtle Feature Highlight Pills
                                Wrap(
                                  alignment: WrapAlignment.center,
                                  spacing: 8,
                                  runSpacing: 6,
                                  children: const [
                                    _FeaturePill(icon: Icons.bolt_rounded, label: 'Live Bids', color: Color(0xFFD97706), bg: Color(0xFFFFFBEB)),
                                    _FeaturePill(icon: Icons.groups_rounded, label: 'Claim Team', color: _emerald, bg: Color(0xFFECFDF5)),
                                    _FeaturePill(icon: Icons.verified_user_rounded, label: 'Secure PIN', color: _navy, bg: Color(0xFFEEF2FF)),
                                  ],
                                ),
                                const SizedBox(height: 22),

                                // Full Name
                                TextField(
                                  controller: _nameCtrl,
                                  textCapitalization: TextCapitalization.words,
                                  textInputAction: TextInputAction.next,
                                  style: const TextStyle(color: _ink, fontSize: 14.5, fontWeight: FontWeight.w800),
                                  decoration: _inputDeco(
                                    label: 'Full Name',
                                    hint: 'e.g. Ravi Kumar',
                                    icon: Icons.person_rounded,
                                  ),
                                ),
                                const SizedBox(height: 14),

                                // Mobile Number with +91 Prefix
                                TextField(
                                  controller: _mobileCtrl,
                                  keyboardType: TextInputType.phone,
                                  textInputAction: TextInputAction.next,
                                  inputFormatters: [
                                    FilteringTextInputFormatter.digitsOnly,
                                    LengthLimitingTextInputFormatter(10),
                                  ],
                                  style: const TextStyle(color: _ink, fontSize: 15, fontWeight: FontWeight.w800, letterSpacing: 0.8),
                                  decoration: _inputDeco(
                                    label: 'Mobile Number',
                                    hint: '10-digit mobile number',
                                    icon: Icons.phone_android_rounded,
                                    prefix: Container(
                                      margin: const EdgeInsets.only(left: 10, right: 8),
                                      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 7),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFEEF2FF),
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                      child: const Text(
                                        '+91',
                                        style: TextStyle(color: _navy, fontSize: 12.5, fontWeight: FontWeight.w900),
                                      ),
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 14),

                                // PIN & Confirm PIN
                                Row(
                                  children: [
                                    Expanded(
                                      child: TextField(
                                        controller: _pinCtrl,
                                        obscureText: _obscurePin,
                                        keyboardType: TextInputType.number,
                                        textInputAction: TextInputAction.next,
                                        inputFormatters: [
                                          FilteringTextInputFormatter.digitsOnly,
                                          LengthLimitingTextInputFormatter(6),
                                        ],
                                        style: const TextStyle(color: _ink, fontSize: 15, fontWeight: FontWeight.w800, letterSpacing: 2),
                                        decoration: _inputDeco(
                                          label: 'Create PIN',
                                          hint: '4–6 digits',
                                          icon: Icons.lock_outline_rounded,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: TextField(
                                        controller: _confirmPinCtrl,
                                        obscureText: _obscurePin,
                                        keyboardType: TextInputType.number,
                                        textInputAction: TextInputAction.done,
                                        onSubmitted: (_) => _submit(),
                                        inputFormatters: [
                                          FilteringTextInputFormatter.digitsOnly,
                                          LengthLimitingTextInputFormatter(6),
                                        ],
                                        style: const TextStyle(color: _ink, fontSize: 15, fontWeight: FontWeight.w800, letterSpacing: 2),
                                        decoration: _inputDeco(
                                          label: 'Confirm PIN',
                                          hint: 'Re-enter',
                                          icon: Icons.lock_rounded,
                                          suffix: IconButton(
                                            onPressed: () => setState(() => _obscurePin = !_obscurePin),
                                            icon: Icon(
                                              _obscurePin ? Icons.visibility_rounded : Icons.visibility_off_rounded,
                                              color: _muted,
                                              size: 19,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 22),

                                // Primary Gradient CTA Button
                                SizedBox(
                                  width: double.infinity,
                                  height: 54,
                                  child: DecoratedBox(
                                    decoration: BoxDecoration(
                                      gradient: const LinearGradient(
                                        colors: [_navyDark, _navy],
                                        begin: Alignment.centerLeft,
                                        end: Alignment.centerRight,
                                      ),
                                      borderRadius: BorderRadius.circular(16),
                                      boxShadow: [
                                        BoxShadow(
                                          color: _navy.withOpacity(0.32),
                                          blurRadius: 14,
                                          offset: const Offset(0, 6),
                                        ),
                                      ],
                                    ),
                                    child: ElevatedButton.icon(
                                      onPressed: _loading ? null : _submit,
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: Colors.transparent,
                                        shadowColor: Colors.transparent,
                                        foregroundColor: Colors.white,
                                        disabledBackgroundColor: Colors.transparent,
                                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                                      ),
                                      icon: _loading
                                          ? const SizedBox(
                                              width: 19,
                                              height: 19,
                                              child: CircularProgressIndicator(strokeWidth: 2.2, color: _gold),
                                            )
                                          : const Icon(Icons.how_to_reg_rounded, color: _gold, size: 21),
                                      label: Text(
                                        _loading ? 'CREATING ACCOUNT...' : 'CREATE PLAYER ACCOUNT',
                                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, letterSpacing: 0.7),
                                      ),
                                    ),
                                  ),
                                ),

                                const SizedBox(height: 16),
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Text(
                                      'Already registered? ',
                                      style: TextStyle(color: _muted, fontSize: 12.5, fontWeight: FontWeight.w600),
                                    ),
                                    InkWell(
                                      borderRadius: BorderRadius.circular(6),
                                      onTap: () => Navigator.pop(context),
                                      child: const Padding(
                                        padding: EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                                        child: Text(
                                          'Sign In',
                                          style: TextStyle(
                                            color: _navy,
                                            fontSize: 12.5,
                                            fontWeight: FontWeight.w900,
                                            decoration: TextDecoration.underline,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          const Text(
                            'Your name will appear on team tags & live auction bids.',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: Color(0xFF64748B), fontSize: 11, fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

class _FeaturePill extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final Color bg;

  const _FeaturePill({
    required this.icon,
    required this.label,
    required this.color,
    required this.bg,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withOpacity(0.25)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: color),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: color),
          ),
        ],
      ),
    );
  }
}
