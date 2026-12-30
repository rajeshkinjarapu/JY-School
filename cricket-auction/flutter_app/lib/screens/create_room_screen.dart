import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../config/app_config.dart';
import '../data/ipl_preset.dart';
import '../services/socket_service.dart';
import '../utils/formatters.dart';
import 'lobby_screen.dart';

class CreateRoomScreen extends StatefulWidget {
  const CreateRoomScreen({super.key});

  @override
  State<CreateRoomScreen> createState() => _CreateRoomScreenState();
}

class _CreateRoomScreenState extends State<CreateRoomScreen> {
  static const _bgCanvas = Color(0xFFF3F6FB);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  final _socket = SocketService();
  final _nameCtrl = TextEditingController(text: 'IPL Mega');
  final _entryFeeCtrl = TextEditingController(text: '${AppConfig.entryFee >= 10 ? AppConfig.entryFee : 10}');
  final _customPurseCtrl = TextEditingController(text: '5000');
  final _customIncCtrl = TextEditingController(text: '50');
  final _customPlayersCtrl = TextEditingController();

  String _mode = 'MEGA';
  int _timerSeconds = 10;
  bool _isPublic = true;
  bool _liveVoiceEnabled = true;
  bool _creating = false;

  bool get _canBeFree => AppConfig.isAdmin || _mode == 'MEGA';
  int get _minEntryFee => _canBeFree ? 0 : (AppConfig.entryFee > 0 ? AppConfig.entryFee : 10);
  int get _selectedEntryFee {
    final raw = _entryFeeCtrl.text.trim();
    if (raw.isEmpty) return _minEntryFee;
    final parsed = int.tryParse(raw);
    if (parsed == null) return _minEntryFee;
    return parsed < _minEntryFee ? _minEntryFee : parsed;
  }

  @override
  void initState() {
    super.initState();
    _entryFeeCtrl.text = _canBeFree ? '0' : '$_minEntryFee';
    _entryFeeCtrl.addListener(_refreshUi);
    _customPurseCtrl.addListener(_refreshUi);
    _customPlayersCtrl.addListener(_refreshUi);
  }

  void _refreshUi() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _entryFeeCtrl.removeListener(_refreshUi);
    _customPurseCtrl.removeListener(_refreshUi);
    _customPlayersCtrl.removeListener(_refreshUi);
    _nameCtrl.dispose();
    _entryFeeCtrl.dispose();
    _customPurseCtrl.dispose();
    _customIncCtrl.dispose();
    _customPlayersCtrl.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _parseCustomPlayers() {
    final lines = _customPlayersCtrl.text
        .split('\n')
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty)
        .toList();
    final out = <Map<String, dynamic>>[];
    for (final line in lines) {
      final parts = line.split(',').map((e) => e.trim()).toList();
      if (parts.isEmpty || parts[0].isEmpty) continue;
      out.add({
        'name': parts[0],
        'role': parts.length > 1 ? parts[1].toUpperCase() : 'BAT',
        'basePrice': parts.length > 2 ? (int.tryParse(parts[2]) ?? 100) : 100,
        'country': 'Local',
        'overseas': false,
        'set': 'Tournament',
        'rating': 78,
      });
    }
    return out;
  }

  void _switchMode(String next) {
    final preset = IplPreset.modeById(next);
    setState(() {
      _mode = preset.id;
      _nameCtrl.text = preset.label;
      if (_canBeFree) {
        if (!AppConfig.isAdmin) _entryFeeCtrl.text = '0';
      } else {
        final cur = int.tryParse(_entryFeeCtrl.text.trim()) ?? 0;
        if (cur < _minEntryFee) _entryFeeCtrl.text = '$_minEntryFee';
      }
    });
  }

  Future<void> _submit() async {
    final parsedFee = int.tryParse(_entryFeeCtrl.text.trim()) ?? _minEntryFee;
    if (parsedFee < _minEntryFee || parsedFee > 10000) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _canBeFree
                ? 'Entry fee must be between 0 (FREE) and 10,000 coins.'
                : 'Entry fee must be between $_minEntryFee and 10,000 coins.',
          ),
          backgroundColor: const Color(0xFFDC2626),
        ),
      );
      return;
    }
    if (!AppConfig.isAdmin && AppConfig.coins < parsedFee) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Need $parsedFee coins to host this room. Your balance: ${AppConfig.coins} coins.'),
          backgroundColor: const Color(0xFFDC2626),
        ),
      );
      return;
    }

    setState(() => _creating = true);
    try {
      final preset = IplPreset.modeById(_mode);
      final isCustom = _mode == 'CUSTOM';
      final customPlayers = isCustom ? _parseCustomPlayers() : null;
      final room = await _socket.createRoom(
        name: _nameCtrl.text.trim().isEmpty ? preset.label : _nameCtrl.text.trim(),
        mode: _mode,
        isPublic: _isPublic,
        enableBots: false,
        timerSeconds: _timerSeconds,
        purse: isCustom ? (int.tryParse(_customPurseCtrl.text) ?? preset.purse) : preset.purse,
        minSquad: preset.minSquad,
        maxSquad: preset.maxSquad,
        maxOverseas: preset.maxOverseas,
        currencyMode: preset.currencyMode,
        customIncrement: isCustom ? (int.tryParse(_customIncCtrl.text) ?? 50) : 20,
        entryFee: parsedFee,
        liveVoiceEnabled: AppConfig.isAdmin ? _liveVoiceEnabled : false,
        players: customPlayers,
      );
      if (!mounted) return;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => LobbyScreen(roomCode: room.code)),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error: $e'), backgroundColor: Colors.redAccent),
      );
    } finally {
      if (mounted) setState(() => _creating = false);
    }
  }

  InputDecoration _lightInput({
    required String label,
    String? hint,
    IconData? icon,
    Widget? suffix,
  }) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      labelStyle: const TextStyle(color: _muted, fontSize: 12, fontWeight: FontWeight.w700),
      floatingLabelStyle: const TextStyle(color: _navy, fontSize: 12, fontWeight: FontWeight.w800),
      hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
      prefixIcon: icon != null ? Icon(icon, size: 18, color: _navy) : null,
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

  @override
  Widget build(BuildContext context) {
    final preset = IplPreset.modeById(_mode);
    final isCustom = _mode == 'CUSTOM';
    final purseVal = isCustom ? (int.tryParse(_customPurseCtrl.text) ?? preset.purse) : preset.purse;
    final pursePreview = AuctionFormatters.formatMoney(purseVal, preset.currencyMode);
    final squadLabel = preset.minSquad == preset.maxSquad
        ? '${preset.maxSquad}'
        : '${preset.minSquad}–${preset.maxSquad}';
    final timerVal = _timerSeconds;
    final customCount = isCustom ? _parseCustomPlayers().length : 0;

    return Theme(
      data: Theme.of(context).copyWith(
        brightness: Brightness.light,
        colorScheme: ColorScheme.fromSeed(
          seedColor: _navy,
          brightness: Brightness.light,
          primary: _navy,
          surface: Colors.white,
        ),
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
                      child: const Icon(Icons.gavel_rounded, color: _gold, size: 22),
                    ),
                    const SizedBox(width: 14),
                    const Expanded(
                      child: Text(
                        'Host Auction Room',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.3,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                  ],
                ),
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
                  // Compact Live Rules Summary Strip
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(colors: [_navyDark, _navy]),
                      borderRadius: BorderRadius.circular(18),
                      boxShadow: [
                        BoxShadow(
                          color: _navyDark.withOpacity(0.14),
                          blurRadius: 14,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceAround,
                      children: [
                        _MiniMetric(label: 'PURSE', value: pursePreview, valueColor: _gold),
                        Container(width: 1, height: 26, color: Colors.white24),
                        _MiniMetric(label: 'SQUAD', value: squadLabel),
                        Container(width: 1, height: 26, color: Colors.white24),
                        _MiniMetric(label: 'MAX OS', value: isCustom ? 'Any' : '${preset.maxOverseas}'),
                        Container(width: 1, height: 26, color: Colors.white24),
                        _MiniMetric(
                          label: 'ENTRY',
                          value: _selectedEntryFee == 0 ? 'FREE' : '$_selectedEntryFee',
                          valueColor: _selectedEntryFee == 0 ? const Color(0xFF6EE7B7) : _gold,
                        ),
                        Container(width: 1, height: 26, color: Colors.white24),
                        _MiniMetric(label: 'TIMER', value: '${timerVal}s', valueColor: const Color(0xFF6EE7B7)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),

                  // 1. Format Selector Card (Clean 2x2 Grid + Full-Width Local Cup!)
                  _SectionCard(
                    icon: Icons.style_rounded,
                    iconBg: const Color(0xFFFEF3C7),
                    iconColor: const Color(0xFFB45309),
                    title: 'Auction Format',
                    subtitle: 'Select an official IPL format or custom tournament',
                    child: Column(
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: _FormatTile(
                                selected: _mode == 'MEGA',
                                icon: Icons.emoji_events_rounded,
                                title: 'IPL Mega',
                                desc: '₹120 Cr • 15–18 • 8 OS',
                                accent: const Color(0xFFD97706),
                                softBg: const Color(0xFFFFFBEB),
                                onTap: () => _switchMode('MEGA'),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _FormatTile(
                                selected: _mode == 'MINI',
                                icon: Icons.shield_rounded,
                                title: 'Mini 2027',
                                desc: '₹130 Cr • 15–18 • Retentions',
                                accent: const Color(0xFF2563EB),
                                softBg: const Color(0xFFEFF6FF),
                                onTap: () => _switchMode('MINI'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            Expanded(
                              child: _FormatTile(
                                selected: _mode == 'CLASSIC_11',
                                icon: Icons.star_rounded,
                                title: '11-Classic',
                                desc: '₹90 Cr • Playing XI',
                                accent: const Color(0xFF7C3AED),
                                softBg: const Color(0xFFF5F3FF),
                                onTap: () => _switchMode('CLASSIC_11'),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _FormatTile(
                                selected: _mode == 'SPRINT_5',
                                icon: Icons.bolt_rounded,
                                title: '5-Sprint',
                                desc: '₹60 Cr • Blitz Mode',
                                accent: const Color(0xFFDC2626),
                                softBg: const Color(0xFFFEF2F2),
                                onTap: () => _switchMode('SPRINT_5'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () => _switchMode('CUSTOM'),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 180),
                            width: double.infinity,
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                            decoration: BoxDecoration(
                              color: _mode == 'CUSTOM' ? const Color(0xFFECFDF5) : const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: _mode == 'CUSTOM' ? _emerald : const Color(0xFFE2E8F0),
                                width: _mode == 'CUSTOM' ? 2 : 1.2,
                              ),
                            ),
                            child: Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(8),
                                  decoration: BoxDecoration(
                                    color: _mode == 'CUSTOM' ? _emerald.withOpacity(0.15) : const Color(0xFFE2E8F0).withOpacity(0.6),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Icon(
                                    Icons.groups_rounded,
                                    size: 20,
                                    color: _mode == 'CUSTOM' ? _emerald : const Color(0xFF64748B),
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'Local / Custom Tournament',
                                        style: TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w900,
                                          color: _mode == 'CUSTOM' ? _ink : const Color(0xFF475569),
                                        ),
                                      ),
                                      const Text(
                                        'Create your own teams, points & player list',
                                        style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: _muted),
                                      ),
                                    ],
                                  ),
                                ),
                                if (_mode == 'CUSTOM')
                                  Container(
                                    padding: const EdgeInsets.all(3),
                                    decoration: const BoxDecoration(color: _emerald, shape: BoxShape.circle),
                                    child: const Icon(Icons.check_rounded, size: 12, color: Colors.white),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),

                  // 2. Room Name & Bid Timer (ONLY 5s / 10s!)
                  _SectionCard(
                    icon: Icons.timer_rounded,
                    iconBg: const Color(0xFFEEF2FF),
                    iconColor: _navy,
                    title: 'Room Name & Bid Timer',
                    subtitle: 'Budget & squad rules are auto-set by your selected format',
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        TextField(
                          controller: _nameCtrl,
                          style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800),
                          decoration: _lightInput(
                            label: 'Room Name',
                            hint: 'e.g. Sunday IPL Auction',
                            icon: Icons.stadium_rounded,
                          ),
                        ),
                        const SizedBox(height: 12),
                        const Text(
                          'Bid Timer',
                          style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _muted),
                        ),
                        const SizedBox(height: 7),
                        Row(
                          children: [
                            Expanded(
                              child: _FormatTile(
                                selected: _timerSeconds == 5,
                                icon: Icons.bolt_rounded,
                                title: '5 Seconds',
                                desc: 'Fast Blitz Auction',
                                accent: const Color(0xFFDC2626),
                                softBg: const Color(0xFFFEF2F2),
                                onTap: () => setState(() => _timerSeconds = 5),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _FormatTile(
                                selected: _timerSeconds == 10,
                                icon: Icons.timer_rounded,
                                title: '10 Seconds',
                                desc: 'Standard Live Pace',
                                accent: _navy,
                                softBg: const Color(0xFFEEF2FF),
                                onTap: () => setState(() => _timerSeconds = 10),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 14),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              _canBeFree
                                  ? 'Entry Fee (0 = Players Join FREE)'
                                  : 'Entry Fee (Min $_minEntryFee Coins)',
                              style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _muted),
                            ),
                            Text(
                              AppConfig.isAdmin
                                  ? 'Admin Room'
                                  : _mode == 'MEGA'
                                      ? 'FREE Mega'
                                      : 'Wallet: ${AppConfig.coins}',
                              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: _canBeFree ? _emerald : _navy),
                            ),
                          ],
                        ),
                        const SizedBox(height: 7),
                        Wrap(
                          spacing: 7,
                          runSpacing: 6,
                          children: (_canBeFree ? [0, 10, 20, 50, 100, 200, 500] : [10, 20, 50, 100, 200, 500])
                              .where((v) => v >= _minEntryFee)
                              .map((v) {
                            final isFree = v == 0;
                            final active = _selectedEntryFee == v && _entryFeeCtrl.text.trim() == '$v';
                            return ChoiceChip(
                              label: Text(
                                isFree ? 'FREE' : '$v',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w900,
                                  color: isFree && active ? Colors.white : (active ? _navyDark : _ink),
                                ),
                              ),
                              selected: active,
                              selectedColor: isFree ? _emerald : _gold.withOpacity(0.35),
                              onSelected: (_) => setState(() => _entryFeeCtrl.text = '$v'),
                            );
                          }).toList(),
                        ),
                        const SizedBox(height: 9),
                        TextField(
                          controller: _entryFeeCtrl,
                          keyboardType: TextInputType.number,
                          inputFormatters: [
                            FilteringTextInputFormatter.digitsOnly,
                            LengthLimitingTextInputFormatter(5),
                          ],
                          style: const TextStyle(color: _ink, fontSize: 14.5, fontWeight: FontWeight.w900),
                          decoration: _lightInput(
                            label: _canBeFree ? 'Room Entry Fee (0 = FREE)' : 'Custom Room Entry Fee (Coins)',
                            hint: _canBeFree ? '0 for Free Join, or enter coins' : 'Enter $_minEntryFee or more',
                            icon: Icons.monetization_on_rounded,
                          ),
                        ),
                      ],
                    ),
                  ),

                  // 3. Custom Tournament Setup (ONLY shown in Local / Custom mode)
                  if (isCustom) ...[
                    const SizedBox(height: 14),
                    _SectionCard(
                      icon: Icons.person_add_alt_1_rounded,
                      iconBg: const Color(0xFFFFF1F2),
                      iconColor: const Color(0xFFE11D48),
                      title: 'Custom Tournament Setup',
                      subtitle: 'Format: Name, Role (BAT/BOWL/AR/WK), Base Price',
                      trailingBadge: customCount > 0 ? '$customCount Added' : 'Optional',
                      child: Column(
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: TextField(
                                  controller: _customPurseCtrl,
                                  keyboardType: TextInputType.number,
                                  style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800),
                                  decoration: _lightInput(label: 'Points Purse', icon: Icons.stars_rounded),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: TextField(
                                  controller: _customIncCtrl,
                                  keyboardType: TextInputType.number,
                                  style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800),
                                  decoration: _lightInput(label: 'Bid Step', icon: Icons.trending_up_rounded),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _customPlayersCtrl,
                            maxLines: 4,
                            style: const TextStyle(color: _ink, fontSize: 13, fontWeight: FontWeight.w600),
                            decoration: _lightInput(
                              label: 'Custom Players (one per line)',
                              hint: 'Ravi, BAT, 200\nSuresh, BOWL, 150\nKiran, AR, 300',
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),

                  // Compact Public Room Toggle Strip (Zero extra big card!)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: _border),
                      boxShadow: [
                        BoxShadow(color: _navyDark.withOpacity(0.03), blurRadius: 10, offset: const Offset(0, 3)),
                      ],
                    ),
                    child: Column(
                      children: [
                        _ToggleRow(
                          icon: Icons.public_rounded,
                          iconBg: const Color(0xFFE0F2FE),
                          iconColor: const Color(0xFF0284C7),
                          title: 'Public Live Room',
                          subtitle: 'Real members only • No AI bots',
                          value: _isPublic,
                          onChanged: (v) => setState(() => _isPublic = v),
                        ),
                        if (AppConfig.isAdmin) ...[
                          const Divider(height: 14, color: _border),
                          _ToggleRow(
                            icon: Icons.headset_mic_rounded,
                            iconBg: const Color(0xFFECFDF5),
                            iconColor: const Color(0xFF059669),
                            title: 'Live Voice Call (Admin Only)',
                            subtitle: 'Real-time open mic via Agora RTC',
                            value: _liveVoiceEnabled,
                            onChanged: (v) => setState(() => _liveVoiceEnabled = v),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Sticky Clean Bottom Action Bar (wrapped in SafeArea!)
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
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            '${IplPreset.modeById(_mode).label}  •  Entry: ${_selectedEntryFee == 0 ? 'FREE' : '$_selectedEntryFee Coins'}  •  ${timerVal}s Timer',
                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: _muted),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      SizedBox(
                        width: double.infinity,
                        height: 52,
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
                                blurRadius: 12,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: ElevatedButton.icon(
                            onPressed: _creating ? null : _submit,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.transparent,
                              shadowColor: Colors.transparent,
                              foregroundColor: Colors.white,
                              disabledBackgroundColor: Colors.transparent,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                            ),
                            icon: _creating
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(strokeWidth: 2.2, color: _gold),
                                  )
                                : const Icon(Icons.rocket_launch_rounded, color: _gold, size: 20),
                            label: Text(
                              _creating ? 'CREATING AUCTION ROOM...' : 'CREATE AUCTION ROOM',
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.7,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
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

class _MiniMetric extends StatelessWidget {
  final String label;
  final String value;
  final Color valueColor;

  const _MiniMetric({required this.label, required this.value, this.valueColor = Colors.white});

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(value, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: valueColor)),
        const SizedBox(height: 1),
        Text(label, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: Color(0xFFCBD5E1), letterSpacing: 0.6)),
      ],
    );
  }
}

class _SectionCard extends StatelessWidget {
  final IconData icon;
  final Color iconBg;
  final Color iconColor;
  final String title;
  final String subtitle;
  final String? trailingBadge;
  final Widget child;

  const _SectionCard({
    required this.icon,
    required this.iconBg,
    required this.iconColor,
    required this.title,
    required this.subtitle,
    required this.child,
    this.trailingBadge,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withOpacity(0.04),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: iconBg,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(icon, size: 18, color: iconColor),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
                    Text(subtitle, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Color(0xFF64748B))),
                  ],
                ),
              ),
              if (trailingBadge != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: const Color(0xFFFCD34D)),
                  ),
                  child: Text(
                    trailingBadge!,
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF92400E)),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 14),
          child,
        ],
      ),
    );
  }
}

class _FormatTile extends StatelessWidget {
  final bool selected;
  final IconData icon;
  final String title;
  final String desc;
  final Color accent;
  final Color softBg;
  final VoidCallback onTap;

  const _FormatTile({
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
                Icon(icon, size: 22, color: selected ? accent : const Color(0xFF94A3B8)),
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
                fontSize: 12.5,
                fontWeight: FontWeight.w900,
                color: selected ? const Color(0xFF0F172A) : const Color(0xFF475569),
              ),
            ),
            const SizedBox(height: 2),
            Text(
              desc,
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: Color(0xFF64748B)),
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickChip extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _QuickChip({required this.label, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(999),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: active ? const Color(0xFF0E2666) : const Color(0xFFF1F5F9),
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: active ? const Color(0xFF0E2666) : const Color(0xFFE2E8F0)),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: active ? const Color(0xFFFDE68A) : const Color(0xFF334155),
          ),
        ),
      ),
    );
  }
}

class _ToggleRow extends StatelessWidget {
  final IconData icon;
  final Color iconBg;
  final Color iconColor;
  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool> onChanged;

  const _ToggleRow({
    required this.icon,
    required this.iconBg,
    required this.iconColor,
    required this.title,
    required this.subtitle,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () => onChanged(!value),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(10)),
            child: Icon(icon, size: 18, color: iconColor),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: Color(0xFF0F172A))),
                Text(subtitle, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: Color(0xFF64748B))),
              ],
            ),
          ),
          Switch(
            value: value,
            activeColor: Colors.white,
            activeTrackColor: const Color(0xFF0E2666),
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }
}
