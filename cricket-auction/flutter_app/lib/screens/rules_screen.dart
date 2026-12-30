import 'package:flutter/material.dart';
import '../config/app_fonts.dart';

class RulesScreen extends StatelessWidget {
  final bool embedded;
  const RulesScreen({super.key, this.embedded = false});

  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _navySoft = Color(0xFF153482);
  static const _ink = Color(0xFF0F172A);
  static const _inkSoft = Color(0xFF334155);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _borderStrong = Color(0xFFCBD5E1);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);
  static const _blue = Color(0xFF2563EB);
  static const _amber = Color(0xFFD97706);
  static const _purple = Color(0xFF7C3AED);
  static const _orange = Color(0xFFEA580C);

  Widget _buildBody() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 34),
      children: [
        // Hero Banner + 4 Quick Stat Boxes
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [_navyDark, _navySoft],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: _gold.withOpacity(0.6), width: 1.3),
            boxShadow: [
              BoxShadow(
                color: _navyDark.withOpacity(0.18),
                blurRadius: 16,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Column(
            children: [
              Row(
                children: [
                  Container(
                    width: 46,
                    height: 46,
                    decoration: BoxDecoration(
                      color: _gold.withOpacity(0.18),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: _gold, width: 1.3),
                    ),
                    child: const Icon(Icons.menu_book_rounded, color: _gold, size: 24),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Official IPL Auction Rulebook',
                          style: AppFonts.display(size: 19, color: Colors.white),
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Clear tables & quick-read boxes for bidding, retentions, scoring & prizes.',
                          style: TextStyle(
                            fontSize: 12.2,
                            color: Color(0xFFE2E8F0),
                            fontWeight: FontWeight.w600,
                            height: 1.32,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              const Row(
                children: [
                  Expanded(child: _HeroStatBox(value: '212', label: 'ACTIVE STARS', color: _gold)),
                  SizedBox(width: 7),
                  Expanded(child: _HeroStatBox(value: '3', label: 'FIXED RETAIN', color: Color(0xFF38BDF8))),
                  SizedBox(width: 7),
                  Expanded(child: _HeroStatBox(value: '0%', label: 'COMMISSION', color: Color(0xFF34D399))),
                  SizedBox(width: 7),
                  Expanded(child: _HeroStatBox(value: 'R2+', label: 'AUTO UNSOLD', color: Color(0xFFFBBF24))),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 01. Formats & Squad Limits Table
        _SectionBox(
          number: '01',
          icon: Icons.emoji_events_rounded,
          accent: _blue,
          title: 'Formats & Squad Limits',
          subtitle: 'Compare purse, fixed retentions, squad size and overseas player limits.',
          child: _GridTableCard(
            child: Table(
              columnWidths: const {
                0: FlexColumnWidth(2.7),
                1: FlexColumnWidth(1.75),
                2: FlexColumnWidth(1.75),
                3: FlexColumnWidth(1.8),
              },
              defaultVerticalAlignment: TableCellVerticalAlignment.middle,
              border: const TableBorder(
                horizontalInside: BorderSide(color: _border, width: 1),
                verticalInside: BorderSide(color: _border, width: 1),
              ),
              children: [
                _tableHeaderRow(const ['FORMAT', 'PURSE', 'SQUAD', 'MAX OS']),
                _formatTableRow(
                  mode: 'IPL Mega',
                  tag: '3 Retained • ₹77 Cr Left',
                  purse: '₹120 Cr',
                  squad: '15–18',
                  os: '8 OS',
                  tint: false,
                ),
                _formatTableRow(
                  mode: 'Mini 2027',
                  tag: '3 Retained • ₹77 Cr Left',
                  purse: '₹120 Cr',
                  squad: '15–18',
                  os: '8 OS',
                  tint: true,
                ),
                _formatTableRow(
                  mode: '11-Classic',
                  tag: '3 Retained • ₹47 Cr Left',
                  purse: '₹90 Cr',
                  squad: '11 Exact',
                  os: '4 OS',
                  tint: false,
                ),
                _formatTableRow(
                  mode: '5-Sprint',
                  tag: '1 Captain • ₹42 Cr Left',
                  purse: '₹60 Cr',
                  squad: '5 Exact',
                  os: '2 OS',
                  tint: true,
                ),
                _formatTableRow(
                  mode: 'Local Cup',
                  tag: 'Custom',
                  purse: 'Custom',
                  squad: '6–15',
                  os: 'Custom',
                  tint: false,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // 02. Dynamic Player Pool Table
        _SectionBox(
          number: '02',
          icon: Icons.groups_rounded,
          accent: _emerald,
          title: 'Dynamic Player Pool (212 Stars)',
          subtitle: 'Pool auto-scales to room size and prioritizes top-rated active IPL 2027 players.',
          child: Column(
            children: [
              _GridTableCard(
                child: Table(
                  columnWidths: const {
                    0: FlexColumnWidth(2.2),
                    1: FlexColumnWidth(2.1),
                    2: FlexColumnWidth(1.9),
                    3: FlexColumnWidth(1.8),
                  },
                  defaultVerticalAlignment: TableCellVerticalAlignment.middle,
                  border: const TableBorder(
                    horizontalInside: BorderSide(color: _border, width: 1),
                    verticalInside: BorderSide(color: _border, width: 1),
                  ),
                  children: [
                    _tableHeaderRow(const ['TEAMS', 'MEGA / MINI', 'CLASSIC 11', 'SPRINT 5']),
                    _poolTableRow('2 Teams', '46 Players', '37', '25', tint: false),
                    _poolTableRow('4 Teams', '82 Players', '59', '35', tint: true),
                    _poolTableRow('6 Teams', '118 Players', '81', '45', tint: false),
                    _poolTableRow('8 Teams', '154 Players', '103', '55', tint: true),
                    _poolTableRow('10 Teams', '190 Players', '125', '65', tint: false),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              const _InfoStrip(
                icon: Icons.star_rounded,
                accent: _emerald,
                text: 'Top-rated stars are always picked first for smaller lobbies, then shuffled for live drama. Mega, Mini & 11-Classic retain 3 players (₹43 Cr); 5-Sprint retains the #1 main captain (₹18 Cr).',
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 03. How to Bid & Buy (2x3 Equal-Height Boxes)
        const _SectionBox(
          number: '03',
          icon: Icons.gavel_rounded,
          accent: _amber,
          title: 'How to Bid & Buy Players',
          subtitle: 'Six core auction rules that run automatically during every live lot.',
          child: Column(
            children: [
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _MiniRuleBox(
                        step: '01',
                        accent: _blue,
                        icon: Icons.flag_rounded,
                        title: 'Opening Bid',
                        highlight: '₹50 L – ₹2 Cr',
                        desc: 'First paddle starts directly at the player\'s base price.',
                      ),
                    ),
                    SizedBox(width: 9),
                    Expanded(
                      child: _MiniRuleBox(
                        step: '02',
                        accent: _amber,
                        icon: Icons.trending_up_rounded,
                        title: 'Bid Increment',
                        highlight: '+₹20 L  |  +₹25 L',
                        desc: '+₹20 L below ₹5 Cr and +₹25 L at or above ₹5 Cr.',
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(height: 9),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _MiniRuleBox(
                        step: '03',
                        accent: _purple,
                        icon: Icons.timer_rounded,
                        title: 'Timer Reset',
                        highlight: '5s / 10s Clock',
                        desc: 'Every valid bid resets the countdown clock automatically.',
                      ),
                    ),
                    SizedBox(width: 9),
                    Expanded(
                      child: _MiniRuleBox(
                        step: '04',
                        accent: _emerald,
                        icon: Icons.savings_rounded,
                        title: 'Min Reserve',
                        highlight: '₹50 L / Slot',
                        desc: 'Locked for every remaining slot so you finish min squad.',
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(height: 9),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _MiniRuleBox(
                        step: '05',
                        accent: _orange,
                        icon: Icons.public_rounded,
                        title: 'Overseas Cap',
                        highlight: '8 / 4 / 2 OS',
                        desc: 'After hitting OS limit, only Indian players stay eligible.',
                      ),
                    ),
                    SizedBox(width: 9),
                    Expanded(
                      child: _MiniRuleBox(
                        step: '06',
                        accent: _navy,
                        icon: Icons.replay_rounded,
                        title: 'Auto Unsold R2+',
                        highlight: 'PASS & Re-Run',
                        desc: 'Unsold players automatically return in Accelerated Round 2+.',
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 04. Winner Points & Blind Mode Table
        _SectionBox(
          number: '04',
          icon: Icons.leaderboard_rounded,
          accent: _purple,
          title: 'Winner Points Formula',
          subtitle: 'Every squad is scored live on 4 transparent factors:',
          child: Column(
            children: [
              // Visual Stacked Weight Bar
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: const SizedBox(
                  height: 14,
                  child: Row(
                    children: [
                      Expanded(flex: 40, child: ColoredBox(color: _blue)),
                      Expanded(flex: 35, child: ColoredBox(color: _emerald)),
                      Expanded(flex: 15, child: ColoredBox(color: _gold)),
                      Expanded(flex: 10, child: ColoredBox(color: _purple)),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 6),
              const Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  _BarLegend(color: _blue, text: 'Stats 40%'),
                  _BarLegend(color: _emerald, text: 'Balance 35%'),
                  _BarLegend(color: _amber, text: 'Value 15%'),
                  _BarLegend(color: _purple, text: 'Chem 10%'),
                ],
              ),
              const SizedBox(height: 10),
              _GridTableCard(
                child: Table(
                  columnWidths: const {
                    0: FlexColumnWidth(2.6),
                    1: FlexColumnWidth(1.4),
                    2: FlexColumnWidth(3.5),
                  },
                  defaultVerticalAlignment: TableCellVerticalAlignment.middle,
                  border: const TableBorder(
                    horizontalInside: BorderSide(color: _border, width: 1),
                    verticalInside: BorderSide(color: _border, width: 1),
                  ),
                  children: [
                    _tableHeaderRow(const ['FACTOR', 'WEIGHT', 'WHAT COUNTS']),
                    _formulaTableRow('Per-Match Impact', '40%', _blue, '40% per-match stats (runs/wickets, SR, econ) + 60% recent rating.', tint: false),
                    _formulaTableRow('Squad Balance', '35%', _emerald, 'WK, BAT, AR, BOWL, opener, finisher, death & spinner.', tint: true),
                    _formulaTableRow('Value for Money', '15%', _amber, 'High-impact players bought at smart prices.', tint: false),
                    _formulaTableRow('Chemistry', '10%', _purple, 'Captaincy leadership & ideal batting/bowling mix.', tint: true),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              // Leftover Purse Tie-Breaker Highlight Box
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF7ED),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFFDBA74), width: 1.2),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
                      decoration: BoxDecoration(
                        color: _orange,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'TIE-BREAK',
                        style: TextStyle(fontSize: 10.6, fontWeight: FontWeight.w900, color: Colors.white),
                      ),
                    ),
                    const SizedBox(width: 11),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Leftover Purse — Tie-Breaker Only',
                            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: _ink),
                          ),
                          SizedBox(height: 2),
                          Text(
                            'No extra points for hoarding budget! Remaining purse counts only to break equal-score ties.',
                            style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: _inkSoft, height: 1.32),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              const _InfoStrip(
                icon: Icons.balance_rounded,
                accent: _purple,
                text: 'Tie-Breaker: Qualified Squad → Total Score → Purse Left → Avg Rating. Smartest spender wins the Moneyball Master award!',
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 05. Coins, Entry Fee & Prize Payouts
        _SectionBox(
          number: '05',
          icon: Icons.monetization_on_rounded,
          accent: const Color(0xFFB45309),
          title: 'Coins, Entry Fee & Prize Payouts',
          subtitle: 'Zero commission policy with transparent winner splits and instant auto-refunds.',
          child: Column(
            children: [
              const IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _PolicyTile(
                        badge: 'FREE',
                        accent: _emerald,
                        title: 'Solo & Admin Only',
                        desc: 'Free practice & Admin-hosted rooms only.',
                      ),
                    ),
                    SizedBox(width: 9),
                    Expanded(
                      child: _PolicyTile(
                        badge: '10+ C',
                        accent: _amber,
                        title: 'Host Rooms',
                        desc: 'Minimum 10 coins entry forms prize pool.',
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              const IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _PolicyTile(
                        badge: '0% FEE',
                        accent: _emerald,
                        title: 'No Commission',
                        desc: '100% of prize pool goes to winners.',
                      ),
                    ),
                    SizedBox(width: 9),
                    Expanded(
                      child: _PolicyTile(
                        badge: 'P2P',
                        accent: _blue,
                        title: 'Wallet Transfer',
                        desc: 'Send coins to friends using mobile + PIN.',
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              // Prize Payout Split Table
              _GridTableCard(
                headerColor: const Color(0xFF92400E),
                child: Table(
                  columnWidths: const {
                    0: FlexColumnWidth(2.2),
                    1: FlexColumnWidth(1.8),
                    2: FlexColumnWidth(2.6),
                  },
                  defaultVerticalAlignment: TableCellVerticalAlignment.middle,
                  border: const TableBorder(
                    horizontalInside: BorderSide(color: Color(0xFFFDE68A), width: 1),
                    verticalInside: BorderSide(color: Color(0xFFFDE68A), width: 1),
                  ),
                  children: [
                    _tableHeaderRow(
                      const ['ROOM SIZE', '#1 CHAMPION', 'RUNNER-UP SPLIT'],
                      bg: const Color(0xFF92400E),
                    ),
                    _payoutTableRow('2–4 Teams', '100%', 'Winner Takes All', tint: false),
                    _payoutTableRow('5–6 Teams', '70%', '#2: 30%', tint: true),
                    _payoutTableRow('7–10 Teams', '50%', '#2: 30%  •  #3: 20%', tint: false),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              const _InfoStrip(
                icon: Icons.verified_user_rounded,
                accent: _emerald,
                text: 'Only squads meeting min size qualify for prizes. Cancelled rooms or 0 qualified squads receive a 100% auto-refund.',
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 06. Live Room Features (2x2 Feature Grid)
        const _SectionBox(
          number: '06',
          icon: Icons.record_voice_over_rounded,
          accent: _navy,
          title: 'Live Room Features',
          subtitle: 'Built-in stadium audio, voice calls and post-auction trading tools.',
          child: Column(
            children: [
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _FeatureBox(
                        icon: Icons.headset_mic_rounded,
                        accent: _emerald,
                        title: 'Admin Live Voice',
                        tag: 'AGORA HD',
                        desc: 'Direct live audio call inside Admin-hosted auction rooms.',
                      ),
                    ),
                    SizedBox(width: 9),
                    Expanded(
                      child: _FeatureBox(
                        icon: Icons.mic_rounded,
                        accent: _blue,
                        title: 'Chat Voice Notes',
                        tag: 'MAX 12s',
                        desc: 'Hold the mic button inside Chat for instant audio clips.',
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(height: 9),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _FeatureBox(
                        icon: Icons.campaign_rounded,
                        accent: _amber,
                        title: 'Caller & Anthems',
                        tag: 'AUTO SFX',
                        desc: 'Neural voice calls bids & team songs play on SOLD.',
                      ),
                    ),
                    SizedBox(width: 9),
                    Expanded(
                      child: _FeatureBox(
                        icon: Icons.swap_horiz_rounded,
                        accent: _purple,
                        title: 'Trade Window',
                        tag: 'POST-BID',
                        desc: 'Swap players or balance purses after bidding ends.',
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  static TableRow _tableHeaderRow(List<String> labels, {Color bg = _navyDark}) {
    return TableRow(
      decoration: BoxDecoration(
        color: bg,
        border: const Border(bottom: BorderSide(color: _gold, width: 2.2)),
      ),
      children: labels
          .map(
            (text) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 13.5),
              child: Text(
                text,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 10.6,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  letterSpacing: 0.55,
                ),
              ),
            ),
          )
          .toList(),
    );
  }

  static TableRow _formatTableRow({
    required String mode,
    required String tag,
    required String purse,
    required String squad,
    required String os,
    required bool tint,
  }) {
    return TableRow(
      decoration: BoxDecoration(color: tint ? const Color(0xFFF6F9FF) : Colors.white),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(mode, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: _ink, height: 1.15)),
              const SizedBox(height: 2.5),
              Text(tag, style: const TextStyle(fontSize: 10.4, fontWeight: FontWeight.w700, color: _muted, height: 1.2)),
            ],
          ),
        ),
        _centerCell(purse, color: _navy, bg: const Color(0xFFEEF2FF)),
        _centerCell(squad, color: _emerald, bg: const Color(0xFFECFDF5)),
        _centerCell(os, color: _inkSoft),
      ],
    );
  }

  static TableRow _poolTableRow(
    String teams,
    String mega,
    String classic,
    String sprint, {
    required bool tint,
  }) {
    return TableRow(
      decoration: BoxDecoration(color: tint ? const Color(0xFFF6F9FF) : Colors.white),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
          child: Text(teams, style: const TextStyle(fontSize: 12.8, fontWeight: FontWeight.w800, color: _ink)),
        ),
        _centerCell(mega, color: _navy, bg: const Color(0xFFEEF2FF)),
        _centerCell(classic, color: _emerald),
        _centerCell(sprint, color: _inkSoft),
      ],
    );
  }

  static TableRow _formulaTableRow(
    String factor,
    String weight,
    Color accent,
    String details, {
    required bool tint,
  }) {
    return TableRow(
      decoration: BoxDecoration(color: tint ? const Color(0xFFF6F9FF) : Colors.white),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 14),
          child: Row(
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: BoxDecoration(color: accent, borderRadius: BorderRadius.circular(2.5)),
              ),
              const SizedBox(width: 7),
              Expanded(
                child: Text(
                  factor,
                  style: const TextStyle(fontSize: 12.2, fontWeight: FontWeight.w900, color: _ink, height: 1.25),
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 12),
          child: Center(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 5),
              decoration: BoxDecoration(
                color: accent.withOpacity(0.13),
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: accent.withOpacity(0.32)),
              ),
              child: Text(
                weight,
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: accent),
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 12),
          child: Text(
            details,
            style: const TextStyle(fontSize: 11.4, fontWeight: FontWeight.w600, color: _inkSoft, height: 1.32),
          ),
        ),
      ],
    );
  }

  static TableRow _payoutTableRow(
    String roomSize,
    String first,
    String others, {
    required bool tint,
  }) {
    return TableRow(
      decoration: BoxDecoration(color: tint ? const Color(0xFFFEF3C7).withOpacity(0.55) : const Color(0xFFFFFBEB)),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
          child: Text(
            roomSize,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 12.6, fontWeight: FontWeight.w800, color: Color(0xFF78350F)),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 12),
          child: Center(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5.5),
              decoration: BoxDecoration(
                color: const Color(0xFFD97706),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                first,
                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: Colors.white),
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
          child: Text(
            others,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 11.8, fontWeight: FontWeight.w800, color: _ink),
          ),
        ),
      ],
    );
  }

  static Widget _centerCell(String text, {required Color color, Color? bg}) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 11),
      child: Center(
        child: bg == null
            ? Text(
                text,
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: color),
              )
            : Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                decoration: BoxDecoration(
                  color: bg,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  text,
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 11.4, fontWeight: FontWeight.w900, color: color),
                ),
              ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (embedded) return _buildBody();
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
                    const Expanded(
                      child: Text(
                        'Auction Rules',
                        style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: SafeArea(bottom: true, top: false, child: _buildBody()),
      ),
    );
  }
}

class _HeroStatBox extends StatelessWidget {
  final String value;
  final String label;
  final Color color;
  const _HeroStatBox({required this.value, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.09),
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: Colors.white.withOpacity(0.18)),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: color, height: 1.1),
          ),
          const SizedBox(height: 3.5),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 8.2,
              fontWeight: FontWeight.w800,
              color: Color(0xFFE2E8F0),
              letterSpacing: 0.25,
            ),
          ),
        ],
      ),
    );
  }
}

class _SectionBox extends StatelessWidget {
  final String number;
  final IconData icon;
  final Color accent;
  final String title;
  final String subtitle;
  final Widget child;
  const _SectionBox({
    required this.number,
    required this.icon,
    required this.accent,
    required this.title,
    required this.subtitle,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: RulesScreen._borderStrong.withOpacity(0.75)),
        boxShadow: [
          BoxShadow(
            color: RulesScreen._navyDark.withOpacity(0.05),
            blurRadius: 14,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.13),
                  borderRadius: BorderRadius.circular(13),
                  border: Border.all(color: accent.withOpacity(0.32)),
                ),
                child: Icon(icon, color: accent, size: 22),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 16.5,
                        fontWeight: FontWeight.w900,
                        color: RulesScreen._ink,
                        height: 1.15,
                      ),
                    ),
                    const SizedBox(height: 2.5),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: RulesScreen._muted,
                        height: 1.28,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4.5),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Text(
                  number,
                  style: TextStyle(fontSize: 11.2, fontWeight: FontWeight.w900, color: accent),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}

class _GridTableCard extends StatelessWidget {
  final Widget child;
  final Color? headerColor;
  const _GridTableCard({required this.child, this.headerColor});

  @override
  Widget build(BuildContext context) {
    final borderColor = headerColor != null ? const Color(0xFFFCD34D) : RulesScreen._borderStrong;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: borderColor, width: 1.1),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12.8),
        child: child,
      ),
    );
  }
}

class _MiniRuleBox extends StatelessWidget {
  final String step;
  final Color accent;
  final IconData icon;
  final String title;
  final String highlight;
  final String desc;
  const _MiniRuleBox({
    required this.step,
    required this.accent,
    required this.icon,
    required this.title,
    required this.highlight,
    required this.desc,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(15),
        border: Border.all(color: RulesScreen._borderStrong.withOpacity(0.85)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6.5),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.14),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Icon(icon, size: 17, color: accent),
              ),
              const Spacer(),
              Text(
                step,
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: accent.withOpacity(0.85)),
              ),
            ],
          ),
          const SizedBox(height: 9),
          Text(
            title,
            style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: RulesScreen._ink),
          ),
          const SizedBox(height: 4.5),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7.5, vertical: 3.5),
            decoration: BoxDecoration(
              color: accent.withOpacity(0.12),
              borderRadius: BorderRadius.circular(7),
            ),
            child: Text(
              highlight,
              style: TextStyle(fontSize: 10.6, fontWeight: FontWeight.w900, color: accent),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            desc,
            style: const TextStyle(fontSize: 11.4, fontWeight: FontWeight.w600, color: RulesScreen._muted, height: 1.32),
          ),
        ],
      ),
    );
  }
}

class _BarLegend extends StatelessWidget {
  final Color color;
  final String text;
  const _BarLegend({required this.color, required this.text});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2.5)),
        ),
        const SizedBox(width: 4),
        Text(
          text,
          style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: RulesScreen._inkSoft),
        ),
      ],
    );
  }
}

class _PolicyTile extends StatelessWidget {
  final String badge;
  final Color accent;
  final String title;
  final String desc;
  const _PolicyTile({
    required this.badge,
    required this.accent,
    required this.title,
    required this.desc,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: accent.withOpacity(0.06),
        borderRadius: BorderRadius.circular(15),
        border: Border.all(color: accent.withOpacity(0.32)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
            decoration: BoxDecoration(
              color: accent,
              borderRadius: BorderRadius.circular(7),
            ),
            child: Text(
              badge,
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: 0.25),
            ),
          ),
          const SizedBox(height: 8),
          Text(title, style: const TextStyle(fontSize: 13.2, fontWeight: FontWeight.w900, color: RulesScreen._ink)),
          const SizedBox(height: 3),
          Text(
            desc,
            style: const TextStyle(fontSize: 11.4, fontWeight: FontWeight.w600, color: RulesScreen._inkSoft, height: 1.3),
          ),
        ],
      ),
    );
  }
}

class _FeatureBox extends StatelessWidget {
  final IconData icon;
  final Color accent;
  final String title;
  final String tag;
  final String desc;
  const _FeatureBox({
    required this.icon,
    required this.accent,
    required this.title,
    required this.tag,
    required this.desc,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(15),
        border: Border.all(color: RulesScreen._borderStrong.withOpacity(0.85)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(7),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.14),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, size: 19, color: accent),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6.5, vertical: 3),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  tag,
                  style: TextStyle(fontSize: 9.2, fontWeight: FontWeight.w900, color: accent),
                ),
              ),
            ],
          ),
          const SizedBox(height: 9),
          Text(title, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: RulesScreen._ink)),
          const SizedBox(height: 3.5),
          Text(
            desc,
            style: const TextStyle(fontSize: 11.4, fontWeight: FontWeight.w600, color: RulesScreen._muted, height: 1.32),
          ),
        ],
      ),
    );
  }
}

class _InfoStrip extends StatelessWidget {
  final IconData icon;
  final Color accent;
  final String text;
  const _InfoStrip({required this.icon, required this.accent, required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10.5),
      decoration: BoxDecoration(
        color: accent.withOpacity(0.07),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: accent.withOpacity(0.26)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 17, color: accent),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(fontSize: 11.6, color: RulesScreen._inkSoft, fontWeight: FontWeight.w600, height: 1.35),
            ),
          ),
        ],
      ),
    );
  }
}
