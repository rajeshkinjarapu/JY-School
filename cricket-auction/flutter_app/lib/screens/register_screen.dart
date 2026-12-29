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
  static const _bgCanvas = Color(0xFFF3F6FB);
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
  final _adminCodeCtrl = TextEditingController();

  String _role = 'PLAYER';
  bool _obscurePin = true;
  bool _loading = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _mobileCtrl.dispose();
    _pinCtrl.dispose();
    _confirmPinCtrl.dispose();
    _adminCodeCtrl.dispose();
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
      labelStyle: const TextStyle(color: _muted, fontSize: 12, fontWeight: FontWeight.w700),
      floatingLabelStyle: const TextStyle(color: _navy, fontSize: 12, fontWeight: FontWeight.w800),
      hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
      prefixIcon: Icon(icon, size: 19, color: _navy),
      suffixIcon: suffix,
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: _border, width: 1.2),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: _navy, width: 1.8),
      ),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: _border),
      ),
    );
  }

  void _showErr(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(msg), backgroundColor: const Color(0xFFDC2626)),
    );
  }

  Future<void> _submit() async {
    final name = _nameCtrl.text.trim();
    final mobile = _mobileCtrl.text.trim();
    final pin = _pinCtrl.text.trim();
    final confirmPin = _confirmPinCtrl.text.trim();
    final adminCode = _adminCodeCtrl.text.trim();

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
    if (_role == 'ADMIN' && adminCode.isEmpty) {
      _showErr('Please enter the Admin Passcode.');
      return;
    }

    setState(() => _loading = true);
    try {
      await _socket.register(
        name: name,
        mobile: mobile,
        pin: pin,
        role: _role,
        adminPasscode: adminCode,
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
          preferredSize: const Size.fromHeight(68),
          child: Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [_navyDark, _navy],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              border: Border(bottom: BorderSide(color: _gold, width: 2)),
            ),
            child: SafeArea(
              bottom: false,
              child: Row(
                children: [
                  IconButton(
                    icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
                    onPressed: () => Navigator.pop(context),
                  ),
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: _gold.withOpacity(0.2),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: _gold.withOpacity(0.6)),
                    ),
                    child: const Icon(Icons.person_add_alt_1_rounded, color: _gold, size: 18),
                  ),
                  const SizedBox(width: 10),
                  const Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Create Account',
                          style: TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w900),
                        ),
                        Text(
                          'Register as Admin or Player with mobile number',
                          style: TextStyle(color: Color(0xFFCBD5E1), fontSize: 11, fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                ],
              ),
            ),
          ),
        ),
        body: Column(
          children: [
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
                children: [
                  // Role Selector Card
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: _border),
                      boxShadow: [
                        BoxShadow(
                          color: _ink.withOpacity(0.04),
                          blurRadius: 16,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Choose Your Role',
                          style: TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w900),
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          'Permissions depend on the role you select',
                          style: TextStyle(color: _muted, fontSize: 11, fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: _RoleTile(
                                selected: _role == 'PLAYER',
                                icon: Icons.sports_cricket_rounded,
                                title: 'Player',
                                desc: 'Join Rooms & Place Bids',
                                accent: _emerald,
                                softBg: const Color(0xFFECFDF5),
                                onTap: () => setState(() => _role = 'PLAYER'),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: _RoleTile(
                                selected: _role == 'ADMIN',
                                icon: Icons.admin_panel_settings_rounded,
                                title: 'Admin',
                                desc: 'Host & Control Auctions',
                                accent: const Color(0xFFD97706),
                                softBg: const Color(0xFFFFFBEB),
                                onTap: () => setState(() => _role = 'ADMIN'),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),

                  // Details Card
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: _border),
                      boxShadow: [
                        BoxShadow(
                          color: _ink.withOpacity(0.04),
                          blurRadius: 16,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Personal Details',
                          style: TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w900),
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          'This name will appear on team tags & live bids',
                          style: TextStyle(color: _muted, fontSize: 11, fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 14),
                        TextField(
                          controller: _nameCtrl,
                          textCapitalization: TextCapitalization.words,
                          style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800),
                          decoration: _inputDeco(
                            label: 'Full Name',
                            hint: 'Enter your name',
                            icon: Icons.badge_rounded,
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _mobileCtrl,
                          keyboardType: TextInputType.phone,
                          inputFormatters: [
                            FilteringTextInputFormatter.digitsOnly,
                            LengthLimitingTextInputFormatter(10),
                          ],
                          style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800, letterSpacing: 0.6),
                          decoration: _inputDeco(
                            label: 'Mobile Number',
                            hint: '10-digit mobile number',
                            icon: Icons.phone_android_rounded,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: _pinCtrl,
                                obscureText: _obscurePin,
                                keyboardType: TextInputType.number,
                                inputFormatters: [
                                  FilteringTextInputFormatter.digitsOnly,
                                  LengthLimitingTextInputFormatter(6),
                                ],
                                style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800, letterSpacing: 1.5),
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
                                inputFormatters: [
                                  FilteringTextInputFormatter.digitsOnly,
                                  LengthLimitingTextInputFormatter(6),
                                ],
                                style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800, letterSpacing: 1.5),
                                decoration: _inputDeco(
                                  label: 'Confirm PIN',
                                  hint: 'Re-enter',
                                  icon: Icons.lock_rounded,
                                  suffix: IconButton(
                                    onPressed: () => setState(() => _obscurePin = !_obscurePin),
                                    icon: Icon(
                                      _obscurePin ? Icons.visibility_rounded : Icons.visibility_off_rounded,
                                      color: _muted,
                                      size: 18,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                        if (_role == 'ADMIN') ...[
                          const SizedBox(height: 12),
                          TextField(
                            controller: _adminCodeCtrl,
                            obscureText: true,
                            style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800),
                            decoration: _inputDeco(
                              label: 'Admin Passcode',
                              hint: 'Enter organizer passcode',
                              icon: Icons.key_rounded,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Ask the tournament organizer for the Admin Passcode.',
                            style: TextStyle(color: Color(0xFFB45309), fontSize: 11, fontWeight: FontWeight.w700),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Sticky Bottom CTA wrapped in SafeArea
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                border: const Border(top: BorderSide(color: _border)),
                boxShadow: [
                  BoxShadow(
                    color: _navyDark.withOpacity(0.08),
                    blurRadius: 18,
                    offset: const Offset(0, -4),
                  ),
                ],
              ),
              child: SafeArea(
                bottom: true,
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                  child: SizedBox(
                    width: double.infinity,
                    height: 52,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(colors: [_navyDark, _navy]),
                        borderRadius: BorderRadius.circular(16),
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
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(strokeWidth: 2.2, color: _gold),
                              )
                            : const Icon(Icons.check_circle_rounded, color: _gold, size: 20),
                        label: Text(
                          _loading
                              ? 'CREATING ACCOUNT...'
                              : 'REGISTER AS ${_role == 'ADMIN' ? 'ADMIN' : 'PLAYER'}',
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, letterSpacing: 0.6),
                        ),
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
}

class _RoleTile extends StatelessWidget {
  final bool selected;
  final IconData icon;
  final String title;
  final String desc;
  final Color accent;
  final Color softBg;
  final VoidCallback onTap;

  const _RoleTile({
    required this.selected,
    required this.icon,
    required this.title,
    required this.desc,
    required this.accent,
    required this.softBg,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: selected ? softBg : const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected ? accent : const Color(0xFFE2E8F0),
            width: selected ? 2 : 1.2,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Icon(icon, size: 24, color: selected ? accent : const Color(0xFF94A3B8)),
                if (selected)
                  Container(
                    padding: const EdgeInsets.all(2),
                    decoration: BoxDecoration(color: accent, shape: BoxShape.circle),
                    child: const Icon(Icons.check_rounded, size: 12, color: Colors.white),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              title,
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w900,
                color: selected ? const Color(0xFF0F172A) : const Color(0xFF475569),
              ),
            ),
            const SizedBox(height: 2),
            Text(
              desc,
              style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: Color(0xFF64748B)),
            ),
          ],
        ),
      ),
    );
  }
}
