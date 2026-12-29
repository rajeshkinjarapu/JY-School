import 'package:flutter/material.dart';
import '../models/auction_models.dart';
import '../utils/formatters.dart';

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
      backgroundColor: const Color(0xFF0F1A36),
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheet) {
          final toTeam = others.firstWhere((t) => t.id == toTeamId, orElse: () => others.first);
          final mode = _snap.rules.currencyMode;
          return SafeArea(
            bottom: true,
            child: Padding(
              padding: EdgeInsets.fromLTRB(16, 16, 16, MediaQuery.of(ctx).viewInsets.bottom + 16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Official Trade Window', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Color(0xFFF5B700))),
                      IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                    ],
                  ),
                  DropdownButtonFormField<String>(
                    value: toTeamId,
                    dropdownColor: const Color(0xFF0F1A36),
                    decoration: InputDecoration(
                      labelText: 'Trade With Franchise',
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
                              Text('${fromTeam.code} Gives', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A))),
                              Expanded(
                                child: ListView(
                                  children: fromTeam.players.map((p) {
                                    final sel = offerIds.contains(p.id);
                                    return CheckboxListTile(
                                      dense: true,
                                      contentPadding: EdgeInsets.zero,
                                      value: sel,
                                      title: Text(p.name, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                                      subtitle: Text(AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode), style: const TextStyle(fontSize: 9)),
                                      onChanged: (_) => setSheet(() => sel ? offerIds.remove(p.id) : offerIds.add(p.id)),
                                    );
                                  }).toList(),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const VerticalDivider(color: Colors.white12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${toTeam.code} Gives', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF6EE7B7))),
                              Expanded(
                                child: ListView(
                                  children: toTeam.players.map((p) {
                                    final sel = requestIds.contains(p.id);
                                    return CheckboxListTile(
                                      dense: true,
                                      contentPadding: EdgeInsets.zero,
                                      value: sel,
                                      title: Text(p.name, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                                      subtitle: Text(AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode), style: const TextStyle(fontSize: 9)),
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
                    height: 48,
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
                                    backgroundColor: Colors.redAccent,
                                  ),
                                );
                              } finally {
                                if (ctx.mounted) setSheet(() => busy = false);
                              }
                            },
                      style: FilledButton.styleFrom(backgroundColor: const Color(0xFFF5B700), foregroundColor: Colors.black),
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
    );
  }

  Color _gradeColor(String grade) {
    if (grade == 'A+') return const Color(0xFF10B981);
    if (grade == 'A') return const Color(0xFF38BDF8);
    if (grade == 'B+') return const Color(0xFFF5B700);
    if (grade == 'B') return const Color(0xFFF97316);
    return const Color(0xFFEF4444);
  }

  @override
  Widget build(BuildContext context) {
    final mode = _snap.rules.currencyMode;
    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 72,
        title: const Text('Squad Summary & Ratings', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 19)),
        actions: [
          if (widget.onExecuteTrade != null)
            IconButton(
              onPressed: _openTradeSheet,
              icon: const Icon(Icons.swap_horiz_rounded, color: Color(0xFFF5B700)),
              tooltip: 'Trade Window',
            ),
        ],
        bottom: TabBar(
          controller: _tabCtrl,
          indicatorColor: const Color(0xFFF5B700),
          labelColor: const Color(0xFFFDE68A),
          unselectedLabelColor: Colors.white60,
          labelStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900),
          tabs: const [
            Tab(text: 'Ratings'),
            Tab(text: 'Playing XI'),
            Tab(text: 'Squads'),
          ],
        ),
      ),
      body: SafeArea(
        bottom: true,
        child: TabBarView(
          controller: _tabCtrl,
          children: [
            _buildRatingsTab(mode),
            _buildPlayingXiTab(mode),
            _buildSquadsTab(mode),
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
              gradient: const LinearGradient(colors: [Color(0xFFF5B700), Color(0xFFB45309)]),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Row(
              children: [
                const Icon(Icons.emoji_events_rounded, size: 42, color: Colors.black87),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('TOURNAMENT FAVORITES', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.black54)),
                      Text(evals.first.name, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: Colors.black)),
                      Text(
                        'Grade ${evals.first.grade} • Score ${evals.first.overallScore}/100 • ${evals.first.title}',
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Colors.black87),
                      ),
                      if (evals.first.verdict.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 3),
                          child: Text(evals.first.verdict, style: const TextStyle(fontSize: 10.5, color: Colors.black87, fontWeight: FontWeight.w600)),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        const SizedBox(height: 14),
        if (topBuys.isNotEmpty) ...[
          const Text('Most Expensive Buys', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A))),
          const SizedBox(height: 8),
          ...topBuys.map(
            (p) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                dense: true,
                leading: const Icon(Icons.local_fire_department_rounded, color: Color(0xFFF5B700)),
                title: Text(p.name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13)),
                subtitle: Text('${p.soldToTeamCode ?? ''} • ${AuctionFormatters.roleLabel(p.role)}', style: const TextStyle(fontSize: 11)),
                trailing: Text(
                  AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode),
                  style: const TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF34D399)),
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],
        const Text('Tactical Squad Ratings', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A))),
        const SizedBox(height: 8),
        ...List.generate(evals.length, (idx) {
          final e = evals[idx];
          final gCol = _gradeColor(e.grade);
          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 17,
                        backgroundColor: AuctionFormatters.hexToColor(e.color),
                        child: Text(
                          '#${idx + 1}',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                            color: AuctionFormatters.hexToColor(e.textColor, fallback: Colors.white),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${e.name} (${e.code})', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13)),
                            Text('${e.title} • ${e.ownerName}', style: const TextStyle(fontSize: 10, color: Colors.white70)),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: gCol.withOpacity(0.18),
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
                      child: Text(e.verdict, style: const TextStyle(fontSize: 11, color: Colors.white70)),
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
                    'BAT ${e.bat} • BOWL ${e.bowl} • AR ${e.ar} • WK ${e.wk} • OS ${e.overseas} • Purse ${AuctionFormatters.formatMoney(e.purseLeft, mode)}',
                    style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Colors.white60),
                  ),
                ],
              ),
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
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 6),
          child: Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  value: team.id,
                  dropdownColor: const Color(0xFF0F1A36),
                  decoration: InputDecoration(
                    isDense: true,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  items: _snap.teams.map((t) => DropdownMenuItem(value: t.id, child: Text('${t.code} (${t.players.length})'))).toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => _xiTeamId = v);
                  },
                ),
              ),
              const SizedBox(width: 8),
              FilledButton.tonalIcon(
                onPressed: () => _autoPickXi(team),
                icon: const Icon(Icons.auto_awesome_rounded, size: 16),
                label: const Text('Auto XI'),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 2),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Selected: ${chosen.length}/11', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A))),
              Text('Overseas: $osCount/4', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: osCount > 4 ? Colors.redAccent : const Color(0xFF34D399))),
            ],
          ),
        ),
        Expanded(
          child: team.players.isEmpty
              ? const Center(child: Text('No players in this squad yet.', style: TextStyle(color: Colors.white54)))
              : ListView.builder(
                  padding: const EdgeInsets.all(10),
                  itemCount: team.players.length,
                  itemBuilder: (_, idx) {
                    final p = team.players[idx];
                    final active = chosen.contains(p.id);
                    return Card(
                      margin: const EdgeInsets.only(bottom: 6),
                      color: active ? const Color(0xFF162A5F) : const Color(0xFF0F1A36),
                      child: CheckboxListTile(
                        value: active,
                        onChanged: (_) => _toggleXi(team, p),
                        title: Text(
                          '${p.name}${p.overseas ? ' ✈' : ''}${p.isRetained ? ' (R)' : ''}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800),
                        ),
                        subtitle: Text(
                          '${p.role} • ★ ${p.rating}${p.statsSummary.isNotEmpty ? ' • ${p.statsSummary}' : ''}',
                          style: const TextStyle(fontSize: 10),
                        ),
                        secondary: Text(
                          AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode),
                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A)),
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
        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          child: ExpansionTile(
            leading: CircleAvatar(
              backgroundColor: AuctionFormatters.hexToColor(t.color),
              child: Text(
                t.code,
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w900,
                  color: AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white),
                ),
              ),
            ),
            title: Text(t.name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13)),
            subtitle: Text(
              '${t.players.length} Players • OS ${t.overseasCount} • Left ${AuctionFormatters.formatMoney(t.purse, mode)}',
              style: const TextStyle(fontSize: 10),
            ),
            children: t.players.isEmpty
                ? [const Padding(padding: EdgeInsets.all(12), child: Text('No players bought yet.', style: TextStyle(color: Colors.white54)))]
                : t.players
                    .map(
                      (p) => ListTile(
                        dense: true,
                        title: Text('${p.name}${p.isRetained ? ' [RETAINED]' : ''}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                        subtitle: Text('${p.role} • ★ ${p.rating}${p.statsSummary.isNotEmpty ? ' • ${p.statsSummary}' : ''}', style: const TextStyle(fontSize: 10)),
                        trailing: Text(
                          AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode),
                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF34D399)),
                        ),
                      ),
                    )
                    .toList(),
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
    final c = covered ? const Color(0xFF34D399) : const Color(0xFF64748B);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: c.withOpacity(0.14),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: c.withOpacity(0.6)),
      ),
      child: Text(
        '${covered ? '✓' : '•'} $label',
        style: TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: c),
      ),
    );
  }
}
