import 'package:flutter/material.dart';
import '../data/ipl_preset.dart';
import '../models/auction_models.dart';
import '../utils/formatters.dart';
import '../widgets/team_logo_badge.dart';
import 'auction_room_screen.dart';

class SoloSetupScreen extends StatefulWidget {
  const SoloSetupScreen({super.key});

  @override
  State<SoloSetupScreen> createState() => _SoloSetupScreenState();
}

class _SoloSetupScreenState extends State<SoloSetupScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  late final List<AuctionModePreset> _soloModes;
  late final List<AuctionTeam> _teams;
  String _selectedMode = 'MEGA';
  String _selectedTeamId = 'csk';

  @override
  void initState() {
    super.initState();
    _soloModes = IplPreset.modes.where((m) => m.id != 'CUSTOM').toList();
    _teams = IplPreset.buildTeams();
  }

  void _startSolo() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(
        builder: (_) => AuctionRoomScreen.solo(
          userTeamId: _selectedTeamId,
          mode: _selectedMode,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final preset = IplPreset.modeById(_selectedMode);
    final selectedTeam = _teams.firstWhere(
      (t) => t.id == _selectedTeamId,
      orElse: () => _teams.first,
    );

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
              gradient: const LinearGradient(colors: [_navyDark, _navy]),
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
                      child: const Icon(Icons.smart_toy_rounded, color: _gold, size: 22),
                    ),
                    const SizedBox(width: 14),
                    const Expanded(
                      child: Text(
                        'Solo vs 9 AI Bots',
                        style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900, letterSpacing: 0.3),
                      ),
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
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
                children: [
                  // 1. Format Selector Card (2x2 Grid)
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(22),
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
                        const Text('Select Auction Format', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: _ink)),
                        const SizedBox(height: 12),
                        GridView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: _soloModes.length,
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            crossAxisSpacing: 10,
                            mainAxisSpacing: 10,
                            childAspectRatio: 2.05,
                          ),
                          itemBuilder: (_, idx) {
                            final m = _soloModes[idx];
                            final active = _selectedMode == m.id;
                            final accent = m.id == 'MINI'
                                ? const Color(0xFF2563EB)
                                : m.id == 'CLASSIC_11'
                                    ? const Color(0xFF7C3AED)
                                    : m.id == 'SPRINT_5'
                                        ? const Color(0xFFDC2626)
                                        : const Color(0xFFD97706);
                            final bg = m.id == 'MINI'
                                ? const Color(0xFFEFF6FF)
                                : m.id == 'CLASSIC_11'
                                    ? const Color(0xFFF5F3FF)
                                    : m.id == 'SPRINT_5'
                                        ? const Color(0xFFFEF2F2)
                                        : const Color(0xFFFFFBEB);
                            return InkWell(
                              borderRadius: BorderRadius.circular(16),
                              onTap: () => setState(() => _selectedMode = m.id),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 160),
                                padding: const EdgeInsets.all(11),
                                decoration: BoxDecoration(
                                  color: active ? bg : const Color(0xFFF8FAFC),
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: active ? accent : _border,
                                    width: active ? 2 : 1.2,
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text(
                                          m.label,
                                          style: TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: active ? _ink : const Color(0xFF475569)),
                                        ),
                                        if (active)
                                          Container(
                                            padding: const EdgeInsets.all(2),
                                            decoration: BoxDecoration(color: accent, shape: BoxShape.circle),
                                            child: const Icon(Icons.check_rounded, size: 11, color: Colors.white),
                                          ),
                                      ],
                                    ),
                                    const SizedBox(height: 3),
                                    Text(m.shortDesc, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: _muted)),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),

                  // 2. Franchise Picker Card with Real Original Logos!
                  const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 2),
                    child: Text('Pick Your Franchise', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: _ink)),
                  ),
                  const SizedBox(height: 10),
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: _teams.length,
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 12,
                      childAspectRatio: 1.06,
                    ),
                    itemBuilder: (_, idx) {
                      final t = _teams[idx];
                      final selected = _selectedTeamId == t.id;
                      final accent = AuctionFormatters.hexToColor(t.color);
                      return InkWell(
                        borderRadius: BorderRadius.circular(22),
                        onTap: () => setState(() => _selectedTeamId = t.id),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                accent.withOpacity(selected ? 0.2 : 0.12),
                                Colors.white,
                                accent.withOpacity(0.06),
                              ],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(22),
                            border: Border.all(
                              color: selected ? accent : accent.withOpacity(0.28),
                              width: selected ? 2.6 : 1.3,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: selected ? accent.withOpacity(0.26) : _ink.withOpacity(0.05),
                                blurRadius: selected ? 16 : 10,
                                offset: const Offset(0, 5),
                              ),
                            ],
                          ),
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(20),
                            child: Stack(
                              children: [
                                Positioned(
                                  top: 0,
                                  left: 0,
                                  right: 0,
                                  child: Container(height: 5, color: accent),
                                ),
                                Positioned(
                                  right: -6,
                                  bottom: -10,
                                  child: Text(
                                    t.code,
                                    style: TextStyle(
                                      fontSize: 44,
                                      fontWeight: FontWeight.w900,
                                      color: accent.withOpacity(0.07),
                                      letterSpacing: 1,
                                    ),
                                  ),
                                ),
                                Padding(
                                  padding: const EdgeInsets.fromLTRB(12, 14, 12, 10),
                                  child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Expanded(
                                        child: TeamLogoBadge(
                                          code: t.code,
                                          hexColor: t.color,
                                          textHexColor: t.textColor,
                                          width: double.infinity,
                                          height: double.infinity,
                                          padding: const EdgeInsets.all(6),
                                          roundedCard: true,
                                        ),
                                      ),
                                      const SizedBox(height: 8),
                                      Text(t.code, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink, letterSpacing: 0.4)),
                                      Text(
                                        t.name,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        textAlign: TextAlign.center,
                                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: _muted),
                                      ),
                                    ],
                                  ),
                                ),
                                if (selected)
                                  Positioned(
                                    top: 10,
                                    right: 10,
                                    child: Container(
                                      padding: const EdgeInsets.all(4),
                                      decoration: BoxDecoration(
                                        color: accent,
                                        shape: BoxShape.circle,
                                        border: Border.all(color: Colors.white, width: 1.5),
                                      ),
                                      child: Icon(
                                        Icons.check_rounded,
                                        size: 13,
                                        color: AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),

            // Sticky Bottom CTA wrapped in SafeArea!
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                border: const Border(top: BorderSide(color: _border)),
                boxShadow: [
                  BoxShadow(
                    color: _navyDark.withOpacity(0.08),
                    blurRadius: 16,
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
                      Text(
                        '${selectedTeam.code}  •  ${preset.label}  •  ${preset.shortDesc}',
                        style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _muted),
                      ),
                      const SizedBox(height: 8),
                      SizedBox(
                        width: double.infinity,
                        height: 54,
                        child: FilledButton.icon(
                          onPressed: _startSolo,
                          style: FilledButton.styleFrom(
                            backgroundColor: _emerald,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                          ),
                          icon: const Icon(Icons.play_arrow_rounded, size: 24),
                          label: Text(
                            'START WITH ${selectedTeam.code}',
                            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, letterSpacing: 0.6),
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
