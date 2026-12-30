import 'dart:io';
import 'dart:ui' as ui;
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import '../models/auction_models.dart';
import '../utils/formatters.dart';
import '../widgets/team_logo_badge.dart';
import 'results_screen.dart';

class WinnerScreen extends StatefulWidget {
  final AuctionRoomSnapshot snapshot;
  final String? userTeamId;
  final Future<AuctionRoomSnapshot> Function({
    required String fromTeamId,
    required String toTeamId,
    required List<String> offerIds,
    required List<String> requestIds,
  })? onExecuteTrade;
  final Future<void> Function()? onDeleteRoom;

  const WinnerScreen({
    super.key,
    required this.snapshot,
    this.userTeamId,
    this.onExecuteTrade,
    this.onDeleteRoom,
  });

  @override
  State<WinnerScreen> createState() => _WinnerScreenState();
}

class _WinnerScreenState extends State<WinnerScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  final GlobalKey _posterKey = GlobalKey();
  bool _posterMode = false;
  bool _sharingImage = false;

  String _buildShareText() {
    final r = widget.snapshot;
    final evals = r.evaluations;
    final mode = r.rules.currencyMode;
    final buf = StringBuffer();
    buf.writeln('🏆 *${r.name} — FINAL RESULT*');
    buf.writeln('━━━━━━━━━━━━━━━━━━━━');

    if (evals.isNotEmpty) {
      final w = evals.first;
      if (w.qualified) {
        buf.writeln('👑 *CHAMPION: ${w.name} (${w.code})*');
        buf.writeln('Manager: ${w.ownerName}');
        buf.writeln('Score: ${w.overallScore}/100  •  Grade: ${w.grade}');
        buf.writeln('Title: ${w.title}');
        if (w.slogan.isNotEmpty) buf.writeln('#${w.slogan.replaceAll(' ', '')}');
      } else {
        buf.writeln('⚠️ No team met the minimum squad size (${r.rules.minSquad} players).');
      }
      buf.writeln('');
      buf.writeln('📊 *Final Standings:*');
      for (int i = 0; i < evals.length && i < 10; i++) {
        final e = evals[i];
        final medal = i == 0 && e.qualified
            ? '🥇'
            : i == 1 && e.qualified
                ? '🥈'
                : i == 2 && e.qualified
                    ? '🥉'
                    : '${i + 1}.';
        final status = e.qualified ? '${e.grade} • ${e.overallScore}/100' : 'Incomplete (${e.playerCount}/${r.rules.minSquad})';
        buf.writeln('$medal ${e.code} (${e.ownerName}) — $status');
      }
    }

    if (r.prizePool != null && r.prizePool!.grossPool > 0) {
      final pp = r.prizePool!;
      buf.writeln('');
      if (pp.resultStatus == 'REFUNDED') {
        buf.writeln('No qualified winner — entry coins refunded.');
      } else if (pp.winners.isNotEmpty) {
        buf.writeln('Prize Pool: ${pp.netPrize} Coins (Pool ${pp.grossPool} - ${pp.commissionPct}% Fee ${pp.adminFee})');
        for (final w in pp.winners) {
          buf.writeln('  #${w.rank} ${w.teamCode ?? ''} (${w.ownerName ?? ''}): +${w.coins} Coins (${w.pct}%)');
        }
      } else {
        buf.writeln('Prize Won: +${pp.netPrize} Coins (Pool ${pp.grossPool} - ${pp.commissionPct}% Fee ${pp.adminFee})');
      }
    }

    if (r.topBuys.isNotEmpty) {
      final top = r.topBuys.first;
      buf.writeln('');
      buf.writeln('🔥 *Most Expensive Buy:* ${top.name} → ${top.soldToTeamCode ?? ''} (${AuctionFormatters.formatMoney(top.soldPrice ?? 0, mode)})');
    }

    buf.writeln('');
    buf.writeln('Players Sold: ${r.soldCount}/${r.totalCount}');
    buf.writeln('Powered by IPL Auction');
    return buf.toString();
  }

  Future<void> _copyShareText() async {
    final text = _buildShareText();
    await Clipboard.setData(ClipboardData(text: text));
    if (!mounted) return;
    HapticFeedback.mediumImpact();
    showDialog(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: const Row(
            children: [
              Icon(Icons.check_circle_rounded, color: _emerald, size: 22),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Result Copied to Share!',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink),
                ),
              ),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Paste this summary directly into WhatsApp, Telegram, or your group chat:',
                style: TextStyle(fontSize: 11.5, color: _muted, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 10),
              Container(
                width: double.infinity,
                constraints: const BoxConstraints(maxHeight: 210),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: _border),
                ),
                child: SingleChildScrollView(
                  child: Text(
                    text,
                    style: const TextStyle(fontSize: 11.5, height: 1.4, color: _ink, fontWeight: FontWeight.w600),
                  ),
                ),
              ),
            ],
          ),
          actions: [
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _navy, foregroundColor: _gold),
              onPressed: () => Navigator.pop(ctx),
              child: const Text('DONE', style: TextStyle(fontWeight: FontWeight.w900)),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _shareResult() async {
    if (_sharingImage) return;
    final caption = _buildShareText();

    if (kIsWeb) {
      await _copyShareText();
      return;
    }

    setState(() => _sharingImage = true);
    try {
      await WidgetsBinding.instance.endOfFrame;
      final boundary = _posterKey.currentContext?.findRenderObject() as RenderRepaintBoundary?;
      if (boundary == null) {
        await _copyShareText();
        return;
      }

      final ui.Image image = await boundary.toImage(pixelRatio: 3.0);
      final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
      if (byteData == null) {
        await _copyShareText();
        return;
      }

      final pngBytes = byteData.buffer.asUint8List();
      final dir = await getTemporaryDirectory();
      final safeCode = widget.snapshot.code.replaceAll(RegExp(r'[^a-zA-Z0-9]'), '');
      final file = File('${dir.path}/champion_${safeCode}_${DateTime.now().millisecondsSinceEpoch}.png');
      await file.writeAsBytes(pngBytes, flush: true);

      HapticFeedback.mediumImpact();
      await Share.shareXFiles(
        [XFile(file.path, mimeType: 'image/png')],
        text: caption,
        subject: '${widget.snapshot.name} — Auction Champion',
      );
    } catch (_) {
      if (mounted) await _copyShareText();
    } finally {
      if (mounted) setState(() => _sharingImage = false);
    }
  }

  void _openFullResults() {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ResultsScreen(
          snapshot: widget.snapshot,
          userTeamId: widget.userTeamId,
          onExecuteTrade: widget.onExecuteTrade,
        ),
      ),
    );
  }

  Future<void> _confirmDeleteRoom() async {
    final onDelete = widget.onDeleteRoom;
    if (onDelete == null) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Text('Delete Room?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text(
            'Permanently delete "${widget.snapshot.name}" (${widget.snapshot.code})?',
            style: const TextStyle(color: _muted),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626), foregroundColor: Colors.white),
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Delete'),
            ),
          ],
        ),
      ),
    );
    if (ok != true) return;
    try {
      await onDelete();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Room ${widget.snapshot.code} deleted')),
      );
      Navigator.of(context).popUntil((route) => route.isFirst);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed: $e'), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.snapshot;
    final evals = r.evaluations;
    final winner = evals.isNotEmpty ? evals.first : null;
    final winnerTeam = winner == null
        ? null
        : r.teams.cast<AuctionTeam?>().firstWhere((t) => t?.id == winner.teamId, orElse: () => null);
    final mode = r.rules.currencyMode;
    final second = evals.length > 1 ? evals[1] : null;
    final third = evals.length > 2 ? evals[2] : null;
    final championStars = winnerTeam == null
        ? const <AuctionPlayer>[]
        : ([...winnerTeam.players]..sort((a, b) => b.rating.compareTo(a.rating))).take(6).toList();
    final qualifiedEvals = evals.where((e) => e.qualified).toList();
    final moneyball = qualifiedEvals.isEmpty
        ? null
        : ([...qualifiedEvals]..sort((a, b) => b.purseLeft.compareTo(a.purseLeft))).first;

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
        backgroundColor: _posterMode ? _navyDark : _bgCanvas,
        appBar: PreferredSize(
          preferredSize: const Size.fromHeight(78),
          child: Container(
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [_navyDark, _navy]),
              border: const Border(bottom: BorderSide(color: _gold, width: 3)),
              boxShadow: [
                BoxShadow(
                  color: _navyDark.withOpacity(0.2),
                  blurRadius: 14,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 24),
                      onPressed: () => Navigator.pop(context),
                    ),
                    const Expanded(
                      child: Text(
                        'Auction Champion',
                        style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: Colors.white),
                      ),
                    ),
                    IconButton(
                      onPressed: () => setState(() => _posterMode = !_posterMode),
                      icon: Icon(
                        _posterMode ? Icons.list_alt_rounded : Icons.photo_size_select_actual_rounded,
                        color: _gold,
                        size: 22,
                      ),
                      tooltip: _posterMode ? 'Full View' : 'Poster View (Screenshot)',
                    ),
                    IconButton(
                      onPressed: _copyShareText,
                      icon: const Icon(Icons.copy_rounded, color: Colors.white70, size: 20),
                      tooltip: 'Copy Text Summary',
                    ),
                    IconButton(
                      onPressed: _sharingImage ? null : _shareResult,
                      icon: _sharingImage
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF6EE7B7)),
                            )
                          : const Icon(Icons.share_rounded, color: Color(0xFF6EE7B7), size: 22),
                      tooltip: 'Share Champion Card Image',
                    ),
                    if (widget.onDeleteRoom != null)
                      PopupMenuButton<String>(
                        color: Colors.white,
                        elevation: 8,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        icon: const Icon(Icons.more_vert_rounded, color: Colors.white, size: 22),
                        tooltip: 'More Options',
                        onSelected: (v) {
                          if (v == 'delete') _confirmDeleteRoom();
                        },
                        itemBuilder: (_) => const [
                          PopupMenuItem<String>(
                            value: 'delete',
                            child: Row(
                              children: [
                                Icon(Icons.delete_outline_rounded, size: 19, color: Color(0xFFDC2626)),
                                SizedBox(width: 10),
                                Text(
                                  'Delete Room',
                                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: Color(0xFFDC2626)),
                                ),
                              ],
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
        body: Column(
          children: [
            Expanded(
              child: ListView(
                padding: EdgeInsets.fromLTRB(16, _posterMode ? 28 : 16, 16, 20),
                children: [
                  // 1. GRAND CHAMPION POSTER CARD (Wrapped in RepaintBoundary for 3x HD PNG Share!)
                  if (winner != null)
                    RepaintBoundary(
                      key: _posterKey,
                      child: _buildChampionPoster(r, winner, mode),
                    ),
                  if (r.prizePool != null && r.prizePool!.grossPool > 0) ...[
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: r.prizePool!.resultStatus == 'REFUNDED'
                              ? [const Color(0xFFFEF2F2), Colors.white]
                              : [const Color(0xFFECFDF5), const Color(0xFFFFFBEB)],
                        ),
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(
                          color: r.prizePool!.resultStatus == 'REFUNDED'
                              ? const Color(0xFFFCA5A5)
                              : _emerald.withOpacity(0.55),
                          width: 1.4,
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            r.prizePool!.resultStatus == 'REFUNDED' ? Icons.replay_rounded : Icons.monetization_on_rounded,
                            color: r.prizePool!.resultStatus == 'REFUNDED' ? const Color(0xFFDC2626) : _gold,
                            size: 28,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  r.prizePool!.resultStatus == 'REFUNDED'
                                      ? 'Entry Coins Refunded'
                                      : '${r.prizePool!.netPrize} Coins ${r.prizePool!.settled ? 'Prize Pool Credited!' : 'Net Prize Pool'}',
                                  style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: _ink),
                                ),
                                Text(
                                  r.prizePool!.resultStatus == 'REFUNDED'
                                      ? 'No team reached minimum squad (${r.rules.minSquad}).'
                                      : 'Pool ${r.prizePool!.grossPool} − ${r.prizePool!.commissionPct}% Admin Fee (${r.prizePool!.adminFee})',
                                  style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: _muted),
                                ),
                                if (r.prizePool!.resultStatus != 'REFUNDED' && r.prizePool!.winners.isNotEmpty)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 6),
                                    child: Wrap(
                                      spacing: 6,
                                      runSpacing: 4,
                                      children: r.prizePool!.winners
                                          .map(
                                            (w) => Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                              decoration: BoxDecoration(
                                                color: Colors.white,
                                                borderRadius: BorderRadius.circular(999),
                                                border: Border.all(
                                                  color: w.rank == 1 ? _gold : _emerald.withOpacity(0.45),
                                                ),
                                              ),
                                              child: Text(
                                                '#${w.rank} ${w.teamCode ?? ''}: +${w.coins}',
                                                style: TextStyle(
                                                  fontSize: 10.5,
                                                  fontWeight: FontWeight.w900,
                                                  color: w.rank == 1 ? const Color(0xFF92400E) : _emerald,
                                                ),
                                              ),
                                            ),
                                          )
                                          .toList(),
                                    ),
                                  )
                                else if (r.prizePool!.resultStatus != 'REFUNDED' && r.prizePool!.payoutPlan.isNotEmpty)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 5),
                                    child: Text(
                                      r.prizePool!.payoutPlan
                                          .map((s) => '#${s.rank}: ${s.coins} (${s.pct}%)')
                                          .join('  •  '),
                                      style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: _emerald),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 16),

                  // 2. #1 / #2 / #3 VICTORY PODIUM
                  if (evals.length >= 2) ...[
                    _buildPodium(winner!, second, third),
                    const SizedBox(height: 16),
                  ],

                  if (!_posterMode) ...[
                    // Moneyball Master Award (Smartest Spender — Qualified team with highest purse left!)
                    if (moneyball != null && moneyball.purseLeft > 0) ...[
                      Container(
                        margin: const EdgeInsets.only(bottom: 14),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(colors: [Color(0xFFECFDF5), Colors.white]),
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: _emerald.withOpacity(0.45), width: 1.3),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 42,
                              height: 42,
                              decoration: BoxDecoration(
                                color: _emerald.withOpacity(0.14),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Icon(Icons.savings_rounded, color: _emerald, size: 22),
                            ),
                            const SizedBox(width: 11),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'MONEYBALL MASTER • SMARTEST SPENDER',
                                    style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: _emerald, letterSpacing: 0.6),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${moneyball.name} (${moneyball.code})',
                                    style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: _ink),
                                  ),
                                  Text(
                                    'Saved ${AuctionFormatters.formatMoney(moneyball.purseLeft, mode)}${moneyball.purseBonus > 0 ? ' • +${moneyball.purseBonus} PTS Bonus' : ''}',
                                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: _muted),
                                  ),
                                ],
                              ),
                            ),
                            TeamLogoBadge(
                              code: moneyball.code,
                              hexColor: moneyball.color,
                              textHexColor: moneyball.textColor,
                              size: 38,
                              roundedCard: true,
                            ),
                          ],
                        ),
                      ),
                    ],

                    // 3. Most Expensive Buys
                    if (r.topBuys.isNotEmpty) ...[
                      const Text(
                        'Most Expensive Buys',
                        style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: _ink),
                      ),
                      const SizedBox(height: 8),
                      ...r.topBuys.take(3).map(
                            (p) => Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: _border),
                              ),
                              child: Row(
                                children: [
                                  const CircleAvatar(
                                    radius: 17,
                                    backgroundColor: Color(0xFFFEF3C7),
                                    child: Icon(Icons.local_fire_department_rounded, color: Color(0xFFD97706), size: 18),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(p.name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13, color: _ink)),
                                        Text(
                                          '${p.soldToTeamCode ?? ''} • ${AuctionFormatters.roleLabel(p.role)}',
                                          style: const TextStyle(fontSize: 10.5, color: _muted, fontWeight: FontWeight.w700),
                                        ),
                                      ],
                                    ),
                                  ),
                                  Text(
                                    AuctionFormatters.formatMoney(p.soldPrice ?? 0, mode),
                                    style: const TextStyle(fontWeight: FontWeight.w900, color: _emerald, fontSize: 13),
                                  ),
                                ],
                              ),
                            ),
                          ),
                      const SizedBox(height: 10),
                    ],

                    // 4. Champion Star Players
                    if (championStars.isNotEmpty) ...[
                      Text(
                        '${winner!.code} Star Picks',
                        style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: _ink),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 7,
                        runSpacing: 7,
                        children: championStars
                            .map(
                              (p) => Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(color: _border),
                                ),
                                child: Text(
                                  '${p.name}  ★${p.rating}',
                                  style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _ink),
                                ),
                              ),
                            )
                            .toList(),
                      ),
                      const SizedBox(height: 14),
                    ],

                    // 5. Full Standings List
                    const Text(
                      'Final Standings',
                      style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: _ink),
                    ),
                    const SizedBox(height: 8),
                    ...List.generate(evals.length, (idx) {
                      final e = evals[idx];
                      final accent = AuctionFormatters.hexToColor(e.color, fallback: _navy);
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: idx == 0 && e.qualified ? _gold : _border, width: idx == 0 && e.qualified ? 1.8 : 1),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: IntrinsicHeight(
                          child: Row(
                            children: [
                              Container(width: 5, color: accent),
                              Expanded(
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 10),
                                  child: Row(
                                    children: [
                                      SizedBox(
                                        width: 24,
                                        child: Text(
                                          '#${idx + 1}',
                                          style: TextStyle(
                                            fontSize: 12.5,
                                            fontWeight: FontWeight.w900,
                                            color: idx == 0 && e.qualified ? const Color(0xFFB45309) : _muted,
                                          ),
                                        ),
                                      ),
                                      TeamLogoBadge(code: e.code, hexColor: e.color, textHexColor: e.textColor, size: 36, roundedCard: true),
                                      const SizedBox(width: 10),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              '${e.name} (${e.code})',
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: _ink),
                                            ),
                                            Text(
                                              e.qualified
                                                  ? '${e.ownerName} • ${e.playerCount} players'
                                                  : '${e.ownerName} • Incomplete (${e.playerCount}/${r.rules.minSquad})',
                                              style: TextStyle(
                                                fontSize: 10,
                                                fontWeight: FontWeight.w700,
                                                color: e.qualified ? _muted : const Color(0xFFDC2626),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                                        decoration: BoxDecoration(
                                          color: e.qualified ? const Color(0xFFECFDF5) : const Color(0xFFFEF2F2),
                                          borderRadius: BorderRadius.circular(10),
                                        ),
                                        child: Text(
                                          e.qualified ? '${e.grade} • ${e.overallScore}' : 'N/Q',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w900,
                                            color: e.qualified ? _emerald : const Color(0xFFDC2626),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    }),
                  ] else
                    const Padding(
                      padding: EdgeInsets.only(top: 12),
                      child: Text(
                        'Take a screenshot to share on WhatsApp Status or Instagram!',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 11.5, color: Colors.white60, fontWeight: FontWeight.w700),
                      ),
                    ),
                ],
              ),
            ),

            // Sticky SafeArea Bottom Action Bar
            if (!_posterMode)
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  border: const Border(top: BorderSide(color: _border)),
                  boxShadow: [
                    BoxShadow(color: _navyDark.withOpacity(0.08), blurRadius: 16, offset: const Offset(0, -4)),
                  ],
                ),
                child: SafeArea(
                  bottom: true,
                  top: false,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(14, 10, 14, 12),
                    child: Row(
                      children: [
                        Expanded(
                          child: SizedBox(
                            height: 52,
                            child: OutlinedButton.icon(
                              onPressed: _openFullResults,
                              style: OutlinedButton.styleFrom(
                                foregroundColor: _navy,
                                side: const BorderSide(color: _navy, width: 1.5),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                              ),
                              icon: const Icon(Icons.leaderboard_rounded, size: 19),
                              label: const Text('RATINGS & XI', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900)),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: SizedBox(
                            height: 52,
                            child: FilledButton.icon(
                              onPressed: _sharingImage ? null : _shareResult,
                              style: FilledButton.styleFrom(
                                backgroundColor: _emerald,
                                foregroundColor: Colors.white,
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                              ),
                              icon: _sharingImage
                                  ? const SizedBox(
                                      width: 17,
                                      height: 17,
                                      child: CircularProgressIndicator(strokeWidth: 2.2, color: Colors.white),
                                    )
                                  : const Icon(Icons.share_rounded, size: 19),
                              label: Text(
                                _sharingImage ? 'PREPARING...' : 'SHARE CARD',
                                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900),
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

  Widget _buildChampionPoster(AuctionRoomSnapshot r, SquadEvaluation winner, String mode) {
    final accent = AuctionFormatters.hexToColor(winner.color, fallback: _gold);
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 22, 20, 20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [_navyDark, const Color(0xFF132E74), accent.withOpacity(0.55)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: _gold, width: 2.2),
        boxShadow: [
          BoxShadow(color: _gold.withOpacity(0.26), blurRadius: 24, offset: const Offset(0, 10)),
        ],
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 5),
            decoration: BoxDecoration(
              color: winner.qualified ? _gold : const Color(0xFFDC2626),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  winner.qualified ? Icons.emoji_events_rounded : Icons.warning_amber_rounded,
                  size: 16,
                  color: winner.qualified ? _navyDark : Colors.white,
                ),
                const SizedBox(width: 6),
                Text(
                  winner.qualified ? 'AUCTION CHAMPION' : 'NO QUALIFIED WINNER',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.9,
                    color: winner.qualified ? _navyDark : Colors.white,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          TeamLogoBadge(
            code: winner.code,
            hexColor: winner.color,
            textHexColor: winner.textColor,
            size: 96,
            padding: const EdgeInsets.all(8),
            roundedCard: true,
          ),
          const SizedBox(height: 12),
          Text(
            winner.name,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: -0.2),
          ),
          const SizedBox(height: 3),
          Text(
            'Manager: ${winner.ownerName}',
            style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Color(0xFFFDE68A)),
          ),
          if (winner.qualified && winner.slogan.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 5),
              child: Text(
                winner.slogan.toUpperCase(),
                style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFF6EE7B7), letterSpacing: 1.2),
              ),
            ),
          const SizedBox(height: 16),
          Row(
            children: [
              _PosterStat(label: 'SCORE', value: '${winner.overallScore}/100', gold: true),
              _PosterStat(label: 'GRADE', value: winner.qualified ? winner.grade : 'N/Q'),
              _PosterStat(label: 'PLAYERS', value: '${winner.playerCount}'),
              _PosterStat(label: 'SPENT', value: AuctionFormatters.formatMoney(winner.spent, mode)),
            ],
          ),
          const SizedBox(height: 14),
          Text(
            '${r.name}  •  Cricket Auction Live',
            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Colors.white54, letterSpacing: 0.6),
          ),
        ],
      ),
    );
  }

  Widget _buildPodium(SquadEvaluation first, SquadEvaluation? second, SquadEvaluation? third) {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 16, 12, 12),
      decoration: BoxDecoration(
        color: _posterMode ? Colors.white.withOpacity(0.08) : Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: _posterMode ? Colors.white24 : _border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: second != null
                ? _PodiumBlock(eval: second, rank: 2, height: 68, color: const Color(0xFF94A3B8), darkBg: _posterMode)
                : const SizedBox.shrink(),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _PodiumBlock(eval: first, rank: 1, height: 92, color: _gold, darkBg: _posterMode),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: third != null
                ? _PodiumBlock(eval: third, rank: 3, height: 54, color: const Color(0xFFD97706), darkBg: _posterMode)
                : const SizedBox.shrink(),
          ),
        ],
      ),
    );
  }
}

class _PosterStat extends StatelessWidget {
  final String label;
  final String value;
  final bool gold;
  const _PosterStat({required this.label, required this.value, this.gold = false});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 3),
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
        decoration: BoxDecoration(
          color: Colors.white.withOpacity(0.1),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.white24),
        ),
        child: Column(
          children: [
            Text(label, style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Colors.white70, letterSpacing: 0.6)),
            const SizedBox(height: 2),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: gold ? const Color(0xFFF5B700) : Colors.white),
            ),
          ],
        ),
      ),
    );
  }
}

class _PodiumBlock extends StatelessWidget {
  final SquadEvaluation eval;
  final int rank;
  final double height;
  final Color color;
  final bool darkBg;

  const _PodiumBlock({
    required this.eval,
    required this.rank,
    required this.height,
    required this.color,
    required this.darkBg,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        TeamLogoBadge(code: eval.code, hexColor: eval.color, textHexColor: eval.textColor, size: rank == 1 ? 48 : 38, roundedCard: true),
        const SizedBox(height: 5),
        Text(
          eval.code,
          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: darkBg ? Colors.white : const Color(0xFF0F172A)),
        ),
        const SizedBox(height: 5),
        Container(
          height: height,
          width: double.infinity,
          decoration: BoxDecoration(
            color: color.withOpacity(rank == 1 ? 0.92 : 0.78),
            borderRadius: const BorderRadius.vertical(top: Radius.circular(14)),
          ),
          alignment: Alignment.center,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                '#$rank',
                style: TextStyle(fontSize: rank == 1 ? 22 : 17, fontWeight: FontWeight.w900, color: const Color(0xFF0A1638)),
              ),
              Text(
                eval.qualified ? '${eval.overallScore}/100' : 'N/Q',
                style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Color(0xFF0A1638)),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
