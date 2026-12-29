import 'package:flutter/material.dart';
import '../models/auction_models.dart';
import '../utils/formatters.dart';

class ResultsScreen extends StatelessWidget {
  final AuctionRoomSnapshot snapshot;
  const ResultsScreen({super.key, required this.snapshot});

  @override
  Widget build(BuildContext context) {
    final evals = snapshot.evaluations;
    final topBuys = snapshot.topBuys;
    final mode = snapshot.rules.currencyMode;

    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 72,
        title: const Text('Squad Leaderboard & Summary', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 19)),
      ),
      body: SafeArea(
        bottom: true,
        child: ListView(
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
                          const Text('LEADING FRANCHISE', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.black54)),
                          Text(
                            evals.first.name,
                            style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: Colors.black),
                          ),
                          Text(
                            'Score ${evals.first.overallScore}/100 • ${evals.first.playerCount} Players • Left ${AuctionFormatters.formatMoney(evals.first.purseLeft, mode)}',
                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Colors.black87),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            const SizedBox(height: 16),

            if (topBuys.isNotEmpty) ...[
              const Text('Top Most Expensive Buys', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A))),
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

            const Text('All Franchises Evaluation', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A))),
            const SizedBox(height: 8),
            ...List.generate(evals.length, (idx) {
              final e = evals[idx];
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
                            radius: 16,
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
                                Text('${e.ownerName} • ${e.playerCount} Players • Left ${AuctionFormatters.formatMoney(e.purseLeft, mode)}',
                                    style: const TextStyle(fontSize: 10, color: Colors.white60)),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: const Color(0x33F5B700),
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(color: const Color(0xFFF5B700)),
                            ),
                            child: Text(
                              '${e.overallScore}/100',
                              style: const TextStyle(fontWeight: FontWeight.w900, color: Color(0xFFFDE68A), fontSize: 12),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'BAT: ${e.bat}   •   BOWL: ${e.bowl}   •   AR: ${e.ar}   •   WK: ${e.wk}   •   OS: ${e.overseas}   •   Avg ★ ${e.avgRating}',
                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Colors.white70),
                      ),
                    ],
                  ),
                ),
              );
            }),
          ],
        ),
      ),
    );
  }
}
