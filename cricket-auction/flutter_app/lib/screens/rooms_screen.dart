import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../models/auction_models.dart';

class RoomsScreen extends StatefulWidget {
  final List<PublicRoomSummary> rooms;
  final bool loading;
  final bool? serverOnline;
  final Future<void> Function() onRefresh;
  final void Function(PublicRoomSummary room) onOpenRoom;
  final void Function(PublicRoomSummary room) onDeleteRoom;
  final VoidCallback onHostRoom;

  const RoomsScreen({
    super.key,
    required this.rooms,
    required this.loading,
    required this.serverOnline,
    required this.onRefresh,
    required this.onOpenRoom,
    required this.onDeleteRoom,
    required this.onHostRoom,
  });

  @override
  State<RoomsScreen> createState() => _RoomsScreenState();
}

class _RoomsScreenState extends State<RoomsScreen> {
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _borderStrong = Color(0xFFCBD5E1);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);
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

  bool _canDelete(PublicRoomSummary r) {
    if (AppConfig.isAdmin) return true;
    return r.hostClientId != null &&
        r.hostClientId!.isNotEmpty &&
        r.hostClientId == AppConfig.userId;
  }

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
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 24),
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
                  height: 44,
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
                      prefixIcon: const Icon(Icons.search_rounded, size: 18, color: _navy),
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
                        borderRadius: BorderRadius.circular(13),
                        borderSide: const BorderSide(color: _borderStrong, width: 1),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(13),
                        borderSide: const BorderSide(color: _navy, width: 1.6),
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              SizedBox(
                height: 44,
                child: FilledButton.icon(
                  onPressed: widget.onHostRoom,
                  style: FilledButton.styleFrom(
                    backgroundColor: _gold,
                    foregroundColor: _navyDark,
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
                  ),
                  icon: const Icon(Icons.add_circle_rounded, size: 17),
                  label: const Text(
                    'HOST',
                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 0.4),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Count Header + Sync Indicator
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 2),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  _filter == 'ALL'
                      ? 'Public Auction Rooms (${filtered.length})'
                      : '$_filter Rooms (${filtered.length})',
                  style: const TextStyle(
                    fontSize: 13,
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
                    child: const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.refresh_rounded, size: 14, color: _navy),
                          SizedBox(width: 3),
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
          const SizedBox(height: 8),

          // Empty State or Premium Table Box
          if (filtered.isEmpty)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 34),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: _borderStrong),
              ),
              child: Column(
                children: [
                  Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      color: const Color(0xFFEEF2FF),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Icon(
                      widget.serverOnline == false
                          ? Icons.wifi_off_rounded
                          : Icons.meeting_room_outlined,
                      size: 26,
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
                      fontSize: 14.5,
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
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: _borderStrong, width: 1.2),
                boxShadow: [
                  BoxShadow(
                    color: _navyDark.withOpacity(0.07),
                    blurRadius: 16,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(16.8),
                child: Column(
                  children: [
                    // Royal Navy Table Header Bar
                    Container(
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [_navyDark, _navy],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        border: Border(bottom: BorderSide(color: _gold, width: 2)),
                      ),
                      child: IntrinsicHeight(
                        child: Row(
                          children: [
                            _headerCell('ROOM & HOST', flex: 36, align: TextAlign.left, padLeft: 10),
                            _vHeaderDivider(),
                            _headerCell('TEAMS', flex: 14, align: TextAlign.center),
                            _vHeaderDivider(),
                            _headerCell('FEE', flex: 13, align: TextAlign.center),
                            _vHeaderDivider(),
                            _headerCell('ACTION', flex: 21, align: TextAlign.center),
                          ],
                        ),
                      ),
                    ),
                    // Table Rows + Optional Full-Width Winner Banner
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

  Widget _vHeaderDivider() => Container(width: 1, color: Colors.white.withOpacity(0.14));

  Widget _headerCell(
    String label, {
    required int flex,
    required TextAlign align,
    double padLeft = 4,
  }) {
    return Expanded(
      flex: flex,
      child: Padding(
        padding: EdgeInsets.fromLTRB(padLeft, 10.5, 4, 10.5),
        child: Text(
          label,
          textAlign: align,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            fontSize: 9.2,
            fontWeight: FontWeight.w900,
            color: Colors.white,
            letterSpacing: 0.55,
          ),
        ),
      ),
    );
  }

  Widget _buildRoomTableBox(PublicRoomSummary r, int idx, bool isLast) {
    final isLive = _isLiveStatus(r.status);
    final isLobby = r.status == 'LOBBY';
    final isCompleted = r.status == 'COMPLETED';
    final canDelete = _canDelete(r);

    Color statusBg;
    Color statusDot;
    Color statusFg;
    String statusText;

    if (isCompleted) {
      statusBg = const Color(0xFFFEF3C7);
      statusDot = _amber;
      statusFg = const Color(0xFF92400E);
      statusText = 'COMPLETED';
    } else if (isLive) {
      statusBg = const Color(0xFFECFDF5);
      statusDot = _emerald;
      statusFg = const Color(0xFF047857);
      statusText = r.status == 'PAUSED' ? 'PAUSED' : 'LIVE';
    } else if (isLobby) {
      statusBg = const Color(0xFFEFF6FF);
      statusDot = _blue;
      statusFg = const Color(0xFF1D4ED8);
      statusText = 'LOBBY';
    } else {
      statusBg = const Color(0xFFF1F5F9);
      statusDot = _muted;
      statusFg = _ink;
      statusText = r.status;
    }

    final rowBg = idx.isEven ? Colors.white : const Color(0xFFF8FAFC);

    return Container(
      decoration: BoxDecoration(
        color: rowBg,
        border: isLast ? null : const Border(bottom: BorderSide(color: _borderStrong, width: 1)),
      ),
      child: Column(
        children: [
          // Main 4-Column Row
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // ROOM & HOST
                Expanded(
                  flex: 36,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(10, 10, 6, 10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          r.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 12.6,
                            fontWeight: FontWeight.w900,
                            color: _ink,
                            height: 1.15,
                          ),
                        ),
                        const SizedBox(height: 3.5),
                        Row(
                          children: [
                            const Icon(Icons.person_outline_rounded, size: 12, color: _muted),
                            const SizedBox(width: 3),
                            Expanded(
                              child: Text(
                                'By ${r.hostName}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 10.4,
                                  fontWeight: FontWeight.w700,
                                  color: _muted,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 5.5),
                        Wrap(
                          spacing: 4,
                          runSpacing: 3,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 2),
                              decoration: BoxDecoration(
                                color: const Color(0xFFEEF2FF),
                                borderRadius: BorderRadius.circular(5),
                                border: Border.all(color: _navy.withOpacity(0.14)),
                              ),
                              child: Text(
                                r.code,
                                style: const TextStyle(
                                  fontSize: 8.8,
                                  fontWeight: FontWeight.w900,
                                  color: _navy,
                                  letterSpacing: 0.4,
                                ),
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 2),
                              decoration: BoxDecoration(
                                color: statusBg,
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Container(
                                    width: 5,
                                    height: 5,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: statusDot,
                                    ),
                                  ),
                                  const SizedBox(width: 3),
                                  Text(
                                    statusText,
                                    style: TextStyle(
                                      fontSize: 8.2,
                                      fontWeight: FontWeight.w900,
                                      color: statusFg,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (r.liveVoiceEnabled)
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 4.5, vertical: 2),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFE0F2FE),
                                  borderRadius: BorderRadius.circular(5),
                                ),
                                child: const Icon(
                                  Icons.headset_mic_rounded,
                                  size: 10.5,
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
                // TEAMS / SOLD
                Expanded(
                  flex: 14,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 8),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          '${r.humanTeams}/${r.teamsCount}',
                          style: const TextStyle(
                            fontSize: 12.2,
                            fontWeight: FontWeight.w900,
                            color: _ink,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${r.soldPlayers}/${r.totalPlayers}',
                          style: const TextStyle(
                            fontSize: 9.2,
                            fontWeight: FontWeight.w700,
                            color: _muted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const VerticalDivider(width: 1, thickness: 1, color: _border),
                // FEE
                Expanded(
                  flex: 13,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 8),
                    child: Center(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 3.5),
                        decoration: BoxDecoration(
                          color: r.entryFee == 0 ? const Color(0xFFECFDF5) : const Color(0xFFFFFBEB),
                          borderRadius: BorderRadius.circular(7),
                          border: Border.all(
                            color: r.entryFee == 0
                                ? _emerald.withOpacity(0.45)
                                : const Color(0xFFFCD34D),
                          ),
                        ),
                        child: Text(
                          r.entryFee == 0 ? 'FREE' : '${r.entryFee} C',
                          style: TextStyle(
                            fontSize: 9.0,
                            fontWeight: FontWeight.w900,
                            color: r.entryFee == 0 ? _emerald : const Color(0xFF92400E),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                const VerticalDivider(width: 1, thickness: 1, color: _border),
                // ACTION
                Expanded(
                  flex: 21,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 8),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        SizedBox(
                          height: 30,
                          width: double.infinity,
                          child: FilledButton(
                            onPressed: () => widget.onOpenRoom(r),
                            style: FilledButton.styleFrom(
                              backgroundColor: isCompleted ? _navyDark : _navy,
                              foregroundColor: _gold,
                              padding: const EdgeInsets.symmetric(horizontal: 6),
                              minimumSize: Size.zero,
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(9),
                                side: isCompleted
                                    ? BorderSide(color: _gold.withOpacity(0.55), width: 1)
                                    : BorderSide.none,
                              ),
                            ),
                            child: Text(
                              isCompleted ? 'VIEW' : 'OPEN',
                              style: const TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.4,
                              ),
                            ),
                          ),
                        ),
                        if (canDelete) ...[
                          const SizedBox(height: 5),
                          InkWell(
                            borderRadius: BorderRadius.circular(6),
                            onTap: () => widget.onDeleteRoom(r),
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2.5),
                              decoration: BoxDecoration(
                                color: const Color(0xFFFEF2F2),
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: const Color(0xFFFECACA)),
                              ),
                              child: const Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(Icons.delete_outline_rounded, size: 11.5, color: Color(0xFFDC2626)),
                                  SizedBox(width: 2),
                                  Text(
                                    'Del',
                                    style: TextStyle(
                                      fontSize: 8.8,
                                      fontWeight: FontWeight.w800,
                                      color: Color(0xFFDC2626),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          // Winner Strip (Shown for COMPLETED rooms!)
          if (isCompleted)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7.5),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFFFFFBEB), Color(0xFFFEF3C7)],
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                ),
                border: Border(
                  top: BorderSide(color: Color(0xFFFDE68A), width: 1),
                  left: BorderSide(color: _gold, width: 3.5),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: _gold.withOpacity(0.28),
                      borderRadius: BorderRadius.circular(7),
                    ),
                    child: const Icon(Icons.emoji_events_rounded, size: 13.5, color: Color(0xFF92400E)),
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: r.winnerName != null && r.winnerName!.isNotEmpty
                        ? Text.rich(
                            TextSpan(
                              children: [
                                const TextSpan(
                                  text: 'Winner: ',
                                  style: TextStyle(
                                    fontSize: 10.6,
                                    fontWeight: FontWeight.w700,
                                    color: Color(0xFF92400E),
                                  ),
                                ),
                                TextSpan(
                                  text: r.winnerName!,
                                  style: const TextStyle(
                                    fontSize: 11.2,
                                    fontWeight: FontWeight.w900,
                                    color: _ink,
                                  ),
                                ),
                                if (r.winnerTeamCode != null && r.winnerTeamCode!.isNotEmpty)
                                  TextSpan(
                                    text: ' (${r.winnerTeamCode})',
                                    style: const TextStyle(
                                      fontSize: 10.4,
                                      fontWeight: FontWeight.w900,
                                      color: _navy,
                                    ),
                                  ),
                              ],
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          )
                        : const Text(
                            'Completed • No winner recorded',
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF92400E),
                            ),
                          ),
                  ),
                  if (r.winnerScore != null) ...[
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: _navyDark,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '${r.winnerScore} PTS',
                        style: const TextStyle(
                          fontSize: 9.0,
                          fontWeight: FontWeight.w900,
                          color: _gold,
                        ),
                      ),
                    ),
                  ],
                  if (r.winnerPrize > 0) ...[
                    const SizedBox(width: 5),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: _emerald,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '+${r.winnerPrize} C',
                        style: const TextStyle(
                          fontSize: 9.0,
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
