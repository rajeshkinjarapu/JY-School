import 'package:flutter/material.dart';
import '../config/app_fonts.dart';

class RulesScreen extends StatelessWidget {
  final bool embedded;
  const RulesScreen({super.key, this.embedded = false});

  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  Widget _buildBody() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
      children: [
        // Top Intro Banner
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [_navyDark, Color(0xFF153482)], begin: Alignment.topLeft, end: Alignment.bottomRight),
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: _gold.withOpacity(0.55), width: 1.3),
            boxShadow: [BoxShadow(color: _navyDark.withOpacity(0.16), blurRadius: 16, offset: const Offset(0, 6))],
          ),
          child: Row(
            children: [
              Container(
                width: 50,
                height: 50,
                decoration: BoxDecoration(
                  color: _gold.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(15),
                  border: Border.all(color: _gold, width: 1.3),
                ),
                child: const Icon(Icons.menu_book_rounded, color: _gold, size: 26),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Official Auction Rulebook', style: AppFonts.display(size: 18, color: Colors.white)),
                    const SizedBox(height: 3),
                    const Text(
                      'How to bid, squad limits, points system, purse bonus & coin payouts.',
                      style: TextStyle(fontSize: 11.5, color: Color(0xFFCBD5E1), fontWeight: FontWeight.w600, height: 1.3),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 1. Formats & Squad Sizes
        _RuleCard(
          icon: Icons.emoji_events_rounded,
          accent: const Color(0xFF2563EB),
          title: '1. Formats & Squad Limits',
          child: Column(
            children: const [
              _FormatRow(mode: 'IPL Mega', purse: '₹120 Cr', squad: '15–18', os: 'Max 8 OS'),
              _FormatRow(mode: 'Mini 2027', purse: '₹130 Cr', squad: '15–18', os: 'Max 8 OS • Retentions'),
              _FormatRow(mode: '11-Classic', purse: '₹90 Cr', squad: '11 Exact', os: 'Max 4 OS'),
              _FormatRow(mode: '5-Sprint', purse: '₹60 Cr', squad: '5 Exact', os: 'Max 2 OS'),
              _FormatRow(mode: 'Local Cup', purse: 'Custom', squad: '6–15', os: 'Custom Points', isLast: true),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // 2. Dynamic Player Pool Scaling
        _RuleCard(
          icon: Icons.groups_rounded,
          accent: _emerald,
          title: '2. Dynamic Player Pool (200 Players)',
          subtitle: 'Pool auto-scales to match joined teams so every franchise can finish its squad cleanly.',
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Row(
                  children: [
                    Expanded(flex: 2, child: Text('TEAMS', style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: _muted))),
                    Expanded(flex: 2, child: Text('MEGA / MINI', textAlign: TextAlign.center, style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: _muted))),
                    Expanded(flex: 2, child: Text('CLASSIC 11', textAlign: TextAlign.center, style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: _muted))),
                    Expanded(flex: 2, child: Text('SPRINT 5', textAlign: TextAlign.right, style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: _muted))),
                  ],
                ),
              ),
              const SizedBox(height: 4),
              const _PoolTableRow(teams: '2 Teams', mega: '46', classic: '37', sprint: '25'),
              const _PoolTableRow(teams: '4 Teams', mega: '82', classic: '59', sprint: '35'),
              const _PoolTableRow(teams: '6 Teams', mega: '118', classic: '81', sprint: '45'),
              const _PoolTableRow(teams: '8 Teams', mega: '154', classic: '103', sprint: '55'),
              const _PoolTableRow(teams: '10 Teams', mega: '190', classic: '125', sprint: '65', isLast: true),
              const SizedBox(height: 8),
              const _InfoNote(
                text: 'Every auction uses 100% Full Random Shuffle while always preserving Marquee stars and Mini 2027 retained players.',
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // 3. How to Bid & Buy Players
        const _RuleCard(
          icon: Icons.gavel_rounded,
          accent: Color(0xFFD97706),
          title: '3. How to Bid & Buy Players',
          child: Column(
            children: [
              _BulletItem(step: '1', title: 'Opening Bid', desc: 'First bid starts at the player\'s Base Price (₹50 L to ₹2 Cr).'),
              _BulletItem(step: '2', title: 'Official Bid Increments', desc: '+₹20 L per bid below ₹5 Cr, and +₹25 L per bid at or above ₹5 Cr.'),
              _BulletItem(step: '3', title: 'Timer Reset', desc: 'Every valid bid resets the countdown timer (5s or 10s room setting).'),
              _BulletItem(step: '4', title: 'Minimum Squad Reserve', desc: 'The app locks ₹50 L per remaining required player so you never run broke before reaching minimum squad.'),
              _BulletItem(step: '5', title: 'Overseas Quota', desc: 'Once you hit the max Overseas cap (8 / 4 / 2), you can only bid on Indian players.'),
              _BulletItem(step: '6', title: 'PASS Vote & Unsold Round', desc: 'Tap PASS if you do not want the current player. Unsold players can return in the Accelerated Unsold Round.', isLast: true),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // 4. Winner Points & Smart Purse Bonus
        _RuleCard(
          icon: Icons.leaderboard_rounded,
          accent: const Color(0xFF7C3AED),
          title: '4. Winner Points & Blind Mode',
          subtitle: 'Player ★ ratings stay hidden during live bidding. Winners are ranked fairly on 5 factors:',
          child: Column(
            children: [
              // Visual Stacked Formula Bar
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: const SizedBox(
                  height: 12,
                  child: Row(
                    children: [
                      Expanded(flex: 40, child: ColoredBox(color: Color(0xFF2563EB))),
                      Expanded(flex: 35, child: ColoredBox(color: Color(0xFF059669))),
                      Expanded(flex: 15, child: ColoredBox(color: Color(0xFFF5B700))),
                      Expanded(flex: 10, child: ColoredBox(color: Color(0xFF7C3AED))),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 10),
              const _FormulaRow(color: Color(0xFF2563EB), label: 'Real IPL Stats', pct: '40%', desc: 'Runs, wickets, SR, economy & experience'),
              const _FormulaRow(color: Color(0xFF059669), label: 'Squad Balance & Specialists', pct: '35%', desc: 'WK, BAT, AR, BOWL, opener, finisher, death & spinner'),
              const _FormulaRow(color: Color(0xFFF5B700), label: 'Value for Money', pct: '15%', desc: 'High impact players bought at smart prices'),
              const _FormulaRow(color: Color(0xFF7C3AED), label: 'Chemistry & Captaincy', pct: '10%', desc: 'Leadership & ideal batting/bowling mix'),
              const _FormulaRow(color: Color(0xFFEA580C), label: 'Smart Purse Bonus', pct: '0–+8 PTS', desc: 'Extra points for unspent purse (qualified squads only!)', isLast: true),
              const SizedBox(height: 8),
              const _InfoNote(
                text: 'Tie-Breaker: Qualified Squad → Total Score → Purse Left → Avg Rating. The smartest spender also wins the Moneyball Master award!',
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // 5. Coins, Entry Fee & Prize Payouts
        const _RuleCard(
          icon: Icons.monetization_on_rounded,
          accent: Color(0xFFB45309),
          title: '5. Coins, Entry Fee & Prize Payouts',
          child: Column(
            children: [
              _BadgeRuleRow(badge: 'FREE', badgeColor: _emerald, title: 'Solo vs Bots & Admin Rooms', desc: 'Practice solo anytime for free. Rooms hosted by Admin are free to join.'),
              _BadgeRuleRow(badge: '10+ C', badgeColor: Color(0xFFD97706), title: 'Player-Hosted Rooms', desc: 'Minimum 10 coins entry fee (host can set higher). All coins form the Prize Pool.'),
              _BadgeRuleRow(badge: '5% FEE', badgeColor: Color(0xFFDC2626), title: 'Admin Commission', desc: 'Only 5% platform fee is deducted before distributing the Net Prize Pool.'),
              _BadgeRuleRow(badge: '0% FEE', badgeColor: Color(0xFF2563EB), title: 'P2P Coin Transfers', desc: 'Send coins directly to friends by mobile number using your Wallet PIN.'),
              SizedBox(height: 8),
              _PayoutGrid(),
              SizedBox(height: 8),
              _InfoNote(
                text: 'Only teams completing the minimum squad size qualify for prizes. If a room is cancelled or 0 teams qualify, 100% entry coins auto-refund!',
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // 6. Live Room Features
        const _RuleCard(
          icon: Icons.mic_rounded,
          accent: Color(0xFF0E2666),
          title: '6. Live Room Features',
          child: Column(
            children: [
              _BulletItem(step: '•', title: 'Push-to-Talk Voice Notes', desc: 'Hold the mic button inside Chat to send up to 12-second live voice messages.'),
              _BulletItem(step: '•', title: 'Auctioneer Voice & Team Anthems', desc: 'Live Indian neural voice calls out bids, and team celebration songs play on every SOLD lot.'),
              _BulletItem(step: '•', title: 'Trade Window', desc: 'Swap players or adjust purse balances with other franchises after bidding ends.', isLast: true),
            ],
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    if (embedded) return _buildBody();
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

class _RuleCard extends StatelessWidget {
  final IconData icon;
  final Color accent;
  final String title;
  final String? subtitle;
  final Widget child;
  const _RuleCard({
    required this.icon,
    required this.accent,
    required this.title,
    this.subtitle,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [BoxShadow(color: const Color(0xFF0A1638).withOpacity(0.04), blurRadius: 14, offset: const Offset(0, 5))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(11),
                ),
                child: Icon(icon, color: accent, size: 19),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(title, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
              ),
            ],
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 8),
            Text(subtitle!, style: const TextStyle(fontSize: 11.5, color: Color(0xFF64748B), fontWeight: FontWeight.w600, height: 1.35)),
          ],
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}

class _FormatRow extends StatelessWidget {
  final String mode;
  final String purse;
  final String squad;
  final String os;
  final bool isLast;
  const _FormatRow({required this.mode, required this.purse, required this.squad, required this.os, this.isLast = false});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 9),
      decoration: BoxDecoration(border: isLast ? null : const Border(bottom: BorderSide(color: Color(0xFFE2E8F0)))),
      child: Row(
        children: [
          Expanded(
            flex: 3,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(mode, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
                Text(os, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF64748B))),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
            decoration: BoxDecoration(color: const Color(0xFFEEF2FF), borderRadius: BorderRadius.circular(8)),
            child: Text(purse, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF0E2666))),
          ),
          const SizedBox(width: 7),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
            decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(8)),
            child: Text(squad, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF059669))),
          ),
        ],
      ),
    );
  }
}

class _PoolTableRow extends StatelessWidget {
  final String teams;
  final String mega;
  final String classic;
  final String sprint;
  final bool isLast;
  const _PoolTableRow({required this.teams, required this.mega, required this.classic, required this.sprint, this.isLast = false});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(border: isLast ? null : const Border(bottom: BorderSide(color: Color(0xFFF1F5F9)))),
      child: Row(
        children: [
          Expanded(flex: 2, child: Text(teams, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)))),
          Expanded(flex: 2, child: Text('$mega Players', textAlign: TextAlign.center, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: Color(0xFF0E2666)))),
          Expanded(flex: 2, child: Text(classic, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: Color(0xFF475569)))),
          Expanded(flex: 2, child: Text(sprint, textAlign: TextAlign.right, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: Color(0xFF475569)))),
        ],
      ),
    );
  }
}

class _BulletItem extends StatelessWidget {
  final String step;
  final String title;
  final String desc;
  final bool isLast;
  const _BulletItem({required this.step, required this.title, required this.desc, this.isLast = false});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 22,
            height: 22,
            margin: const EdgeInsets.only(top: 1),
            decoration: const BoxDecoration(color: Color(0xFFEEF2FF), shape: BoxShape.circle),
            alignment: Alignment.center,
            child: Text(step, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFF0E2666))),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
                const SizedBox(height: 1.5),
                Text(desc, style: const TextStyle(fontSize: 11.5, color: Color(0xFF64748B), fontWeight: FontWeight.w600, height: 1.32)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _FormulaRow extends StatelessWidget {
  final Color color;
  final String label;
  final String pct;
  final String desc;
  final bool isLast;
  const _FormulaRow({required this.color, required this.label, required this.pct, required this.desc, this.isLast = false});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 9),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(width: 10, height: 10, margin: const EdgeInsets.only(top: 4), decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3))),
          const SizedBox(width: 9),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(label, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
                    Text(pct, style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: color)),
                  ],
                ),
                Text(desc, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B), fontWeight: FontWeight.w600)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _BadgeRuleRow extends StatelessWidget {
  final String badge;
  final Color badgeColor;
  final String title;
  final String desc;
  const _BadgeRuleRow({required this.badge, required this.badgeColor, required this.title, required this.desc});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 56,
            padding: const EdgeInsets.symmetric(vertical: 4),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: badgeColor.withOpacity(0.12),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: badgeColor.withOpacity(0.35)),
            ),
            child: Text(badge, style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: badgeColor)),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
                Text(desc, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B), fontWeight: FontWeight.w600, height: 1.3)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _PayoutGrid extends StatelessWidget {
  const _PayoutGrid();

  @override
  Widget build(BuildContext context) {
    return const Row(
      children: [
        Expanded(child: _PayoutBox(players: '2–4 Teams', split: '#1: 100%')),
        SizedBox(width: 7),
        Expanded(child: _PayoutBox(players: '5–6 Teams', split: '#1: 70% • #2: 30%')),
        SizedBox(width: 7),
        Expanded(child: _PayoutBox(players: '7–10 Teams', split: '50 / 30 / 20%')),
      ],
    );
  }
}

class _PayoutBox extends StatelessWidget {
  final String players;
  final String split;
  const _PayoutBox({required this.players, required this.split});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 9),
      decoration: BoxDecoration(
        color: const Color(0xFFFFFBEB),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFFDE68A)),
      ),
      child: Column(
        children: [
          Text(players, style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: Color(0xFF92400E))),
          const SizedBox(height: 2),
          Text(
            split,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
          ),
        ],
      ),
    );
  }
}

class _InfoNote extends StatelessWidget {
  final String text;
  const _InfoNote({required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 9),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.info_outline_rounded, size: 15, color: Color(0xFF0E2666)),
          const SizedBox(width: 7),
          Expanded(
            child: Text(text, style: const TextStyle(fontSize: 11, color: Color(0xFF475569), fontWeight: FontWeight.w600, height: 1.32)),
          ),
        ],
      ),
    );
  }
}
