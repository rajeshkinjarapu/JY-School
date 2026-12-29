import 'package:flutter/material.dart';
import '../models/auction_models.dart';
import '../utils/formatters.dart';
import '../widgets/team_logo_badge.dart';

typedef TradeCallback = Future<AuctionRoomSnapshot> Function({
  required String fromTeamId,
  required String toTeamId,
  required List<String> offerIds,
  required List<String> requestIds,
});

class ResultsScreen extends StatefulWidget {
  final AuctionRoomSnapshot snapshot;
  final String? userTeamId;
  final TradeCallback? onExecuteTrade;

  const ResultsScreen({
    super.key,
    required this.snapshot,
    this.userTeamId,
    this.onExecuteTrade,
  });

  @override
  State<ResultsScreen> createState() => _ResultsScreenState();
}

class _ResultsScreenState extends State<ResultsScreen> with SingleTickerProviderStateMixin {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  late TabController _tabCtrl;
  late AuctionRoomSnapshot _snap;
  String? _xiTeamId;
  final Map<String, Set<String>> _selectedXi = {};

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 3, vsync: this);
    _snap = widget.snapshot;
    _xiTeamId = widget.userTeamId ?? (_snap.teams.isNotEmpty ? _snap.teams.first.id : null);
    for (final t in _snap.teams) {
      _autoPickXi(t, notify: false);
    }
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    super.dispose();
  }

  void _autoPickXi(AuctionTeam team, {bool notify = true}) {
    final sorted = [...team.players]..sort((a, b) => b.rating.compareTo(a.rating));
    final picked = <String>{};
    int os = 0;
    for (final p in sorted) {
      if (picked.length >= 11) break;
      if (p.overseas && os >= 4) continue;
      picked.add(p.id);
      if (p.overseas) os++;
    }
    if (notify) {
      setState(() => _selectedXi[team.id] = picked);
    } else {
      _selectedXi[team.id] = picked;
    }
  }

  void _toggleXi(AuctionTeam team, AuctionPlayer p) {
    final set = Set<String>.from(_selectedXi[team.id] ?? {});
    if (set.contains(p.id)) {
      set.remove(p.id);
    } else {
      if (set.length >= 11) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Maximum 11 players allowed in Playing XI.')),
        );
        return;
      }
      final osNow = team.players.where((pl) => set.contains(pl.id) && pl.overseas).length;
      if (p.overseas && osNow >= 4) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Maximum 4 overseas players allowed in Playing XI.')),
        );
        return;
      }
      set.add(p.id);
    }
    setState(() => _selectedXi[team.id] = set);
  }

  void _openTradeSheet() {
    if (widget.onExecuteTrade == null || _snap.teams.length < 2) return;
    final fromTeam = _snap.teams.cast<AuctionTeam?>().firstWhere(
          (t) => t?.id == widget.userTeamId,
          orElse: () => _snap.teams.first,
        )!;
    final others = _snap.teams.where((t) => t.id != fromTeam.id).toList();
    String toTeamId = others.first.id;
    final offerIds = <String>{};
    final requestIds = <String>{};
    bool busy = false;

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setSheet) {
            final toTeam = others.firstWhere((t) => t.id == toTeamId, orElse: () => others.first);
            final mode = _snap.rules.currencyMode;
            return SafeArea(
              bottom: true,
              child: Padding(
                padding: EdgeInsets.fromLTRB(16, 14, 16, MediaQuery.of(ctx).viewInsets.bottom + 16),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 42,
                        height: 4,
                        decoration: BoxDecoration(color: _border, borderRadius: BorderRadius.circular(999)),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Official Trade Window', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: _ink)),
                        IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                      ],
                    ),
                    DropdownButtonFormField<String>(
                      value: toTeamId,
                      dropdownColor: Colors.white,
                      decoration: InputDecoration(
                        labelText: 'Trade With Franchise',
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      items: others.map((t) => DropdownMenuItem(value: t.id, child: Text('${t.code} — ${t.name}'))).toList(),
                      onChanged: (v) {
                        if (v == null) return;
                        setSheet(() {
                          toTeamId = v;
                          requestIds.clear();
                        });
                      },
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 250,
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('${fromTeam.code} Gives', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _navy)),
                                Expanded(
                                  child: ListView(
                                    children: fromTeam.players.map((p) {
                                      final sel = offerIds.contains(p.id);
                                      return CheckboxListTile(
                                        dense: true,
                                        contentPadding: EdgeInsets.zero,
                                        value: sel,
                                        title: Text(p.name, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: _ink)),
                                        subtitle: Text(AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode), style: const TextStyle(fontSize: 9.5, color: _muted)),
                                        onChanged: (_) => setSheet(() => sel ? offerIds.remove(p.id) : offerIds.add(p.id)),
                                      );
                                    }).toList(),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const VerticalDivider(color: _border),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('${toTeam.code} Gives', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _emerald)),
                                Expanded(
                                  child: ListView(
                                    children: toTeam.players.map((p) {
                                      final sel = requestIds.contains(p.id);
                                      return CheckboxListTile(
                                        dense: true,
                                        contentPadding: EdgeInsets.zero,
                                        value: sel,
                                        title: Text(p.name, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: _ink)),
                                        subtitle: Text(AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode), style: const TextStyle(fontSize: 9.5, color: _muted)),
                                        onChanged: (_) => setSheet(() => sel ? requestIds.remove(p.id) : requestIds.add(p.id)),
                                      );
                                    }).toList(),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      width: double.infinity,
                      height: 50,
                      child: FilledButton.icon(
                        onPressed: busy
                            ? null
                            : () async {
                                setSheet(() => busy = true);
                                try {
                                  final updated = await widget.onExecuteTrade!(
                                    fromTeamId: fromTeam.id,
                                    toTeamId: toTeam.id,
                                    offerIds: offerIds.toList(),
                                    requestIds: requestIds.toList(),
                                  );
                                  if (!mounted) return;
                                  setState(() => _snap = updated);
                                  if (ctx.mounted) Navigator.pop(ctx);
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(content: Text('Trade executed successfully!')),
                                  );
                                } catch (e) {
                                  if (!mounted) return;
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(e.toString().replaceFirst('Exception: ', '')),
                                      backgroundColor: const Color(0xFFDC2626),
                                    ),
                                  );
                                } finally {
                                  if (ctx.mounted) setSheet(() => busy = false);
                                }
                              },
                        style: FilledButton.styleFrom(
                          backgroundColor: _navy,
                          foregroundColor: _gold,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        icon: const Icon(Icons.swap_horiz_rounded),
                        label: Text(busy ? 'EXECUTING...' : 'EXECUTE TRADE', style: const TextStyle(fontWeight: FontWeight.w900)),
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

  Color _gradeColor(String grade) {
    if (grade == 'A+') return _emerald;
    if (grade == 'A') return const Color(0xFF0284C7);
    if (grade == 'B+') return const Color(0xFFD97706);
    if (grade == 'B') return const Color(0xFFEA580C);
    return const Color(0xFFDC2626);
  }

  @override
  Widget build(BuildContext context) {
    final mode = _snap.rules.currencyMode;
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
                    const Expanded(
                      child: Text(
                        'Squad Summary & Ratings',
                        style: TextStyle(fontWeight: FontWeight.w900, fontSize: 19, color: Colors.white),
                      ),
                    ),
                    if (widget.onExecuteTrade != null)
                      IconButton(
                        onPressed: _openTradeSheet,
                        icon: const Icon(Icons.swap_horiz_rounded, color: _gold, size: 25),
                        tooltip: 'Trade Window',
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: Column(
          children: [
            Container(
              color: Colors.white,
              child: TabBar(
                controller: _tabCtrl,
                indicatorColor: _navy,
                indicatorWeight: 3,
                labelColor: _navy,
                unselectedLabelColor: _muted,
                labelStyle: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900),
                tabs: const [
                  Tab(text: 'Ratings'),
                  Tab(text: 'Playing XI'),
                  Tab(text: 'Squads'),
                ],
              ),
            ),
            Expanded(
              child: SafeArea(
                bottom: true,
                top: false,
                child: TabBarView(
                  controller: _tabCtrl,
                  children: [
                    _buildRatingsTab(mode),
                    _buildPlayingXiTab(mode),
                    _buildSquadsTab(mode),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRatingsTab(String mode) {
    final evals = _snap.evaluations;
    final topBuys = _snap.topBuys;
    return ListView(
      padding: const EdgeInsets.all(14),
      children: [
        if (evals.isNotEmpty)
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [_gold, Color(0xFFD97706)]),
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(
                  color: _gold.withOpacity(0.32),
                  blurRadius: 16,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.black.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(Icons.emoji_events_rounded, size: 34, color: Colors.black87),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        evals.first.qualified ? 'TOURNAMENT FAVORITES' : 'NO QUALIFIED WINNER YET',
                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.black54, letterSpacing: 0.8),
                      ),
                      Text(evals.first.name, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: Colors.black)),
                      Text(
                        evals.first.qualified
                            ? 'Grade ${evals.first.grade} • Score ${evals.first.overallScore}/100 • ${evals.first.title}'
                            : 'Min ${_snap.rules.minSquad} players required • Current: ${evals.first.playerCount}',
                        style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: Colors.black87),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        const SizedBox(height: 16),
        if (topBuys.isNotEmpty) ...[
          const Text('Most Expensive Buys', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: _ink)),
          const SizedBox(height: 8),
          ...topBuys.map(
            (p) => Container(
              margin: const EdgeInsets.only(bottom: 8),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: _border),
              ),
              child: ListTile(
                dense: true,
                leading: const CircleAvatar(
                  radius: 17,
                  backgroundColor: Color(0xFFFEF3C7),
                  child: Icon(Icons.local_fire_department_rounded, color: Color(0xFFD97706), size: 18),
                ),
                title: Text(p.name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13, color: _ink)),
                subtitle: Text('${p.soldToTeamCode ?? ''} • ${AuctionFormatters.roleLabel(p.role)}', style: const TextStyle(fontSize: 11, color: _muted)),
                trailing: Text(
                  AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode),
                  style: const TextStyle(fontWeight: FontWeight.w900, color: _emerald, fontSize: 12.5),
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],
        const Text('Tactical Squad Ratings', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: _ink)),
        const SizedBox(height: 8),
        ...List.generate(evals.length, (idx) {
          final e = evals[idx];
          final gCol = _gradeColor(e.grade);
          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _border),
              boxShadow: [
                BoxShadow(
                  color: _ink.withOpacity(0.04),
                  blurRadius: 12,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    TeamLogoBadge(code: e.code, hexColor: e.color, textHexColor: e.textColor, size: 42),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Flexible(
                                child: Text('${e.name} (${e.code})', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13.5, color: _ink)),
                              ),
                              if (!e.qualified) ...[
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFFEF2F2),
                                    borderRadius: BorderRadius.circular(6),
                                    border: Border.all(color: const Color(0xFFFCA5A5)),
                                  ),
                                  child: const Text(
                                    'INCOMPLETE',
                                    style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: Color(0xFFDC2626)),
                                  ),
                                ),
                              ],
                            ],
                          ),
                          Text('${e.title} • ${e.ownerName}', style: const TextStyle(fontSize: 10.5, color: _muted, fontWeight: FontWeight.w600)),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                      decoration: BoxDecoration(
                        color: gCol.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: gCol),
                      ),
                      child: Text(
                        '${e.grade} • ${e.overallScore}',
                        style: TextStyle(fontWeight: FontWeight.w900, color: gCol, fontSize: 11.5),
                      ),
                    ),
                  ],
                ),
                if (e.verdict.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(e.verdict, style: const TextStyle(fontSize: 11, color: _muted, fontWeight: FontWeight.w600)),
                  ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    _PhaseChip('Powerplay', e.hasPowerplay),
                    _PhaseChip('Spinner', e.hasSpinner),
                    _PhaseChip('Finisher', e.hasFinisher),
                    _PhaseChip('Death Bowl', e.hasDeath),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  'BAT ${e.bat} • BOWL ${e.bowl} • AR ${e.ar} • WK ${e.wk} • OS ${e.overseas} • Left ${AuctionFormatters.formatMoney(e.purseLeft, mode)}',
                  style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: _muted),
                ),
              ],
            ),
          );
        }),
      ],
    );
  }

  Widget _buildPlayingXiTab(String mode) {
    if (_snap.teams.isEmpty) {
      return const Center(child: Text('No teams available.'));
    }
    final team = _snap.teams.firstWhere((t) => t.id == _xiTeamId, orElse: () => _snap.teams.first);
    final chosen = _selectedXi[team.id] ?? {};
    final osCount = team.players.where((p) => chosen.contains(p.id) && p.overseas).length;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 6),
          child: Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  value: team.id,
                  dropdownColor: Colors.white,
                  style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w800),
                  decoration: InputDecoration(
                    isDense: true,
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                  ),
                  items: _snap.teams.map((t) => DropdownMenuItem(value: t.id, child: Text('${t.code} (${t.players.length})'))).toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => _xiTeamId = v);
                  },
                ),
              ),
              const SizedBox(width: 8),
              FilledButton.icon(
                onPressed: () => _autoPickXi(team),
                style: FilledButton.styleFrom(backgroundColor: _navy, foregroundColor: _gold),
                icon: const Icon(Icons.auto_awesome_rounded, size: 16),
                label: const Text('Auto XI', style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Selected: ${chosen.length}/11', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _navy)),
              Text('Overseas: $osCount/4', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: osCount > 4 ? const Color(0xFFDC2626) : _emerald)),
            ],
          ),
        ),
        Expanded(
          child: team.players.isEmpty
              ? const Center(child: Text('No players in this squad yet.', style: TextStyle(color: _muted, fontWeight: FontWeight.w700)))
              : ListView.builder(
                  padding: const EdgeInsets.all(10),
                  itemCount: team.players.length,
                  itemBuilder: (_, idx) {
                    final p = team.players[idx];
                    final active = chosen.contains(p.id);
                    return Container(
                      margin: const EdgeInsets.only(bottom: 6),
                      decoration: BoxDecoration(
                        color: active ? const Color(0xFFEEF2FF) : Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: active ? _navy : _border, width: active ? 1.5 : 1),
                      ),
                      child: CheckboxListTile(
                        value: active,
                        activeColor: _navy,
                        onChanged: (_) => _toggleXi(team, p),
                        title: Text(
                          '${p.name}${p.overseas ? ' ✈' : ''}${p.isRetained ? ' (R)' : ''}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: _ink),
                        ),
                        subtitle: Text(
                          '${p.role} • ★ ${p.rating}${p.statsSummary.isNotEmpty ? ' • ${p.statsSummary}' : ''}',
                          style: const TextStyle(fontSize: 10.5, color: _muted),
                        ),
                        secondary: Text(
                          AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode),
                          style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _navy),
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }

  Widget _buildSquadsTab(String mode) {
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: _snap.teams.length,
      itemBuilder: (_, idx) {
        final t = _snap.teams[idx];
        return Container(
          margin: const EdgeInsets.only(bottom: 10),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: _border),
          ),
          child: Theme(
            data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
            child: ExpansionTile(
              leading: TeamLogoBadge(code: t.code, hexColor: t.color, textHexColor: t.textColor, size: 42),
              title: Text(t.name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13.5, color: _ink)),
              subtitle: Text(
                '${t.players.length} Players • OS ${t.overseasCount} • Left ${AuctionFormatters.formatMoney(t.purse, mode)}',
                style: const TextStyle(fontSize: 10.5, color: _muted),
              ),
              children: t.players.isEmpty
                  ? [const Padding(padding: EdgeInsets.all(12), child: Text('No players bought yet.', style: TextStyle(color: _muted)))]
                  : t.players
                      .map(
                        (p) => ListTile(
                          dense: true,
                          title: Text('${p.name}${p.isRetained ? ' [RETAINED]' : ''}', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: _ink)),
                          subtitle: Text('${p.role} • ★ ${p.rating}${p.statsSummary.isNotEmpty ? ' • ${p.statsSummary}' : ''}', style: const TextStyle(fontSize: 10, color: _muted)),
                          trailing: Text(
                            AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode),
                            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _emerald),
                          ),
                        ),
                      )
                      .toList(),
            ),
          ),
        );
      },
    );
  }
}

class _PhaseChip extends StatelessWidget {
  final String label;
  final bool covered;

  const _PhaseChip(this.label, this.covered);

  @override
  Widget build(BuildContext context) {
    final c = covered ? const Color(0xFF059669) : const Color(0xFF94A3B8);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: covered ? const Color(0xFFECFDF5) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: c.withOpacity(0.5)),
      ),
      child: Text(
        '${covered ? '✓' : '•'} $label',
        style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: c),
      ),
    );
  }
}
