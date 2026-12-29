import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/socket_service.dart';
import 'home_screen.dart';
import 'register_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);

  final _socket = SocketService();
  final _identifierCtrl = TextEditingController();
  final _pinCtrl = TextEditingController();
  bool _showAdminPin = false;
  bool _obscurePin = true;
  bool _loading = false;

  @override
  void dispose() {
    _identifierCtrl.dispose();
    _pinCtrl.dispose();
    super.dispose();
  }

  InputDecoration _inputDeco({
    required String label,
    required String hint,
    required IconData icon,
    Widget? suffix,
  }) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      labelStyle: const TextStyle(color: _muted, fontSize: 12.5, fontWeight: FontWeight.w700),
      floatingLabelStyle: const TextStyle(color: _navy, fontSize: 12.5, fontWeight: FontWeight.w800),
      hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12.5),
      prefixIcon: Container(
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

  Future<void> _submit() async {
    final identifier = _identifierCtrl.text.trim();
    final pin = _pinCtrl.text.trim();
    if (identifier.length < 3) {
      _showErr('Please enter your 10-digit mobile number.');
      return;
    }

    setState(() => _loading = true);
    try {
      await _socket.login(identifier: identifier, pin: _showAdminPin ? pin : '');
      if (!mounted) return;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const HomeScreen()),
        (_) => false,
      );
    } catch (e) {
      if (!mounted) return;
      final raw = e.toString().replaceFirst('Exception: ', '');
      if (raw.startsWith('PIN_REQUIRED:')) {
        final msg = raw.replaceFirst('PIN_REQUIRED:', '');
        setState(() => _showAdminPin = true);
        _showErr(msg);
      } else {
        _showErr(raw);
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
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
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: _gold.withOpacity(0.18),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: _gold.withOpacity(0.7), width: 1.4),
                      ),
                      child: const Icon(Icons.gavel_rounded, color: _gold, size: 22),
                    ),
                    const SizedBox(width: 14),
                    const Expanded(
                      child: Text(
                        'Cricket Auction Live',
                        style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900, letterSpacing: 0.3),
                      ),
                    ),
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
                  constraints: BoxConstraints(
                    minHeight: (constraints.maxHeight - 44).clamp(0.0, double.infinity).toDouble(),
                  ),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 440),
                      child: Container(
                        padding: const EdgeInsets.fromLTRB(22, 28, 22, 24),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(28),
                          border: Border.all(color: _border),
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
                            Container(
                              width: 68,
                              height: 68,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                gradient: const LinearGradient(
                                  colors: [Color(0xFFFEF3C7), Color(0xFFFDE68A)],
                                  begin: Alignment.topLeft,
                                  end: Alignment.bottomRight,
                                ),
                                border: Border.all(color: _gold, width: 2.5),
                                boxShadow: [
                                  BoxShadow(
                                    color: _gold.withOpacity(0.24),
                                    blurRadius: 16,
                                    offset: const Offset(0, 6),
                                  ),
                                ],
                              ),
                              child: const Icon(Icons.gavel_rounded, size: 32, color: Color(0xFF92400E)),
                            ),
                            const SizedBox(height: 14),
                            const Text(
                              'Welcome Back',
                              style: TextStyle(color: _ink, fontSize: 22, fontWeight: FontWeight.w900, letterSpacing: -0.2),
                            ),
                            const SizedBox(height: 4),
                            const Text(
                              'Enter your mobile number to join instantly',
                              style: TextStyle(color: _muted, fontSize: 12.5, fontWeight: FontWeight.w600),
                            ),
                            const SizedBox(height: 24),
                            TextField(
                              controller: _identifierCtrl,
                              textInputAction: _showAdminPin ? TextInputAction.next : TextInputAction.done,
                              onSubmitted: (_) {
                                if (!_showAdminPin) _submit();
                              },
                              onChanged: (_) {
                                if (_showAdminPin) {
                                  setState(() {
                                    _showAdminPin = false;
                                    _pinCtrl.clear();
                                  });
                                }
                              },
                              style: const TextStyle(color: _ink, fontSize: 15, fontWeight: FontWeight.w800),
                              decoration: _inputDeco(
                                label: 'Mobile Number',
                                hint: 'Enter 10-digit mobile number',
                                icon: Icons.phone_android_rounded,
                              ),
                            ),
                            if (_showAdminPin) ...[
                              const SizedBox(height: 14),
                              TextField(
                                controller: _pinCtrl,
                                autofocus: true,
                                obscureText: _obscurePin,
                                keyboardType: TextInputType.number,
                                textInputAction: TextInputAction.done,
                                inputFormatters: [
                                  FilteringTextInputFormatter.digitsOnly,
                                  LengthLimitingTextInputFormatter(6),
                                ],
                                onSubmitted: (_) => _submit(),
                                style: const TextStyle(color: _ink, fontSize: 15, fontWeight: FontWeight.w800, letterSpacing: 2),
                                decoration: _inputDeco(
                                  label: 'Admin PIN',
                                  hint: 'Enter Admin PIN',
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
                            ],
                            const SizedBox(height: 22),
                            SizedBox(
                              width: double.infinity,
                              height: 54,
                              child: DecoratedBox(
                                decoration: BoxDecoration(
                                  gradient: const LinearGradient(colors: [_navyDark, _navy]),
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
                                      : const Icon(Icons.login_rounded, color: _gold, size: 21),
                                  label: Text(
                                    _loading ? 'JOINING...' : (_showAdminPin ? 'VERIFY & SIGN IN' : 'JOIN AUCTION'),
                                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, letterSpacing: 0.8),
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 18),
                            const Divider(height: 1, color: Color(0xFFF1F5F9)),
                            const SizedBox(height: 16),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Text(
                                  'New player? ',
                                  style: TextStyle(color: _muted, fontSize: 12.5, fontWeight: FontWeight.w600),
                                ),
                                InkWell(
                                  borderRadius: BorderRadius.circular(6),
                                  onTap: () {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute(builder: (_) => const RegisterScreen()),
                                    );
                                  },
                                  child: const Padding(
                                    padding: EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                                    child: Text(
                                      'Create Account',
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
