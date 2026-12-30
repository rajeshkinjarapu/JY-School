import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../config/app_fonts.dart';
import '../data/ipl_preset.dart';
import '../models/auction_models.dart';

class PlayersDirectoryScreen extends StatefulWidget {
  final bool embedded;
  const PlayersDirectoryScreen({super.key, this.embedded = false});

  @override
  State<PlayersDirectoryScreen> createState() => _PlayersDirectoryScreenState();
}

class _PlayersDirectoryScreenState extends State<PlayersDirectoryScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  List<AuctionPlayer> get _allPlayers => [...IplPreset.buildPlayers(), ...AppConfig.customPlayers];
  final TextEditingController _searchCtrl = TextEditingController();
  String _search = '';
  String _roleFilter = 'ALL'; // ALL, MARQUEE, BAT, WK, AR, BOWL
  String _originFilter = 'ALL'; // ALL, IND, OS
  String _sortBy = 'PRICE_DESC'; // PRICE_DESC, PRICE_ASC, NAME_ASC, MATCHES_DESC

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  String _formatLakhs(int lakhs) {
    if (lakhs >= 100) {
      final cr = lakhs / 100.0;
      if (lakhs % 100 == 0) return '₹${cr.toStringAsFixed(0)} Cr';
      if (lakhs % 10 == 0) return '₹${cr.toStringAsFixed(1)} Cr';
      return '₹${cr.toStringAsFixed(2)} Cr';
    }
    return '₹$lakhs L';
  }

  Color _roleColor(String role) {
    switch (role) {
      case 'BAT':
        return const Color(0xFF2563EB);
      case 'WK':
        return const Color(0xFF7C3AED);
      case 'AR':
        return const Color(0xFF059669);
      case 'BOWL':
        return const Color(0xFFEA580C);
      default:
        return _navy;
    }
  }

  Color _roleBg(String role) {
    switch (role) {
      case 'BAT':
        return const Color(0xFFEFF6FF);
      case 'WK':
        return const Color(0xFFF5F3FF);
      case 'AR':
        return const Color(0xFFECFDF5);
      case 'BOWL':
        return const Color(0xFFFFF7ED);
      default:
        return const Color(0xFFEEF2FF);
    }
  }

  String _playerPhotoUrl(AuctionPlayer p) {
    if (p.photoUrl != null && p.photoUrl!.trim().isNotEmpty) {
      return p.photoUrl!.trim();
    }
    return AppConfig.playerPhotoUrl(p.name);
  }

  String _statSummary(AuctionPlayer p) {
    final s = p.stats;
    if (s == null || s.isEmpty) return p.country;
    final parts = <String>[];
    if (s['sr'] != null) parts.add('SR ${s['sr']}');
    if (s['econ'] != null) parts.add('EC ${s['econ']}');
    return parts.isEmpty ? p.country : parts.join(' • ');
  }

  List<AuctionPlayer> get _filteredPlayers {
    final q = _search.trim().toLowerCase();
    final list = _allPlayers.where((p) {
      if (_roleFilter == 'MARQUEE') {
        if (p.set != 'Marquee') return false;
      } else if (_roleFilter != 'ALL' && p.role != _roleFilter) {
        return false;
      }
      if (_originFilter == 'IND' && p.overseas) return false;
      if (_originFilter == 'OS' && !p.overseas) return false;
      if (q.isNotEmpty) {
        final matchName = p.name.toLowerCase().contains(q);
        final matchCountry = p.country.toLowerCase().contains(q);
        final matchSet = p.set.toLowerCase().contains(q);
        final matchRole = p.role.toLowerCase().contains(q);
        final matchTraits = p.traits.any((t) => t.toLowerCase().contains(q));
        if (!matchName && !matchCountry && !matchSet && !matchRole && !matchTraits) {
          return false;
        }
      }
      return true;
    }).toList();

    list.sort((a, b) {
      switch (_sortBy) {
        case 'PRICE_ASC':
          final cmp = a.basePrice.compareTo(b.basePrice);
          return cmp != 0 ? cmp : a.name.compareTo(b.name);
        case 'NAME_ASC':
          return a.name.compareTo(b.name);
        case 'MATCHES_DESC':
          final am = (a.stats?['m'] as num?)?.toInt() ?? 0;
          final bm = (b.stats?['m'] as num?)?.toInt() ?? 0;
          final cmp = bm.compareTo(am);
          return cmp != 0 ? cmp : b.basePrice.compareTo(a.basePrice);
        case 'RATING_DESC':
          final cmp = b.rating.compareTo(a.rating);
          return cmp != 0 ? cmp : b.basePrice.compareTo(a.basePrice);
        case 'PRICE_DESC':
        default:
          final cmp = b.basePrice.compareTo(a.basePrice);
          return cmp != 0 ? cmp : a.name.compareTo(b.name);
      }
    });
    return list;
  }

  void _showPlayerDetails(AuctionPlayer p) {
    final roleCol = _roleColor(p.role);
    final roleBg = _roleBg(p.role);
    final s = p.stats ?? const {};
    final statRows = <(String, String)>[
      ('Points / Rating', '★ ${p.rating} / 100'),
      ('Base Price', _formatLakhs(p.basePrice)),
      ('Country', p.overseas ? '${p.country} (Overseas)' : '${p.country} (Indian)'),
      ('Auction Set', p.set),
      if (s['m'] != null) ('Matches', '${s['m']}'),
      if (s['r'] != null) ('Runs', '${s['r']}'),
      if (s['w'] != null) ('Wickets', '${s['w']}'),
      if (s['sr'] != null) ('Strike Rate', '${s['sr']}'),
      if (s['econ'] != null) ('Economy', '${s['econ']}'),
    ];

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
      builder: (ctx) => SafeArea(
        bottom: true,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(18, 12, 18, 20),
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
              const SizedBox(height: 14),
              Row(
                children: [
                  _PlayerPhotoThumb(
                    photoUrl: _playerPhotoUrl(p),
                    role: p.role,
                    roleColor: roleCol,
                    roleBg: roleBg,
                    width: 66,
                    height: 80,
                    radius: 16,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                p.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: AppFonts.display(size: 19, color: _ink),
                              ),
                            ),
                            if (p.set == 'Marquee') ...[
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFEF3C7),
                                  borderRadius: BorderRadius.circular(999),
                                  border: Border.all(color: const Color(0xFFFCD34D)),
                                ),
                                child: const Text('MARQUEE', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: Color(0xFF92400E))),
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${p.country} • ${p.overseas ? 'Overseas' : 'Indian'} • ${p.set}',
                          style: const TextStyle(fontSize: 12, color: _muted, fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: _border),
                ),
                child: Column(
                  children: List.generate(statRows.length, (i) {
                    final row = statRows[i];
                    return Container(
                      padding: const EdgeInsets.symmetric(vertical: 9),
                      decoration: BoxDecoration(
                        border: i == statRows.length - 1 ? null : const Border(bottom: BorderSide(color: _border)),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(row.$1, style: const TextStyle(fontSize: 12, color: _muted, fontWeight: FontWeight.w700)),
                          Text(
                            row.$2,
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w900,
                              color: row.$1 == 'Points / Rating'
                                  ? const Color(0xFFB45309)
                                  : (row.$1 == 'Base Price' ? _navy : _ink),
                            ),
                          ),
                        ],
                      ),
                    );
                  }),
                ),
              ),
              if (p.traits.isNotEmpty) ...[
                const SizedBox(height: 14),
                const Text(
                  'PLAYER TRAITS',
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: _muted, letterSpacing: 0.7),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 7,
                  runSpacing: 7,
                  children: p.traits
                      .map(
                        (tr) => Container(
                          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF2FF),
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: _navy.withOpacity(0.18)),
                          ),
                          child: Text(tr, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: _navy)),
                        ),
                      )
                      .toList(),
                ),
              ],
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                height: 46,
                child: FilledButton(
                  onPressed: () => Navigator.pop(ctx),
                  style: FilledButton.styleFrom(
                    backgroundColor: _navy,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  child: const Text('CLOSE', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 0.5)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBody() {
    final total = _allPlayers.length;
    final batCount = _allPlayers.where((p) => p.role == 'BAT').length;
    final wkCount = _allPlayers.where((p) => p.role == 'WK').length;
    final arCount = _allPlayers.where((p) => p.role == 'AR').length;
    final bowlCount = _allPlayers.where((p) => p.role == 'BOWL').length;
    final marqueeCount = _allPlayers.where((p) => p.set == 'Marquee').length;
    final indCount = _allPlayers.where((p) => !p.overseas).length;
    final osCount = _allPlayers.where((p) => p.overseas).length;
    final filtered = _filteredPlayers;

    final roleChips = <(String, String, int)>[
      ('ALL', 'All', total),
      ('MARQUEE', 'Marquee', marqueeCount),
      ('BAT', 'BAT', batCount),
      ('WK', 'WK', wkCount),
      ('AR', 'AR', arCount),
      ('BOWL', 'BOWL', bowlCount),
    ];

    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
            child: Column(
              children: [
                // Search Box
                TextField(
                  controller: _searchCtrl,
                  onChanged: (v) => setState(() => _search = v),
                  style: const TextStyle(color: _ink, fontSize: 13.5, fontWeight: FontWeight.w700),
                  decoration: InputDecoration(
                    hintText: 'Search player, country or trait...',
                    hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12.5, fontWeight: FontWeight.w600),
                    prefixIcon: const Icon(Icons.search_rounded, color: _navy, size: 20),
                    suffixIcon: _search.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.close_rounded, size: 18, color: _muted),
                            onPressed: () {
                              _searchCtrl.clear();
                              setState(() => _search = '');
                            },
                          )
                        : null,
                    filled: true,
                    fillColor: Colors.white,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _border)),
                    focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: _navy, width: 1.6)),
                  ),
                ),
                const SizedBox(height: 10),

                // Role Filter Chips
                SizedBox(
                  height: 36,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: roleChips.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 7),
                    itemBuilder: (_, idx) {
                      final chip = roleChips[idx];
                      final active = _roleFilter == chip.$1;
                      return GestureDetector(
                        onTap: () => setState(() => _roleFilter = chip.$1),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 140),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                          decoration: BoxDecoration(
                            color: active ? _navy : Colors.white,
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: active ? _navy : _border),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                chip.$2,
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w900,
                                  color: active ? Colors.white : _ink,
                                ),
                              ),
                              const SizedBox(width: 5),
                              Text(
                                '${chip.$3}',
                                style: TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w800,
                                  color: active ? _gold : _muted,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(height: 9),

                // Origin Toggle + Sort Row
                Row(
                  children: [
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.all(3),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(11),
                          border: Border.all(color: _border),
                        ),
                        child: Row(
                          children: [
                            _originChip('ALL', 'All'),
                            _originChip('IND', 'IND $indCount'),
                            _originChip('OS', 'OS $osCount'),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      height: 36,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(11),
                        border: Border.all(color: _border),
                      ),
                      child: DropdownButtonHideUnderline(
                        child: DropdownButton<String>(
                          value: _sortBy,
                          icon: const Icon(Icons.sort_rounded, size: 17, color: _navy),
                          style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: _ink),
                          onChanged: (v) {
                            if (v != null) setState(() => _sortBy = v);
                          },
                          items: const [
                            DropdownMenuItem(value: 'RATING_DESC', child: Text('Points High')),
                            DropdownMenuItem(value: 'PRICE_DESC', child: Text('Price High')),
                            DropdownMenuItem(value: 'PRICE_ASC', child: Text('Price Low')),
                            DropdownMenuItem(value: 'NAME_ASC', child: Text('Name A-Z')),
                            DropdownMenuItem(value: 'MATCHES_DESC', child: Text('Matches')),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Showing ${filtered.length} of $total players',
                      style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, color: _ink),
                    ),
                    const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.star_rounded, size: 14, color: Color(0xFFD97706)),
                        SizedBox(width: 3),
                        Text(
                          'Points Shown',
                          style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: Color(0xFFB45309)),
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),

        if (filtered.isEmpty)
          SliverFillRemaining(
            hasScrollBody: false,
            child: Center(
              child: Container(
                margin: const EdgeInsets.all(24),
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: _border),
                ),
                child: const Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.search_off_rounded, size: 36, color: _muted),
                    SizedBox(height: 10),
                    Text('No players match your filter', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: _ink)),
                    SizedBox(height: 4),
                    Text('Try clearing search or switching role/origin.', style: TextStyle(fontSize: 11.5, color: _muted)),
                  ],
                ),
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 28),
            sliver: SliverList.separated(
              itemCount: filtered.length,
              separatorBuilder: (_, __) => const SizedBox(height: 11),
              itemBuilder: (_, idx) {
                final p = filtered[idx];
                final roleCol = _roleColor(p.role);
                final roleBg = _roleBg(p.role);
                final isMarquee = p.set == 'Marquee';
                final stats = p.stats ?? const {};
                final mVal = stats['m'] != null ? '${stats['m']}' : '—';
                final rVal = stats['r'] != null ? '${stats['r']}' : '—';
                final wVal = stats['w'] != null ? '${stats['w']}' : '—';

                return InkWell(
                  borderRadius: BorderRadius.circular(20),
                  onTap: () => _showPlayerDetails(p),
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: isMarquee ? _gold.withOpacity(0.72) : _border,
                        width: isMarquee ? 1.5 : 1.1,
                      ),
                      boxShadow: [
                        BoxShadow(color: _navyDark.withOpacity(0.05), blurRadius: 12, offset: const Offset(0, 4)),
                      ],
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        // Large Crisp Player Portrait Photo + Star Points Badge
                        Stack(
                          clipBehavior: Clip.none,
                          alignment: Alignment.bottomCenter,
                          children: [
                            _PlayerPhotoThumb(
                              photoUrl: _playerPhotoUrl(p),
                              role: p.role,
                              roleColor: roleCol,
                              roleBg: roleBg,
                              width: 72,
                              height: 92,
                              radius: 15,
                            ),
                            Positioned(
                              bottom: -6,
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                decoration: BoxDecoration(
                                  color: p.rating >= 90
                                      ? _gold
                                      : p.rating >= 85
                                          ? _emerald
                                          : p.rating >= 78
                                              ? _navy
                                              : const Color(0xFF475569),
                                  borderRadius: BorderRadius.circular(999),
                                  border: Border.all(color: Colors.white, width: 1.6),
                                  boxShadow: [
                                    BoxShadow(
                                      color: _navyDark.withOpacity(0.18),
                                      blurRadius: 6,
                                      offset: const Offset(0, 2),
                                    ),
                                  ],
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(
                                      Icons.star_rounded,
                                      size: 11,
                                      color: p.rating >= 90 ? _navyDark : _gold,
                                    ),
                                    const SizedBox(width: 2),
                                    Text(
                                      '${p.rating}',
                                      style: AppFonts.display(
                                        size: 10.2,
                                        color: p.rating >= 90 ? _navyDark : Colors.white,
                                        height: 1.0,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(width: 12),

                        // Right Column: Name + Price + Role/Country + Boxed Stats Grid
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Flexible(
                                              child: Text(
                                                p.name,
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: AppFonts.display(size: 15.5, color: _ink, letterSpacing: -0.1, tabular: false),
                                              ),
                                            ),
                                            if (isMarquee) ...[
                                              const SizedBox(width: 5),
                                              Container(
                                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                                decoration: BoxDecoration(
                                                  color: const Color(0xFFFEF3C7),
                                                  borderRadius: BorderRadius.circular(999),
                                                  border: Border.all(color: const Color(0xFFFCD34D)),
                                                ),
                                                child: const Text('MQ', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: Color(0xFF92400E))),
                                              ),
                                            ],
                                          ],
                                        ),
                                        const SizedBox(height: 3.5),
                                        Row(
                                          children: [
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                              decoration: BoxDecoration(
                                                color: p.overseas ? const Color(0xFFFEF2F2) : const Color(0xFFECFDF5),
                                                borderRadius: BorderRadius.circular(5),
                                              ),
                                              child: Text(
                                                p.overseas ? 'OS' : 'IND',
                                                style: TextStyle(
                                                  fontSize: 8.5,
                                                  fontWeight: FontWeight.w900,
                                                  color: p.overseas ? const Color(0xFFDC2626) : _emerald,
                                                ),
                                              ),
                                            ),
                                            const SizedBox(width: 5),
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                              decoration: BoxDecoration(
                                                color: roleBg,
                                                borderRadius: BorderRadius.circular(5),
                                              ),
                                              child: Text(
                                                p.role,
                                                style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: roleCol),
                                              ),
                                            ),
                                            const SizedBox(width: 6),
                                            Expanded(
                                              child: Text(
                                                _statSummary(p),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: const TextStyle(fontSize: 10.5, color: _muted, fontWeight: FontWeight.w700),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 7),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFEEF2FF),
                                      borderRadius: BorderRadius.circular(10),
                                      border: Border.all(color: _navy.withOpacity(0.18)),
                                    ),
                                    child: Text(
                                      _formatLakhs(p.basePrice),
                                      style: AppFonts.display(size: 11.5, color: _navy),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 10),

                              // Clean Boxed Stats Grid: MATCHES | RUNS | WICKETS
                              Row(
                                children: [
                                  Expanded(child: _StatTileBox(label: 'MATCHES', value: mVal, accent: _navy)),
                                  const SizedBox(width: 6),
                                  Expanded(child: _StatTileBox(label: 'RUNS', value: rVal, accent: const Color(0xFF2563EB))),
                                  const SizedBox(width: 6),
                                  Expanded(child: _StatTileBox(label: 'WICKETS', value: wVal, accent: _emerald)),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
      ],
    );
  }

  Widget _originChip(String value, String label) {
    final active = _originFilter == value;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _originFilter = value),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 140),
          padding: const EdgeInsets.symmetric(vertical: 6),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: active ? _navy : Colors.transparent,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: active ? Colors.white : _muted),
          ),
        ),
      ),
    );
  }

  Widget _vDiv() => Container(width: 1, height: 26, color: Colors.white.withOpacity(0.14));

  @override
  Widget build(BuildContext context) {
    if (widget.embedded) return _buildBody();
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
                        'Auction Players (212)',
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

class _CountPill extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  const _CountPill({required this.label, required this.value, required this.color});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(value, style: AppFonts.display(size: 16, color: color, height: 1.05)),
          const SizedBox(height: 2),
          Text(
            label,
            style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Color(0xFFCBD5E1), letterSpacing: 0.4),
          ),
        ],
      ),
    );
  }
}

class _PlayerPhotoThumb extends StatelessWidget {
  final String photoUrl;
  final String role;
  final Color roleColor;
  final Color roleBg;
  final double width;
  final double height;
  final double radius;

  const _PlayerPhotoThumb({
    required this.photoUrl,
    required this.role,
    required this.roleColor,
    required this.roleBg,
    required this.width,
    required this.height,
    required this.radius,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: roleBg,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: roleColor.withOpacity(0.32), width: 1.3),
      ),
      clipBehavior: Clip.antiAlias,
      child: Image.network(
        photoUrl,
        width: width,
        height: height,
        fit: BoxFit.cover,
        alignment: Alignment.topCenter,
        errorBuilder: (_, __, ___) => Center(
          child: Text(
            role,
            style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: roleColor),
          ),
        ),
        loadingBuilder: (ctx, child, progress) {
          if (progress == null) return child;
          return Center(
            child: Text(
              role,
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: roleColor.withOpacity(0.6)),
            ),
          );
        },
      ),
    );
  }
}

class _StatTileBox extends StatelessWidget {
  final String label;
  final String value;
  final Color accent;

  const _StatTileBox({
    required this.label,
    required this.value,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6.5),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.05),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 8.0,
              fontWeight: FontWeight.w800,
              color: Color(0xFF64748B),
              letterSpacing: 0.4,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: AppFonts.display(size: 13.5, color: value == '—' ? const Color(0xFF94A3B8) : accent, height: 1.05),
          ),
        ],
      ),
    );
  }
}
