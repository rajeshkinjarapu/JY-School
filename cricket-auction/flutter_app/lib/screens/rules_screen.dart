import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../config/app_fonts.dart';

class RulesScreen extends StatefulWidget {
  final bool embedded;
  const RulesScreen({super.key, this.embedded = false});

  @override
  State<RulesScreen> createState() => _RulesScreenState();
}

class _RulesScreenState extends State<RulesScreen> {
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

  // Default language is Telugu as requested; users can switch freely between Telugu & English.
  bool _isTelugu = true;

  TextTheme _activeTextTheme(BuildContext context) {
    final base = Theme.of(context).textTheme;
    return _isTelugu ? GoogleFonts.notoSansTeluguTextTheme(base) : AppFonts.buildTextTheme(base);
  }

  TextStyle _heroTitleStyle() {
    if (_isTelugu) {
      return GoogleFonts.notoSansTelugu(
        fontSize: 16.5,
        fontWeight: FontWeight.w800,
        color: Colors.white,
        height: 1.28,
      );
    }
    return AppFonts.display(size: 17.5, color: Colors.white, height: 1.2);
  }

  Widget _buildLangToggle() {
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.12),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: Colors.white.withOpacity(0.24)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _LangPill(
            label: 'తెలుగు',
            active: _isTelugu,
            isTeluguText: true,
            onTap: () {
              if (!_isTelugu) setState(() => _isTelugu = true);
            },
          ),
          _LangPill(
            label: 'EN',
            active: !_isTelugu,
            isTeluguText: false,
            onTap: () {
              if (_isTelugu) setState(() => _isTelugu = false);
            },
          ),
        ],
      ),
    );
  }

  Widget _buildBody() {
    final t = _isTelugu;

    return ListView(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 34),
      children: [
        // Hero Banner + Language Toggle + 4 Quick Stat Boxes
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
                crossAxisAlignment: CrossAxisAlignment.start,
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
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          crossAxisAlignment: CrossAxisAlignment.center,
                          children: [
                            Text(
                              t ? 'రూల్‌బుక్' : 'RULEBOOK',
                              style: TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                color: _gold,
                                letterSpacing: t ? 0.2 : 1.0,
                              ),
                            ),
                            _buildLangToggle(),
                          ],
                        ),
                        const SizedBox(height: 5),
                        Text(
                          t ? 'అధికారిక IPL ఆక్షన్ రూల్‌బుక్' : 'Official IPL Auction Rulebook',
                          style: _heroTitleStyle(),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          t
                              ? 'బిడ్డింగ్, స్క్వాడ్ లిమిట్స్, పాయింట్లు & ప్రైజ్ మనీ వివరాలన్నీ సులభమైన టేబుల్ & బాక్స్ రూపంలో.'
                              : 'Clear tables & quick-read boxes for bidding, scoring, purse bonus & prizes.',
                          style: TextStyle(
                            fontSize: t ? 11.2 : 11.2,
                            color: const Color(0xFFCBD5E1),
                            fontWeight: FontWeight.w600,
                            height: t ? 1.38 : 1.3,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: _HeroStatBox(
                      value: '205',
                      label: t ? 'యాక్టివ్ స్టార్స్' : 'ACTIVE STARS',
                      color: _gold,
                      isTelugu: t,
                    ),
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: _HeroStatBox(
                      value: '5',
                      label: t ? 'గేమ్ మోడ్స్' : 'GAME MODES',
                      color: const Color(0xFF38BDF8),
                      isTelugu: t,
                    ),
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: _HeroStatBox(
                      value: '0%',
                      label: t ? 'కమిషన్' : 'COMMISSION',
                      color: const Color(0xFF34D399),
                      isTelugu: t,
                    ),
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: _HeroStatBox(
                      value: 'R2+',
                      label: t ? 'ఆటో అన్‌సోల్డ్' : 'AUTO UNSOLD',
                      color: const Color(0xFFFBBF24),
                      isTelugu: t,
                    ),
                  ),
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
          title: t ? 'ఫార్మాట్‌లు & స్క్వాడ్ లిమిట్స్' : 'Formats & Squad Limits',
          subtitle: t
              ? 'పర్స్ బడ్జెట్, స్క్వాడ్ సైజ్ & విదేశీ ఆటగాళ్ల పరిమితిని ఒకే చూపులో పోల్చుకోండి.'
              : 'Compare purse, squad size and overseas player limits at a glance.',
          isTelugu: t,
          child: _GridTableCard(
            child: Table(
              columnWidths: const {
                0: FlexColumnWidth(2.6),
                1: FlexColumnWidth(1.8),
                2: FlexColumnWidth(1.8),
                3: FlexColumnWidth(2.0),
              },
              defaultVerticalAlignment: TableCellVerticalAlignment.middle,
              border: const TableBorder(
                horizontalInside: BorderSide(color: _border, width: 1),
                verticalInside: BorderSide(color: _border, width: 1),
              ),
              children: [
                _tableHeaderRow(
                  t ? const ['ఫార్మాట్', 'పర్స్', 'స్క్వాడ్', 'విదేశీ'] : const ['FORMAT', 'PURSE', 'SQUAD', 'MAX OS'],
                  isTelugu: t,
                ),
                _formatTableRow(
                  mode: 'IPL Mega',
                  tag: t ? 'క్లాసిక్' : 'Classic',
                  purse: '₹120 Cr',
                  squad: '15–18',
                  os: '8 OS',
                  tint: false,
                ),
                _formatTableRow(
                  mode: 'Mini 2027',
                  tag: t ? '3 రిటైన్ • ₹77 Cr మిగులు' : '3 Retained • ₹77 Cr Left',
                  purse: '₹120 Cr',
                  squad: '15–18',
                  os: '8 OS',
                  tint: true,
                ),
                _formatTableRow(
                  mode: '11-Classic',
                  tag: t ? 'బెస్ట్ XI' : 'Best XI',
                  purse: '₹90 Cr',
                  squad: t ? '11 ఖచ్చితం' : '11 Exact',
                  os: '4 OS',
                  tint: false,
                ),
                _formatTableRow(
                  mode: '5-Sprint',
                  tag: t ? 'ఫాస్ట్ మోడ్' : 'Fast Mode',
                  purse: '₹60 Cr',
                  squad: t ? '5 ఖచ్చితం' : '5 Exact',
                  os: '2 OS',
                  tint: true,
                ),
                _formatTableRow(
                  mode: 'Local Cup',
                  tag: t ? 'కస్టమ్' : 'Custom',
                  purse: t ? 'కస్టమ్' : 'Custom',
                  squad: '6–15',
                  os: t ? 'కస్టమ్' : 'Custom',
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
          title: t ? 'ఆటగాళ్ల సంఖ్య (205 స్టార్స్)' : 'Dynamic Player Pool (205 Stars)',
          subtitle: t
              ? 'జట్ల సంఖ్యను బట్టి ఆటోమేటిక్‌గా టాప్-రేటింగ్ IPL 2027 ఆటగాళ్లను ఎంచుకుంటుంది.'
              : 'Pool auto-scales to room size and prioritizes top-rated active IPL 2027 players.',
          isTelugu: t,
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
                    _tableHeaderRow(
                      t ? const ['జట్లు', 'MEGA / MINI', 'CLASSIC 11', 'SPRINT 5'] : const ['TEAMS', 'MEGA / MINI', 'CLASSIC 11', 'SPRINT 5'],
                      isTelugu: t,
                    ),
                    _poolTableRow(t ? '2 జట్లు' : '2 Teams', t ? '46 మంది' : '46 Players', '37', '25', tint: false),
                    _poolTableRow(t ? '4 జట్లు' : '4 Teams', t ? '82 మంది' : '82 Players', '59', '35', tint: true),
                    _poolTableRow(t ? '6 జట్లు' : '6 Teams', t ? '118 మంది' : '118 Players', '81', '45', tint: false),
                    _poolTableRow(t ? '8 జట్లు' : '8 Teams', t ? '154 మంది' : '154 Players', '103', '55', tint: true),
                    _poolTableRow(t ? '10 జట్లు' : '10 Teams', t ? '190 మంది' : '190 Players', '125', '65', tint: false),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              _InfoStrip(
                icon: Icons.star_rounded,
                accent: _emerald,
                isTelugu: t,
                text: t
                    ? 'చిన్న రూమ్‌లలో కూడా టాప్ రేటింగ్ ఆటగాళ్లకే మొదటి ప్రాధాన్యత ఇచ్చి, ఆపై షఫుల్ చేస్తుంది. Mini 2027 రిటెన్షన్స్ సేఫ్‌గా ఉంటాయి.'
                    : 'Top-rated stars are always picked first for smaller lobbies, then shuffled for live drama. Mini 2027 retentions stay safely locked.',
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 03. How to Bid & Buy (2x3 Equal-Height Boxes)
        _SectionBox(
          number: '03',
          icon: Icons.gavel_rounded,
          accent: _amber,
          title: t ? 'బిడ్డింగ్ ఎలా వేయాలి?' : 'How to Bid & Buy Players',
          subtitle: t
              ? 'ప్రతి లైవ్ ఆటగాడి బిడ్డింగ్‌లో ఆటోమేటిక్‌గా పనిచేసే 6 ముఖ్యమైన రూల్స్.'
              : 'Six core auction rules that run automatically during every live lot.',
          isTelugu: t,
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
                        title: t ? 'ప్రారంభ బిడ్' : 'Opening Bid',
                        highlight: '₹50 L – ₹2 Cr',
                        desc: t
                            ? 'ఆటగాడి బేస్ ప్రైస్ దగ్గర నుండి మొదటి బిడ్ మొదలవుతుంది.'
                            : 'First paddle starts directly at the player\'s base price.',
                        isTelugu: t,
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: _MiniRuleBox(
                        step: '02',
                        accent: _amber,
                        icon: Icons.trending_up_rounded,
                        title: t ? 'బిడ్ పెంపు' : 'Bid Increment',
                        highlight: '+₹20 L  |  +₹25 L',
                        desc: t
                            ? '₹5 Cr లోపు +₹20 L, ₹5 Cr పైన +₹25 L పెరుగుతుంది.'
                            : '+₹20 L below ₹5 Cr and +₹25 L at or above ₹5 Cr.',
                        isTelugu: t,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _MiniRuleBox(
                        step: '03',
                        accent: _purple,
                        icon: Icons.timer_rounded,
                        title: t ? 'టైమర్ రీసెట్' : 'Timer Reset',
                        highlight: t ? '5s / 10s క్లాక్' : '5s / 10s Clock',
                        desc: t
                            ? 'కొత్త బిడ్ పడిన ప్రతిసారీ టైమర్ మళ్లీ రీసెట్ అవుతుంది.'
                            : 'Every valid bid resets the countdown clock automatically.',
                        isTelugu: t,
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: _MiniRuleBox(
                        step: '04',
                        accent: _emerald,
                        icon: Icons.savings_rounded,
                        title: t ? 'కనీస రిజర్వ్' : 'Min Reserve',
                        highlight: t ? '₹50 L / స్లాట్' : '₹50 L / Slot',
                        desc: t
                            ? 'మినిమమ్ స్క్వాడ్ కోసం ప్రతి ఖాళీ స్లాట్‌కు ₹50 L లాక్ అవుతుంది.'
                            : 'Locked for every remaining slot so you finish min squad.',
                        isTelugu: t,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _MiniRuleBox(
                        step: '05',
                        accent: _orange,
                        icon: Icons.public_rounded,
                        title: t ? 'విదేశీ కోటా' : 'Overseas Cap',
                        highlight: '8 / 4 / 2 OS',
                        desc: t
                            ? 'విదేశీ లిమిట్ దాటితే కేవలం భారత ఆటగాళ్లనే కొనగలరు.'
                            : 'After hitting OS limit, only Indian players stay eligible.',
                        isTelugu: t,
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: _MiniRuleBox(
                        step: '06',
                        accent: _navy,
                        icon: Icons.replay_rounded,
                        title: t ? 'ఆటో అన్‌సోల్డ్' : 'Auto Unsold R2+',
                        highlight: t ? 'PASS & R2+' : 'PASS & Re-Run',
                        desc: t
                            ? 'ఎవరూ కొనని ఆటగాళ్లు ఆటోమేటిక్‌గా Round 2+ లోకి వస్తారు.'
                            : 'Unsold players automatically return in Accelerated Round 2+.',
                        isTelugu: t,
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
          title: t ? 'విజేత పాయింట్లు & బ్లైండ్ మోడ్' : 'Winner Points & Blind Mode',
          subtitle: t
              ? 'లైవ్ ఆక్షన్‌లో ★ రేటింగ్‌లు కనిపించవు. ముగిశాక 4 అంశాలపై ర్యాంక్ ఇస్తారు:'
              : 'Player ★ ratings stay hidden during live bidding. Teams are scored on 4 factors:',
          isTelugu: t,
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
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  _BarLegend(color: _blue, text: t ? 'స్టాట్స్ 40%' : 'Stats 40%'),
                  _BarLegend(color: _emerald, text: t ? 'బ్యాలెన్స్ 35%' : 'Balance 35%'),
                  _BarLegend(color: _amber, text: t ? 'వాల్యూ 15%' : 'Value 15%'),
                  _BarLegend(color: _purple, text: t ? 'కెమిస్ట్రీ 10%' : 'Chem 10%'),
                ],
              ),
              const SizedBox(height: 10),
              _GridTableCard(
                child: Table(
                  columnWidths: const {
                    0: FlexColumnWidth(2.7),
                    1: FlexColumnWidth(1.4),
                    2: FlexColumnWidth(3.5),
                  },
                  defaultVerticalAlignment: TableCellVerticalAlignment.middle,
                  border: const TableBorder(
                    horizontalInside: BorderSide(color: _border, width: 1),
                    verticalInside: BorderSide(color: _border, width: 1),
                  ),
                  children: [
                    _tableHeaderRow(
                      t ? const ['అంశం', 'వెయిట్', 'లెక్కించే విధానం'] : const ['FACTOR', 'WEIGHT', 'WHAT COUNTS'],
                      isTelugu: t,
                    ),
                    _formulaTableRow(
                      t ? 'నిజమైన IPL స్టాట్స్' : 'Real IPL Stats',
                      '40%',
                      _blue,
                      t ? 'పరుగులు, వికెట్లు, స్ట్రైక్ రేట్, ఎకానమీ & అనుభవం.' : 'Runs, wickets, strike rate, economy & experience.',
                      tint: false,
                      isTelugu: t,
                    ),
                    _formulaTableRow(
                      t ? 'స్క్వాడ్ బ్యాలెన్స్' : 'Squad Balance',
                      '35%',
                      _emerald,
                      t
                          ? 'WK, BAT, AR, BOWL, ఓపెనర్, ఫినిషర్, డెత్ & స్పిన్నర్.'
                          : 'WK, BAT, AR, BOWL, opener, finisher, death & spinner.',
                      tint: true,
                      isTelugu: t,
                    ),
                    _formulaTableRow(
                      t ? 'వాల్యూ ఫర్ మనీ' : 'Value for Money',
                      '15%',
                      _amber,
                      t ? 'తక్కువ ధరకు ఎక్కువ బలం ఉన్న ఆటగాళ్లను కొనడం.' : 'High-impact players bought at smart prices.',
                      tint: false,
                      isTelugu: t,
                    ),
                    _formulaTableRow(
                      t ? 'కెమిస్ట్రీ' : 'Chemistry',
                      '10%',
                      _purple,
                      t ? 'కెప్టెన్సీ & సరైన బ్యాటింగ్/బౌలింగ్ కాంబినేషన్.' : 'Captaincy leadership & ideal batting/bowling mix.',
                      tint: true,
                      isTelugu: t,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              // Smart Purse Bonus Highlight Box
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF7ED),
                  borderRadius: BorderRadius.circular(13),
                  border: Border.all(color: const Color(0xFFFDBA74), width: 1.1),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                      decoration: BoxDecoration(
                        color: _orange,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        t ? 'డ్రా అయితేనే' : 'TIE-BREAK',
                        style: const TextStyle(fontSize: 9.8, fontWeight: FontWeight.w900, color: Colors.white),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            t ? 'మిగిలిన పర్స్ — బోనస్ లేదు' : 'Leftover Purse — Tie-Breaker Only',
                            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _ink),
                          ),
                          Text(
                            t
                                ? 'డబ్బు దాచుకుంటే అదనపు పాయింట్లు రావు! ఇద్దరికీ సమాన స్కోరు వస్తేనే మిగిలిన పర్స్ చూస్తారు.'
                                : 'No extra points for hoarding budget! Remaining purse counts only to break equal-score ties.',
                            style: TextStyle(
                              fontSize: 10.6,
                              fontWeight: FontWeight.w600,
                              color: _inkSoft,
                              height: t ? 1.32 : 1.25,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              _InfoStrip(
                icon: Icons.balance_rounded,
                accent: _purple,
                isTelugu: t,
                text: t
                    ? 'టై-బ్రేకర్: క్వాలిఫైడ్ స్క్వాడ్ → మొత్తం స్కోరు → మిగిలిన పర్స్ → సగటు రేటింగ్. Moneyball Master అవార్డు కూడా ఉంటుంది!'
                    : 'Tie-Breaker: Qualified Squad → Total Score → Purse Left → Avg Rating. Smartest spender wins the Moneyball Master award!',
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
          title: t ? 'కాయిన్స్, ఎంట్రీ ఫీజు & ప్రైజ్ మనీ' : 'Coins, Entry Fee & Prize Payouts',
          subtitle: t
              ? '0% కమిషన్ విధానం, స్పష్టమైన విన్నర్ స్ప్లిట్ & 100% ఆటో-రీఫండ్ భరోసా.'
              : 'Zero commission policy with transparent winner splits and instant auto-refunds.',
          isTelugu: t,
          child: Column(
            children: [
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _PolicyTile(
                        badge: t ? 'ఉచితం' : 'FREE',
                        accent: _emerald,
                        title: 'Solo, Mega & Admin',
                        desc: t ? 'ఎంట్రీ ఫీజు లేకుండా ఎప్పుడైనా ఉచితంగా ఆడొచ్చు.' : 'Always free to join with no entry fee.',
                        isTelugu: t,
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: _PolicyTile(
                        badge: '10+ C',
                        accent: _amber,
                        title: t ? 'హోస్ట్ రూమ్‌లు' : 'Host Rooms',
                        desc: t ? 'కనీసం 10 కాయిన్స్ — మొత్తం ప్రైజ్ పూల్‌లో కలుస్తుంది.' : 'Minimum 10 coins entry forms prize pool.',
                        isTelugu: t,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _PolicyTile(
                        badge: '0% FEE',
                        accent: _emerald,
                        title: t ? 'కమిషన్ లేదు' : 'No Commission',
                        desc: t ? '100% ప్రైజ్ పూల్ నేరుగా విజేతలకే వెళ్తుంది.' : '100% of prize pool goes to winners.',
                        isTelugu: t,
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: _PolicyTile(
                        badge: 'P2P',
                        accent: _blue,
                        title: t ? 'వాలెట్ ట్రాన్స్‌ఫర్' : 'Wallet Transfer',
                        desc: t ? 'మొబైల్ నంబర్ + PIN తో ఫ్రెండ్స్‌కు పంపొచ్చు.' : 'Send coins to friends using mobile + PIN.',
                        isTelugu: t,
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
                      t ? const ['రూమ్ సైజ్', '#1 విజేత', '#2 / #3 స్ప్లిట్'] : const ['ROOM SIZE', '#1 CHAMPION', 'RUNNER-UP SPLIT'],
                      bg: const Color(0xFF92400E),
                      isTelugu: t,
                    ),
                    _payoutTableRow(t ? '2–4 జట్లు' : '2–4 Teams', '100%', t ? 'విన్నర్‌కే మొత్తం' : 'Winner Takes All', tint: false),
                    _payoutTableRow(t ? '5–6 జట్లు' : '5–6 Teams', '70%', '#2: 30%', tint: true),
                    _payoutTableRow(t ? '7–10 జట్లు' : '7–10 Teams', '50%', '#2: 30%  •  #3: 20%', tint: false),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              _InfoStrip(
                icon: Icons.verified_user_rounded,
                accent: _emerald,
                isTelugu: t,
                text: t
                    ? 'కనీస స్క్వాడ్ పూర్తి చేస్తేనే ప్రైజ్ లభిస్తుంది. రూమ్ క్యాన్సిల్ అయినా లేదా 0 టీమ్స్ క్వాలిఫై అయినా 100% ఆటో-రీఫండ్ అవుతుంది.'
                    : 'Only squads meeting min size qualify for prizes. Cancelled rooms or 0 qualified squads receive a 100% auto-refund.',
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // 06. Live Room Features (2x2 Feature Grid)
        _SectionBox(
          number: '06',
          icon: Icons.record_voice_over_rounded,
          accent: _navy,
          title: t ? 'లైవ్ రూమ్ ఫీచర్లు' : 'Live Room Features',
          subtitle: t
              ? 'స్టేడియం ఆడియో, లైవ్ వాయిస్ కాల్ & ఆక్షన్ అనంతర ట్రేడింగ్ సదుపాయాలు.'
              : 'Built-in stadium audio, voice calls and post-auction trading tools.',
          isTelugu: t,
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
                        title: t ? 'అడ్మిన్ లైవ్ వాయిస్' : 'Admin Live Voice',
                        tag: 'AGORA HD',
                        desc: t
                            ? 'అడ్మిన్ రూమ్‌లలో డైరెక్ట్ లైవ్ ఆడియో కాల్.'
                            : 'Direct live audio call inside Admin-hosted auction rooms.',
                        isTelugu: t,
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: _FeatureBox(
                        icon: Icons.mic_rounded,
                        accent: _blue,
                        title: t ? 'చాట్ వాయిస్ నోట్స్' : 'Chat Voice Notes',
                        tag: 'MAX 12s',
                        desc: t
                            ? 'చాట్‌లో మైక్ పట్టుకుని 12 సెకన్ల ఆడియో పంపొచ్చు.'
                            : 'Hold the mic button inside Chat for instant audio clips.',
                        isTelugu: t,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _FeatureBox(
                        icon: Icons.campaign_rounded,
                        accent: _amber,
                        title: t ? 'కాలర్ & యాంథమ్స్' : 'Caller & Anthems',
                        tag: 'AUTO SFX',
                        desc: t
                            ? 'లైవ్ బిడ్ వాయిస్ & SOLD అయినప్పుడు టీమ్ సాంగ్.'
                            : 'Neural voice calls bids & team songs play on SOLD.',
                        isTelugu: t,
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: _FeatureBox(
                        icon: Icons.swap_horiz_rounded,
                        accent: _purple,
                        title: t ? 'ట్రేడ్ విండో' : 'Trade Window',
                        tag: 'POST-BID',
                        desc: t
                            ? 'ఆక్షన్ అయ్యాక ఆటగాళ్లను & పర్స్ మార్చుకోవచ్చు.'
                            : 'Swap players or balance purses after bidding ends.',
                        isTelugu: t,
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

  static TableRow _tableHeaderRow(List<String> labels, {Color bg = _navyDark, required bool isTelugu}) {
    return TableRow(
      decoration: BoxDecoration(color: bg),
      children: labels
          .map(
            (text) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 9),
              child: Text(
                text,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: isTelugu ? 10 : 9.2,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                  letterSpacing: isTelugu ? 0.1 : 0.45,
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
      decoration: BoxDecoration(color: tint ? const Color(0xFFF8FAFC) : Colors.white),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 9),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(mode, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _ink)),
              Text(tag, style: const TextStyle(fontSize: 9.6, fontWeight: FontWeight.w700, color: _muted)),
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
      decoration: BoxDecoration(color: tint ? const Color(0xFFF8FAFC) : Colors.white),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 9),
          child: Text(teams, style: const TextStyle(fontSize: 11.3, fontWeight: FontWeight.w800, color: _ink)),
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
    required bool isTelugu,
  }) {
    return TableRow(
      decoration: BoxDecoration(color: tint ? const Color(0xFFF8FAFC) : Colors.white),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 9),
          child: Row(
            children: [
              Container(
                width: 7,
                height: 7,
                decoration: BoxDecoration(color: accent, borderRadius: BorderRadius.circular(2)),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  factor,
                  style: TextStyle(fontSize: isTelugu ? 10.8 : 11, fontWeight: FontWeight.w800, color: _ink, height: 1.25),
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 8),
          child: Center(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3.5),
              decoration: BoxDecoration(
                color: accent.withOpacity(0.12),
                borderRadius: BorderRadius.circular(7),
                border: Border.all(color: accent.withOpacity(0.28)),
              ),
              child: Text(
                weight,
                style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: accent),
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
          child: Text(
            details,
            style: TextStyle(
              fontSize: isTelugu ? 10.3 : 10.2,
              fontWeight: FontWeight.w600,
              color: _inkSoft,
              height: isTelugu ? 1.35 : 1.28,
            ),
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
      decoration: BoxDecoration(color: tint ? const Color(0xFFFEF3C7).withOpacity(0.45) : const Color(0xFFFFFBEB)),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 9),
          child: Text(
            roomSize,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 11.2, fontWeight: FontWeight.w800, color: Color(0xFF78350F)),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
          child: Center(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3.5),
              decoration: BoxDecoration(
                color: const Color(0xFFD97706),
                borderRadius: BorderRadius.circular(7),
              ),
              child: Text(
                first,
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Colors.white),
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 9),
          child: Text(
            others,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 10.4, fontWeight: FontWeight.w800, color: _ink),
          ),
        ),
      ],
    );
  }

  static Widget _centerCell(String text, {required Color color, Color? bg}) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 7),
      child: Center(
        child: bg == null
            ? Text(
                text,
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 10.8, fontWeight: FontWeight.w800, color: color),
              )
            : Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3.5),
                decoration: BoxDecoration(
                  color: bg,
                  borderRadius: BorderRadius.circular(7),
                ),
                child: Text(
                  text,
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w800, color: color),
                ),
              ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = _activeTextTheme(context);
    final body = Theme(
      data: Theme.of(context).copyWith(
        brightness: Brightness.light,
        textTheme: textTheme,
        primaryTextTheme: textTheme,
      ),
      child: _buildBody(),
    );

    if (widget.embedded) return body;

    return Theme(
      data: Theme.of(context).copyWith(
        brightness: Brightness.light,
        textTheme: textTheme,
        primaryTextTheme: textTheme,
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
                    Expanded(
                      child: Text(
                        _isTelugu ? 'ఆక్షన్ రూల్స్' : 'Auction Rules',
                        style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: SafeArea(bottom: true, top: false, child: body),
      ),
    );
  }
}

class _LangPill extends StatelessWidget {
  final String label;
  final bool active;
  final bool isTeluguText;
  final VoidCallback onTap;
  const _LangPill({
    required this.label,
    required this.active,
    required this.isTeluguText,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: EdgeInsets.symmetric(horizontal: isTeluguText ? 10 : 9, vertical: 4),
        decoration: BoxDecoration(
          color: active ? const Color(0xFFF5B700) : Colors.transparent,
          borderRadius: BorderRadius.circular(999),
        ),
        child: Text(
          label,
          style: isTeluguText
              ? GoogleFonts.notoSansTelugu(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w800,
                  color: active ? const Color(0xFF0A1638) : Colors.white,
                  height: 1.15,
                )
              : TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w900,
                  color: active ? const Color(0xFF0A1638) : Colors.white,
                ),
        ),
      ),
    );
  }
}

class _HeroStatBox extends StatelessWidget {
  final String value;
  final String label;
  final Color color;
  final bool isTelugu;
  const _HeroStatBox({
    required this.value,
    required this.label,
    required this.color,
    required this.isTelugu,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.white.withOpacity(0.16)),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: color, height: 1.1),
          ),
          const SizedBox(height: 3),
          Text(
            label,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: isTelugu ? 8.2 : 7.4,
              fontWeight: FontWeight.w700,
              color: const Color(0xFFE2E8F0),
              height: isTelugu ? 1.2 : 1.1,
              letterSpacing: isTelugu ? 0 : 0.2,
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
  final bool isTelugu;
  final Widget child;
  const _SectionBox({
    required this.number,
    required this.icon,
    required this.accent,
    required this.title,
    required this.subtitle,
    required this.isTelugu,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _RulesScreenState._borderStrong.withOpacity(0.75)),
        boxShadow: [
          BoxShadow(
            color: _RulesScreenState._navyDark.withOpacity(0.05),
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
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(11),
                  border: Border.all(color: accent.withOpacity(0.28)),
                ),
                child: Icon(icon, color: accent, size: 19),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        fontSize: isTelugu ? 14 : 14.5,
                        fontWeight: FontWeight.w800,
                        color: _RulesScreenState._ink,
                        height: isTelugu ? 1.25 : 1.15,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: TextStyle(
                        fontSize: isTelugu ? 10.7 : 10.6,
                        fontWeight: FontWeight.w600,
                        color: _RulesScreenState._muted,
                        height: isTelugu ? 1.35 : 1.25,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3.5),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  number,
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: accent),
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
    final borderColor = headerColor != null ? const Color(0xFFFCD34D) : _RulesScreenState._borderStrong;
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
  final bool isTelugu;
  const _MiniRuleBox({
    required this.step,
    required this.accent,
    required this.icon,
    required this.title,
    required this.highlight,
    required this.desc,
    required this.isTelugu,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _RulesScreenState._borderStrong.withOpacity(0.8)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(5.5),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.14),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(icon, size: 15, color: accent),
              ),
              const Spacer(),
              Text(
                step,
                style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: accent.withOpacity(0.8)),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            title,
            style: TextStyle(
              fontSize: isTelugu ? 11.8 : 12,
              fontWeight: FontWeight.w800,
              color: _RulesScreenState._ink,
              height: 1.25,
            ),
          ),
          const SizedBox(height: 4),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6.5, vertical: 2.5),
            decoration: BoxDecoration(
              color: accent.withOpacity(0.11),
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(
              highlight,
              style: TextStyle(fontSize: 9.7, fontWeight: FontWeight.w800, color: accent),
            ),
          ),
          const SizedBox(height: 5),
          Text(
            desc,
            style: TextStyle(
              fontSize: isTelugu ? 10.3 : 10.2,
              fontWeight: FontWeight.w600,
              color: _RulesScreenState._muted,
              height: isTelugu ? 1.38 : 1.28,
            ),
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
          style: const TextStyle(fontSize: 9.2, fontWeight: FontWeight.w800, color: _RulesScreenState._inkSoft),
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
  final bool isTelugu;
  const _PolicyTile({
    required this.badge,
    required this.accent,
    required this.title,
    required this.desc,
    required this.isTelugu,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: accent.withOpacity(0.05),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: accent.withOpacity(0.28)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
            decoration: BoxDecoration(
              color: accent,
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(
              badge,
              style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: 0.2),
            ),
          ),
          const SizedBox(height: 7),
          Text(
            title,
            style: TextStyle(fontSize: isTelugu ? 11.6 : 11.8, fontWeight: FontWeight.w800, color: _RulesScreenState._ink, height: 1.25),
          ),
          const SizedBox(height: 2.5),
          Text(
            desc,
            style: TextStyle(
              fontSize: isTelugu ? 10.3 : 10.2,
              fontWeight: FontWeight.w600,
              color: _RulesScreenState._inkSoft,
              height: isTelugu ? 1.36 : 1.25,
            ),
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
  final bool isTelugu;
  const _FeatureBox({
    required this.icon,
    required this.accent,
    required this.title,
    required this.tag,
    required this.desc,
    required this.isTelugu,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _RulesScreenState._borderStrong.withOpacity(0.8)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.14),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Icon(icon, size: 17, color: accent),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 2.5),
                decoration: BoxDecoration(
                  color: accent.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(5),
                ),
                child: Text(
                  tag,
                  style: TextStyle(fontSize: 8.2, fontWeight: FontWeight.w900, color: accent),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            title,
            style: TextStyle(fontSize: isTelugu ? 11.7 : 12, fontWeight: FontWeight.w800, color: _RulesScreenState._ink, height: 1.25),
          ),
          const SizedBox(height: 3),
          Text(
            desc,
            style: TextStyle(
              fontSize: isTelugu ? 10.3 : 10.2,
              fontWeight: FontWeight.w600,
              color: _RulesScreenState._muted,
              height: isTelugu ? 1.38 : 1.28,
            ),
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
  final bool isTelugu;
  const _InfoStrip({
    required this.icon,
    required this.accent,
    required this.text,
    required this.isTelugu,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8.5),
      decoration: BoxDecoration(
        color: accent.withOpacity(0.06),
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: accent.withOpacity(0.22)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 15, color: accent),
          const SizedBox(width: 7),
          Expanded(
            child: Text(
              text,
              style: TextStyle(
                fontSize: isTelugu ? 10.6 : 10.5,
                color: _RulesScreenState._inkSoft,
                fontWeight: FontWeight.w600,
                height: isTelugu ? 1.38 : 1.3,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
