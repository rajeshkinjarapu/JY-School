import 'package:flutter/material.dart';
import '../models/auction_models.dart';

class RoomsScreen extends StatefulWidget {
  final List<PublicRoomSummary> rooms;
  final bool loading;
  final bool? serverOnline;
  final Future<void> Function() onRefresh;
  final void Function(PublicRoomSummary room) onOpenRoom;
  final VoidCallback onHostRoom;

  const RoomsScreen({
    super.key,
    required this.rooms,
    required this.loading,
    required this.serverOnline,
    required this.onRefresh,
    required this.onOpenRoom,
    required this.onHostRoom,
  });

  @override
  State<RoomsScreen> createState() => _RoomsScreenState();
}

class _RoomsScreenState extends State<RoomsScreen> {
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _indigo = Color(0xFF1E3A8A);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _borderStrong = Color(0xFFCBD5E1);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);
  static const _emeraldBright = Color(0xFF10B981);
  static const _blue = Color(0xFF2563EB);
  static const _amber = Color(0xFFD97706);

  final TextEditingController _searchCtrl = TextEditingController();
  String _filter = 'ALL'; // ALL | LIVE | LOBBY | COMPLETED
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  bool _isLiveStatus(String s) =>
      s == 'LIVE' || s == 'PAUSED' || s == 'SOLD_FLASH' || s == 'UNSOLD_FLASH';

  List<PublicRoomSummary> get _filteredRooms {
    final q = _query.trim().toLowerCase();
    return widget.rooms.where((r) {
      if (_filter == 'LIVE' && !_isLiveStatus(r.status)) return false;
      if (_filter == 'LOBBY' && r.status != 'LOBBY') return false;
      if (_filter == 'COMPLETED' && r.status != 'COMPLETED') return false;
      if (q.isNotEmpty) {
        final matchName = r.name.toLowerCase().contains(q);
        final matchCode = r.code.toLowerCase().contains(q);
        final matchHost = r.hostName.toLowerCase().contains(q);
        final matchWinner = (r.winnerName ?? '').toLowerCase().contains(q) ||
            (r.winnerTeamCode ?? '').toLowerCase().contains(q);
        if (!matchName && !matchCode && !matchHost && !matchWinner) return false;
      }
      return true;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final allCount = widget.rooms.length;
    final liveCount = widget.rooms.where((r) => _isLiveStatus(r.status)).length;
    final lobbyCount = widget.rooms.where((r) => r.status == 'LOBBY').length;
    final doneCount = widget.rooms.where((r) => r.status == 'COMPLETED').length;
    final filtered = _filteredRooms;

    return RefreshIndicator(
      color: _navy,
      onRefresh: widget.onRefresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 26),
        children: [
          // Top Summary Filter Tiles
          Row(
            children: [
              _FilterStatCard(
                label: 'ALL',
                count: allCount,
                accent: _navy,
                active: _filter == 'ALL',
                onTap: () => setState(() => _filter = 'ALL'),
              ),
              const SizedBox(width: 7),
              _FilterStatCard(
                label: 'LIVE',
                count: liveCount,
                accent: _emerald,
                active: _filter == 'LIVE',
                onTap: () => setState(() => _filter = 'LIVE'),
              ),
              const SizedBox(width: 7),
              _FilterStatCard(
                label: 'LOBBY',
                count: lobbyCount,
                accent: _blue,
                active: _filter == 'LOBBY',
                onTap: () => setState(() => _filter = 'LOBBY'),
              ),
              const SizedBox(width: 7),
              _FilterStatCard(
                label: 'DONE',
                count: doneCount,
                accent: _amber,
                active: _filter == 'COMPLETED',
                onTap: () => setState(() => _filter = 'COMPLETED'),
              ),
            ],
          ),
          const SizedBox(height: 11),

          // Search + Quick Host Row
          Row(
            children: [
              Expanded(
                child: SizedBox(
                  height: 45,
                  child: TextField(
                    controller: _searchCtrl,
                    onChanged: (v) => setState(() => _query = v),
                    style: const TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: _ink,
                    ),
                    decoration: InputDecoration(
                      hintText: 'Search room, code or creator...',
                      hintStyle: const TextStyle(
                        fontSize: 12,
                        color: Color(0xFF94A3B8),
                        fontWeight: FontWeight.w600,
                      ),
                      prefixIcon: const Icon(Icons.search_rounded, size: 19, color: _navy),
                      suffixIcon: _query.isNotEmpty
                          ? IconButton(
                              onPressed: () {
                                _searchCtrl.clear();
                                setState(() => _query = '');
                              },
                              icon: const Icon(Icons.close_rounded, size: 16, color: _muted),
                            )
                          : null,
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 0),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: const BorderSide(color: _borderStrong, width: 1.1),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: const BorderSide(color: _navy, width: 1.6),
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              SizedBox(
                height: 45,
                child: FilledButton.icon(
                  onPressed: widget.onHostRoom,
                  style: FilledButton.styleFrom(
                    backgroundColor: _gold,
                    foregroundColor: _navyDark,
                    elevation: 2,
                    shadowColor: _gold.withOpacity(0.45),
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  icon: const Icon(Icons.add_circle_rounded, size: 18),
                  label: const Text(
                    'HOST',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 0.4),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 13),

          // Count Header + Refresh Button
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 2),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      width: 4,
                      height: 15,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [_gold, _amber],
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                        ),
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ),
                    const SizedBox(width: 7),
                    Text(
                      _filter == 'ALL'
                          ? 'Public Auction Rooms (${filtered.length})'
                          : '$_filter Rooms (${filtered.length})',
                      style: const TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w900,
                        color: _ink,
                      ),
                    ),
                  ],
                ),
                if (widget.loading)
                  const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(
                        width: 13,
                        height: 13,
                        child: CircularProgressIndicator(strokeWidth: 2, color: _navy),
                      ),
                      SizedBox(width: 6),
                      Text(
                        'Syncing...',
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: _muted),
                      ),
                    ],
                  )
                else
                  InkWell(
                    borderRadius: BorderRadius.circular(999),
                    onTap: widget.onRefresh,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEEF2FF),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: _navy.withOpacity(0.14)),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.refresh_rounded, size: 13.5, color: _navy),
                          SizedBox(width: 3),
                          Text(
                            'Refresh',
                            style: TextStyle(fontSize: 10.8, fontWeight: FontWeight.w800, color: _navy),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 9),

          // Empty State or Vibrant Premium Table
          if (filtered.isEmpty)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 36),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: _borderStrong),
              ),
              child: Column(
                children: [
                  Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFFEEF2FF), Color(0xFFE0E7FF)],
                      ),
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: Icon(
                      widget.serverOnline == false
                          ? Icons.wifi_off_rounded
                          : Icons.meeting_room_outlined,
                      size: 28,
                      color: widget.serverOnline == false ? const Color(0xFFDC2626) : _navy,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    widget.serverOnline == false
                        ? 'Unable to connect to server'
                        : widget.rooms.isEmpty
                            ? 'No public rooms yet'
                            : 'No rooms match this filter',
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w900,
                      color: _ink,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    widget.serverOnline == false
                        ? 'Pull down to retry or play Solo vs Bots offline.'
                        : widget.rooms.isEmpty
                            ? 'Tap "HOST" above to create the first public auction room!'
                            : 'Try switching filter tabs or clearing your search.',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 12,
                      color: _muted,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            )
          else
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: const Color(0xFFB6C6DF), width: 1.3),
                boxShadow: [
                  BoxShadow(
                    color: _navyDark.withOpacity(0.11),
                    blurRadius: 20,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(18.7),
                child: Column(
                  children: [
                    // Vibrant Royal Navy → Indigo Header Bar
                    Container(
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [_navyDark, _indigo, _navy],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        border: Border(bottom: BorderSide(color: _gold, width: 2.5)),
                      ),
                      child: IntrinsicHeight(
                        child: Row(
                          children: [
                            const SizedBox(width: 4.5),
                            _headerCell(
                              'ROOM & HOST',
                              icon: Icons.stadium_rounded,
                              flex: 38,
                              align: Alignment.centerLeft,
                              padLeft: 12,
                            ),
                            _vHeaderDivider(),
                            _headerCell(
                              'TEAMS',
                              icon: Icons.groups_rounded,
                              flex: 15,
                              align: Alignment.center,
                            ),
                            _vHeaderDivider(),
                            _headerCell(
                              'FEE',
                              icon: Icons.monetization_on_rounded,
                              flex: 13,
                              align: Alignment.center,
                            ),
                            _vHeaderDivider(),
                            _headerCell(
                              'ACTION',
                              icon: Icons.bolt_rounded,
                              flex: 20,
                              align: Alignment.center,
                            ),
                          ],
                        ),
                      ),
                    ),
                    // Colorful Room Rows + Gold Champion Footer Strip
                    ...filtered.asMap().entries.map((entry) {
                      final idx = entry.key;
                      final room = entry.value;
                      final isLast = idx == filtered.length - 1;
                      return _buildRoomTableBox(room, idx, isLast);
                    }),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _vHeaderDivider() => Container(width: 1, color: Colors.white.withOpacity(0.16));

  Widget _headerCell(
    String label, {
    required IconData icon,
    required int flex,
    required Alignment align,
    double padLeft = 3,
  }) {
    return Expanded(
      flex: flex,
      child: Padding(
        padding: EdgeInsets.fromLTRB(padLeft, 13, 4, 13),
        child: Align(
          alignment: align,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 11.5, color: _gold),
              const SizedBox(width: 3.5),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 9.2,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildRoomTableBox(PublicRoomSummary r, int idx, bool isLast) {
    final isLive = _isLiveStatus(r.status);
    final isLobby = r.status == 'LOBBY';
    final isCompleted = r.status == 'COMPLETED';
    final progress = r.totalPlayers > 0
        ? (r.soldPlayers / r.totalPlayers).clamp(0.0, 1.0)
        : 0.0;

    Color accent;
    List<Color> iconGrad;
    IconData roomIcon;
    Color statusBg;
    Color statusDot;
    Color statusFg;
    String statusText;
    Color rowTint;
    List<Color> actionGrad;
    Color actionFg;
    Color actionShadow;

    if (isCompleted) {
      accent = _amber;
      iconGrad = const [Color(0xFFFDE047), Color(0xFFD97706)];
      roomIcon = Icons.emoji_events_rounded;
      statusBg = const Color(0xFFFEF3C7);
      statusDot = _amber;
      statusFg = const Color(0xFF92400E);
      statusText = 'COMPLETED';
      rowTint = idx.isEven ? Colors.white : const Color(0xFFFFFCF3);
      actionGrad = const [_navyDark, _indigo];
      actionFg = _gold;
      actionShadow = _navyDark.withOpacity(0.26);
    } else if (isLive) {
      accent = _emeraldBright;
      iconGrad = const [Color(0xFF34D399), Color(0xFF059669)];
      roomIcon = r.status == 'PAUSED' ? Icons.pause_circle_rounded : Icons.sensors_rounded;
      statusBg = const Color(0xFFDCFCE7);
      statusDot = _emerald;
      statusFg = const Color(0xFF065F46);
      statusText = r.status == 'PAUSED' ? 'PAUSED' : 'LIVE';
      rowTint = idx.isEven ? const Color(0xFFFAFFFC) : const Color(0xFFF2FCF7);
      actionGrad = const [Color(0xFF10B981), Color(0xFF047857)];
      actionFg = Colors.white;
      actionShadow = _emerald.withOpacity(0.32);
    } else if (isLobby) {
      accent = _blue;
      iconGrad = const [Color(0xFF60A5FA), Color(0xFF1D4ED8)];
      roomIcon = Icons.meeting_room_rounded;
      statusBg = const Color(0xFFDBEAFE);
      statusDot = _blue;
      statusFg = const Color(0xFF1E40AF);
      statusText = 'LOBBY';
      rowTint = idx.isEven ? const Color(0xFFFBFCFF) : const Color(0xFFF2F7FF);
      actionGrad = const [Color(0xFF2563EB), Color(0xFF1E3A8A)];
      actionFg = Colors.white;
      actionShadow = _blue.withOpacity(0.30);
    } else {
      accent = _muted;
      iconGrad = const [Color(0xFF94A3B8), Color(0xFF475569)];
      roomIcon = Icons.sports_cricket_rounded;
      statusBg = const Color(0xFFF1F5F9);
      statusDot = _muted;
      statusFg = _ink;
      statusText = r.status;
      rowTint = idx.isEven ? Colors.white : const Color(0xFFF8FAFC);
      actionGrad = const [_navy, _navyDark];
      actionFg = _gold;
      actionShadow = _navyDark.withOpacity(0.22);
    }

    return Container(
      decoration: BoxDecoration(
        color: rowTint,
        border: isLast
            ? null
            : const Border(bottom: BorderSide(color: Color(0xFFC5D2E6), width: 2.2)),
      ),
      child: Column(
        children: [
          // Main Spacious 4-Column Row
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Status Color-Coded Left Ribbon
                Container(
                  width: 4.5,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [iconGrad.first, accent],
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                    ),
                  ),
                ),

                // ROOM & HOST Cell
                Expanded(
                  flex: 38,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(9, 14, 7, 14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.center,
                          children: [
                            // Colorful Status Icon Medallion
                            Container(
                              width: 34,
                              height: 34,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  colors: iconGrad,
                                  begin: Alignment.topLeft,
                                  end: Alignment.bottomRight,
                                ),
                                borderRadius: BorderRadius.circular(11),
                                boxShadow: [
                                  BoxShadow(
                                    color: accent.withOpacity(0.28),
                                    blurRadius: 8,
                                    offset: const Offset(0, 3),
                                  ),
                                ],
                              ),
                              child: Icon(
                                roomIcon,
                                size: 18,
                                color: isCompleted ? _navyDark : Colors.white,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    r.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 13.4,
                                      fontWeight: FontWeight.w900,
                                      color: _ink,
                                      height: 1.12,
                                    ),
                                  ),
                                  const SizedBox(height: 2.5),
                                  Row(
                                    children: [
                                      const Icon(
                                        Icons.person_rounded,
                                        size: 12,
                                        color: _indigo,
                                      ),
                                      const SizedBox(width: 2.5),
                                      Expanded(
                                        child: Text(
                                          'By ${r.hostName}',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontSize: 10.4,
                                            fontWeight: FontWeight.w700,
                                            color: Color(0xFF475569),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8.5),
                        Wrap(
                          spacing: 4.5,
                          runSpacing: 3.5,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            // Room Code Pill
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6.5, vertical: 2.5),
                              decoration: BoxDecoration(
                                color: const Color(0xFFE0E7FF),
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: _indigo.withOpacity(0.22)),
                              ),
                              child: Text(
                                r.code,
                                style: const TextStyle(
                                  fontSize: 9.0,
                                  fontWeight: FontWeight.w900,
                                  color: _indigo,
                                  letterSpacing: 0.45,
                                ),
                              ),
                            ),
                            // Status Pill
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6.5, vertical: 2.5),
                              decoration: BoxDecoration(
                                color: statusBg,
                                borderRadius: BorderRadius.circular(999),
                                border: Border.all(color: statusDot.withOpacity(0.32)),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Container(
                                    width: 5.5,
                                    height: 5.5,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: statusDot,
                                    ),
                                  ),
                                  const SizedBox(width: 3.5),
                                  Text(
                                    statusText,
                                    style: TextStyle(
                                      fontSize: 8.4,
                                      fontWeight: FontWeight.w900,
                                      color: statusFg,
                                      letterSpacing: 0.25,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            // Live Voice Badge
                            if (r.liveVoiceEnabled)
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 2.5),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFE0F2FE),
                                  borderRadius: BorderRadius.circular(6),
                                  border: Border.all(color: const Color(0xFF7DD3FC)),
                                ),
                                child: const Icon(
                                  Icons.headset_mic_rounded,
                                  size: 11,
                                  color: Color(0xFF0369A1),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),

                const VerticalDivider(width: 1, thickness: 1, color: _border),

                // TEAMS / SOLD Cell with Mini Progress Bar
                Expanded(
                  flex: 15,
                  child: Container(
                    color: const Color(0xFFF6F9FF).withOpacity(0.75),
                    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 12),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          '${r.humanTeams}/${r.teamsCount}',
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w900,
                            color: _navy,
                            height: 1.05,
                          ),
                        ),
                        const SizedBox(height: 1.5),
                        const Text(
                          'TEAMS',
                          style: TextStyle(
                            fontSize: 7.4,
                            fontWeight: FontWeight.w800,
                            color: _muted,
                            letterSpacing: 0.35,
                          ),
                        ),
                        const SizedBox(height: 6),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(999),
                          child: SizedBox(
                            height: 4,
                            width: 44,
                            child: LinearProgressIndicator(
                              value: progress,
                              backgroundColor: const Color(0xFFDBEAFE),
                              valueColor: AlwaysStoppedAnimation<Color>(
                                isCompleted ? _amber : _emeraldBright,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          '${r.soldPlayers}/${r.totalPlayers}',
                          style: const TextStyle(
                            fontSize: 8.8,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF475569),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                const VerticalDivider(width: 1, thickness: 1, color: _border),

                // FEE Cell (Vibrant Gradient Pill!)
                Expanded(
                  flex: 13,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 12),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4.5),
                          decoration: BoxDecoration(
                            gradient: r.entryFee == 0
                                ? const LinearGradient(
                                    colors: [Color(0xFF10B981), Color(0xFF059669)],
                                    begin: Alignment.topLeft,
                                    end: Alignment.bottomRight,
                                  )
                                : const LinearGradient(
                                    colors: [Color(0xFFFDE047), Color(0xFFF59E0B)],
                                    begin: Alignment.topLeft,
                                    end: Alignment.bottomRight,
                                  ),
                            borderRadius: BorderRadius.circular(8),
                            boxShadow: [
                              BoxShadow(
                                color: (r.entryFee == 0 ? _emerald : _amber).withOpacity(0.28),
                                blurRadius: 6,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Text(
                            r.entryFee == 0 ? 'FREE' : '${r.entryFee} C',
                            style: TextStyle(
                              fontSize: 9.2,
                              fontWeight: FontWeight.w900,
                              color: r.entryFee == 0 ? Colors.white : _navyDark,
                              letterSpacing: 0.25,
                            ),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          r.entryFee == 0 ? 'ENTRY' : 'COINS',
                          style: const TextStyle(
                            fontSize: 7.4,
                            fontWeight: FontWeight.w800,
                            color: _muted,
                            letterSpacing: 0.35,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                const VerticalDivider(width: 1, thickness: 1, color: _border),

                // ACTION Cell (Elevated Gradient Button!)
                Expanded(
                  flex: 20,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 12),
                    child: Center(
                      child: Material(
                        color: Colors.transparent,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(11),
                          onTap: () => widget.onOpenRoom(r),
                          child: Ink(
                            height: 36,
                            width: double.infinity,
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: actionGrad,
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              ),
                              borderRadius: BorderRadius.circular(11),
                              border: isCompleted
                                  ? Border.all(color: _gold.withOpacity(0.75), width: 1.15)
                                  : null,
                              boxShadow: [
                                BoxShadow(
                                  color: actionShadow,
                                  blurRadius: 8,
                                  offset: const Offset(0, 3),
                                ),
                              ],
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text(
                                  isCompleted ? 'VIEW' : 'OPEN',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w900,
                                    color: actionFg,
                                    letterSpacing: 0.45,
                                  ),
                                ),
                                const SizedBox(width: 2.5),
                                Icon(
                                  Icons.arrow_forward_rounded,
                                  size: 12.5,
                                  color: actionFg,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Luxurious Gold Champion Banner Strip (for COMPLETED rooms!)
          if (isCompleted)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 10),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFFFFFBEB), Color(0xFFFEF3C7), Color(0xFFFDE68A)],
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                ),
                border: Border(
                  top: BorderSide(color: Color(0xFFFCD34D), width: 1),
                  left: BorderSide(color: _gold, width: 4.5),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 28,
                    height: 28,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFFF5B700), Color(0xFFD97706)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(9),
                      boxShadow: [
                        BoxShadow(
                          color: _amber.withOpacity(0.32),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: const Icon(Icons.emoji_events_rounded, size: 16, color: Colors.white),
                  ),
                  const SizedBox(width: 9),
                  Expanded(
                    child: r.winnerName != null && r.winnerName!.isNotEmpty
                        ? Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'CHAMPION',
                                style: TextStyle(
                                  fontSize: 7.8,
                                  fontWeight: FontWeight.w900,
                                  color: Color(0xFFB45309),
                                  letterSpacing: 0.75,
                                  height: 1.0,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Row(
                                children: [
                                  Flexible(
                                    child: Text(
                                      r.winnerName!,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 11.8,
                                        fontWeight: FontWeight.w900,
                                        color: _ink,
                                      ),
                                    ),
                                  ),
                                  if (r.winnerTeamCode != null && r.winnerTeamCode!.isNotEmpty) ...[
                                    const SizedBox(width: 5),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 1.5),
                                      decoration: BoxDecoration(
                                        color: _indigo.withOpacity(0.12),
                                        borderRadius: BorderRadius.circular(5),
                                        border: Border.all(color: _indigo.withOpacity(0.28)),
                                      ),
                                      child: Text(
                                        r.winnerTeamCode!,
                                        style: const TextStyle(
                                          fontSize: 8.6,
                                          fontWeight: FontWeight.w900,
                                          color: _navy,
                                        ),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ],
                          )
                        : const Text(
                            'Completed • No winner recorded',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF92400E),
                            ),
                          ),
                  ),
                  if (r.winnerScore != null) ...[
                    const SizedBox(width: 7),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(colors: [_navyDark, _indigo]),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: _gold.withOpacity(0.65), width: 1),
                      ),
                      child: Text(
                        '${r.winnerScore} PTS',
                        style: const TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          color: _gold,
                          letterSpacing: 0.25,
                        ),
                      ),
                    ),
                  ],
                  if (r.winnerPrize > 0) ...[
                    const SizedBox(width: 5),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF10B981), Color(0xFF047857)],
                        ),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        '+${r.winnerPrize} C',
                        style: const TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _FilterStatCard extends StatelessWidget {
  final String label;
  final int count;
  final Color accent;
  final bool active;
  final VoidCallback onTap;

  const _FilterStatCard({
    required this.label,
    required this.count,
    required this.accent,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 4),
          decoration: BoxDecoration(
            color: active ? accent : Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: active ? accent : const Color(0xFFCBD5E1),
              width: active ? 1.4 : 1,
            ),
            boxShadow: active
                ? [
                    BoxShadow(
                      color: accent.withOpacity(0.24),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ]
                : null,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '$count',
                style: TextStyle(
                  fontSize: 15.5,
                  fontWeight: FontWeight.w900,
                  color: active ? Colors.white : accent,
                  height: 1.05,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 8.8,
                  fontWeight: FontWeight.w900,
                  color: active ? Colors.white.withOpacity(0.92) : const Color(0xFF64748B),
                  letterSpacing: 0.4,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
