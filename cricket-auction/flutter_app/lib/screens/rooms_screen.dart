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
        padding: const EdgeInsets.fromLTRB(13, 12, 13, 28),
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
                      fontSize: 12.8,
                      fontWeight: FontWeight.w700,
                      color: _ink,
                    ),
                    decoration: InputDecoration(
                      hintText: 'Search room, code or host...',
                      hintStyle: const TextStyle(
                        fontSize: 12.2,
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
                    shadowColor: _gold.withOpacity(0.42),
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
          const SizedBox(height: 14),

          // Section Header
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 2),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  _filter == 'ALL'
                      ? 'Auction Rooms (${filtered.length})'
                      : '$_filter Rooms (${filtered.length})',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w900,
                    color: _ink,
                  ),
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
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4.5),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: _borderStrong),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.refresh_rounded, size: 13.5, color: _navy),
                          SizedBox(width: 4),
                          Text(
                            'Refresh',
                            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: _navy),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 10),

          // Empty State or Crystal-Clear Room Cards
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
                      color: const Color(0xFFEEF2FF),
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
            ...filtered.map(_buildRoomCard),
        ],
      ),
    );
  }

  Widget _buildRoomCard(PublicRoomSummary r) {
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
    Color statusFg;
    String statusText;
    List<Color> btnGrad;
    Color btnFg;
    String btnLabel;
    Color btnShadow;

    if (isCompleted) {
      accent = _amber;
      iconGrad = const [Color(0xFFFDE047), Color(0xFFD97706)];
      roomIcon = Icons.emoji_events_rounded;
      statusBg = const Color(0xFFFEF3C7);
      statusFg = const Color(0xFF92400E);
      statusText = 'COMPLETED';
      btnGrad = const [_navyDark, _indigo];
      btnFg = _gold;
      btnLabel = 'VIEW RESULTS';
      btnShadow = _navyDark.withOpacity(0.22);
    } else if (isLive) {
      accent = _emeraldBright;
      iconGrad = const [Color(0xFF34D399), Color(0xFF059669)];
      roomIcon = r.status == 'PAUSED' ? Icons.pause_circle_rounded : Icons.sensors_rounded;
      statusBg = const Color(0xFFDCFCE7);
      statusFg = const Color(0xFF047857);
      statusText = r.status == 'PAUSED' ? 'PAUSED' : 'LIVE NOW';
      btnGrad = const [Color(0xFF10B981), Color(0xFF047857)];
      btnFg = Colors.white;
      btnLabel = 'JOIN LIVE AUCTION';
      btnShadow = _emerald.withOpacity(0.30);
    } else if (isLobby) {
      accent = _blue;
      iconGrad = const [Color(0xFF60A5FA), Color(0xFF1D4ED8)];
      roomIcon = Icons.meeting_room_rounded;
      statusBg = const Color(0xFFDBEAFE);
      statusFg = const Color(0xFF1D4ED8);
      statusText = 'OPEN LOBBY';
      btnGrad = const [Color(0xFF2563EB), Color(0xFF1E3A8A)];
      btnFg = Colors.white;
      btnLabel = 'ENTER LOBBY';
      btnShadow = _blue.withOpacity(0.28);
    } else {
      accent = _muted;
      iconGrad = const [Color(0xFF94A3B8), Color(0xFF475569)];
      roomIcon = Icons.sports_cricket_rounded;
      statusBg = const Color(0xFFF1F5F9);
      statusFg = _ink;
      statusText = r.status;
      btnGrad = const [_navy, _navyDark];
      btnFg = _gold;
      btnLabel = 'OPEN ROOM';
      btnShadow = _navyDark.withOpacity(0.22);
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 13),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: accent.withOpacity(0.45), width: 1.3),
        boxShadow: [
          BoxShadow(
            color: _navyDark.withOpacity(0.08),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(18.7),
        child: Column(
          children: [
            // Thin Colorful Top Accent Bar
            Container(
              height: 4,
              decoration: BoxDecoration(
                gradient: LinearGradient(colors: iconGrad),
              ),
            ),

            Padding(
              padding: const EdgeInsets.fromLTRB(13, 12, 13, 12),
              child: Column(
                children: [
                  // 1. Clean Top Header: Icon + Name/Host/Code + Single Status Pill
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Container(
                        width: 42,
                        height: 42,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: iconGrad,
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(13),
                          boxShadow: [
                            BoxShadow(
                              color: accent.withOpacity(0.30),
                              blurRadius: 8,
                              offset: const Offset(0, 3),
                            ),
                          ],
                        ),
                        child: Icon(
                          roomIcon,
                          size: 21,
                          color: isCompleted ? _navyDark : Colors.white,
                        ),
                      ),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    r.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 15.5,
                                      fontWeight: FontWeight.w900,
                                      color: _ink,
                                      height: 1.15,
                                    ),
                                  ),
                                ),
                                if (r.liveVoiceEnabled) ...[
                                  const SizedBox(width: 6),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFE0F2FE),
                                      borderRadius: BorderRadius.circular(6),
                                    ),
                                    child: const Icon(
                                      Icons.headset_mic_rounded,
                                      size: 12,
                                      color: Color(0xFF0369A1),
                                    ),
                                  ),
                                ],
                              ],
                            ),
                            const SizedBox(height: 3),
                            Text(
                              '${r.code}  •  By ${r.hostName}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 11.4,
                                fontWeight: FontWeight.w700,
                                color: _muted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                        decoration: BoxDecoration(
                          color: statusBg,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: accent.withOpacity(0.45)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 6,
                              height: 6,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: statusFg,
                              ),
                            ),
                            const SizedBox(width: 4.5),
                            Text(
                              statusText,
                              style: TextStyle(
                                fontSize: 9.2,
                                fontWeight: FontWeight.w900,
                                color: statusFg,
                                letterSpacing: 0.3,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // 2. Clean 3-Column Labeled Mini-Table (TEAMS | PLAYERS SOLD | ENTRY FEE)
                  Container(
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(13),
                      border: Border.all(color: _border, width: 1.1),
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: IntrinsicHeight(
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // TEAMS
                            Expanded(
                              child: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 6),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Text(
                                      'TEAMS',
                                      style: TextStyle(
                                        fontSize: 8.6,
                                        fontWeight: FontWeight.w900,
                                        color: _muted,
                                        letterSpacing: 0.5,
                                      ),
                                    ),
                                    const SizedBox(height: 2.5),
                                    Text(
                                      '${r.humanTeams} / ${r.teamsCount}',
                                      style: const TextStyle(
                                        fontSize: 14.5,
                                        fontWeight: FontWeight.w900,
                                        color: _navy,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const VerticalDivider(width: 1, thickness: 1, color: _border),
                            // PLAYERS SOLD
                            Expanded(
                              child: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 8),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Text(
                                      'PLAYERS SOLD',
                                      style: TextStyle(
                                        fontSize: 8.6,
                                        fontWeight: FontWeight.w900,
                                        color: _muted,
                                        letterSpacing: 0.5,
                                      ),
                                    ),
                                    const SizedBox(height: 2.5),
                                    Text(
                                      '${r.soldPlayers} / ${r.totalPlayers}',
                                      style: const TextStyle(
                                        fontSize: 14.5,
                                        fontWeight: FontWeight.w900,
                                        color: _ink,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    ClipRRect(
                                      borderRadius: BorderRadius.circular(999),
                                      child: SizedBox(
                                        height: 4,
                                        width: 62,
                                        child: LinearProgressIndicator(
                                          value: progress,
                                          backgroundColor: const Color(0xFFE2E8F0),
                                          valueColor: AlwaysStoppedAnimation<Color>(
                                            isCompleted ? _amber : _emeraldBright,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const VerticalDivider(width: 1, thickness: 1, color: _border),
                            // ENTRY FEE
                            Expanded(
                              child: Container(
                                color: r.entryFee == 0
                                    ? const Color(0xFFF0FDF4)
                                    : const Color(0xFFFFFBEB),
                                padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 6),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Text(
                                      'ENTRY FEE',
                                      style: TextStyle(
                                        fontSize: 8.6,
                                        fontWeight: FontWeight.w900,
                                        color: r.entryFee == 0 ? _emerald : _amber,
                                        letterSpacing: 0.5,
                                      ),
                                    ),
                                    const SizedBox(height: 2.5),
                                    Text(
                                      r.entryFee == 0 ? 'FREE' : '${r.entryFee} C',
                                      style: TextStyle(
                                        fontSize: 14.5,
                                        fontWeight: FontWeight.w900,
                                        color: r.entryFee == 0
                                            ? const Color(0xFF047857)
                                            : const Color(0xFF92400E),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                  // 3. Gold Champion Winner Banner (for COMPLETED rooms!)
                  if (isCompleted) ...[
                    const SizedBox(height: 10),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 9.5),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFFFFFBEB), Color(0xFFFEF3C7)],
                          begin: Alignment.centerLeft,
                          end: Alignment.centerRight,
                        ),
                        borderRadius: BorderRadius.circular(13),
                        border: Border.all(color: const Color(0xFFFCD34D), width: 1.1),
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 30,
                            height: 30,
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [Color(0xFFF5B700), Color(0xFFD97706)],
                              ),
                              borderRadius: BorderRadius.circular(9),
                            ),
                            child: const Icon(
                              Icons.emoji_events_rounded,
                              size: 17,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(width: 9),
                          Expanded(
                            child: r.winnerName != null && r.winnerName!.isNotEmpty
                                ? Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'WINNER',
                                        style: TextStyle(
                                          fontSize: 8.0,
                                          fontWeight: FontWeight.w900,
                                          color: Color(0xFFB45309),
                                          letterSpacing: 0.7,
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
                                                fontSize: 12.6,
                                                fontWeight: FontWeight.w900,
                                                color: _ink,
                                              ),
                                            ),
                                          ),
                                          if (r.winnerTeamCode != null &&
                                              r.winnerTeamCode!.isNotEmpty) ...[
                                            const SizedBox(width: 5),
                                            Container(
                                              padding: const EdgeInsets.symmetric(
                                                horizontal: 6,
                                                vertical: 1.5,
                                              ),
                                              decoration: BoxDecoration(
                                                color: Colors.white,
                                                borderRadius: BorderRadius.circular(5),
                                                border: Border.all(color: _indigo.withOpacity(0.25)),
                                              ),
                                              child: Text(
                                                r.winnerTeamCode!,
                                                style: const TextStyle(
                                                  fontSize: 9.0,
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
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w700,
                                      color: Color(0xFF92400E),
                                    ),
                                  ),
                          ),
                          if (r.winnerScore != null) ...[
                            const SizedBox(width: 7),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4.5),
                              decoration: BoxDecoration(
                                color: _navyDark,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                '${r.winnerScore} PTS',
                                style: const TextStyle(
                                  fontSize: 10.2,
                                  fontWeight: FontWeight.w900,
                                  color: _gold,
                                ),
                              ),
                            ),
                          ],
                          if (r.winnerPrize > 0) ...[
                            const SizedBox(width: 5),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4.5),
                              decoration: BoxDecoration(
                                color: _emerald,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                '+${r.winnerPrize} C',
                                style: const TextStyle(
                                  fontSize: 10.2,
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

                  // 4. Full-Width Crisp Action Button
                  const SizedBox(height: 11),
                  Material(
                    color: Colors.transparent,
                    child: InkWell(
                      borderRadius: BorderRadius.circular(13),
                      onTap: () => widget.onOpenRoom(r),
                      child: Ink(
                        height: 42,
                        width: double.infinity,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: btnGrad,
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(13),
                          border: isCompleted
                              ? Border.all(color: _gold.withOpacity(0.65), width: 1.1)
                              : null,
                          boxShadow: [
                            BoxShadow(
                              color: btnShadow,
                              blurRadius: 10,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              btnLabel,
                              style: TextStyle(
                                fontSize: 12.2,
                                fontWeight: FontWeight.w900,
                                color: btnFg,
                                letterSpacing: 0.6,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Icon(Icons.arrow_forward_rounded, size: 16, color: btnFg),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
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
