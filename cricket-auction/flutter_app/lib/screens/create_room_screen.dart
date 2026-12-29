import 'package:flutter/material.dart';
import '../services/socket_service.dart';
import 'lobby_screen.dart';

class CreateRoomScreen extends StatefulWidget {
  const CreateRoomScreen({super.key});

  @override
  State<CreateRoomScreen> createState() => _CreateRoomScreenState();
}

class _CreateRoomScreenState extends State<CreateRoomScreen> {
  final _socket = SocketService();
  final _nameCtrl = TextEditingController(text: 'IPL Mega Auction');
  final _purseCtrl = TextEditingController(text: '10000');
  final _timerCtrl = TextEditingController(text: '15');
  final _minSquadCtrl = TextEditingController(text: '11');
  final _maxSquadCtrl = TextEditingController(text: '25');
  final _maxOsCtrl = TextEditingController(text: '8');
  final _customIncCtrl = TextEditingController(text: '50');
  final _customPlayersCtrl = TextEditingController();

  String _mode = 'IPL';
  String _currencyMode = 'LAKHS';
  bool _enableBots = true;
  bool _isPublic = true;
  bool _creating = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _purseCtrl.dispose();
    _timerCtrl.dispose();
    _minSquadCtrl.dispose();
    _maxSquadCtrl.dispose();
    _maxOsCtrl.dispose();
    _customIncCtrl.dispose();
    _customPlayersCtrl.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _parseCustomPlayers() {
    final lines = _customPlayersCtrl.text
        .split('\n')
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty)
        .toList();
    final out = <Map<String, dynamic>>[];
    for (final line in lines) {
      // Format: Name, Role(BAT/BOWL/AR/WK), BasePrice
      final parts = line.split(',').map((e) => e.trim()).toList();
      if (parts.isEmpty || parts[0].isEmpty) continue;
      out.add({
        'name': parts[0],
        'role': parts.length > 1 ? parts[1].toUpperCase() : 'BAT',
        'basePrice': parts.length > 2 ? (int.tryParse(parts[2]) ?? 100) : 100,
        'country': 'Local',
        'overseas': false,
        'set': 'Tournament',
        'rating': 78,
      });
    }
    return out;
  }

  Future<void> _submit() async {
    setState(() => _creating = true);
    try {
      final customPlayers = _mode == 'CUSTOM' ? _parseCustomPlayers() : null;
      final room = await _socket.createRoom(
        name: _nameCtrl.text.trim().isEmpty ? 'Cricket Auction' : _nameCtrl.text.trim(),
        mode: _mode,
        isPublic: _isPublic,
        enableBots: _enableBots,
        timerSeconds: int.tryParse(_timerCtrl.text) ?? 15,
        purse: int.tryParse(_purseCtrl.text) ?? 10000,
        minSquad: int.tryParse(_minSquadCtrl.text) ?? 8,
        maxSquad: int.tryParse(_maxSquadCtrl.text) ?? 18,
        maxOverseas: int.tryParse(_maxOsCtrl.text) ?? 8,
        currencyMode: _currencyMode,
        customIncrement: int.tryParse(_customIncCtrl.text) ?? 50,
        players: customPlayers,
      );
      if (!mounted) return;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => LobbyScreen(roomCode: room.code)),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error: $e'), backgroundColor: Colors.redAccent),
      );
    } finally {
      if (mounted) setState(() => _creating = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Host Auction Room', style: TextStyle(fontWeight: FontWeight.w900)),
      ),
      body: SafeArea(
        bottom: true,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            SegmentedButton<String>(
              segments: const [
                ButtonSegment(value: 'IPL', label: Text('IPL Preset'), icon: Icon(Icons.star_rounded)),
                ButtonSegment(value: 'CUSTOM', label: Text('Local Tournament'), icon: Icon(Icons.groups_rounded)),
              ],
              selected: {_mode},
              onSelectionChanged: (s) {
                final next = s.first;
                setState(() {
                  _mode = next;
                  if (next == 'IPL') {
                    _nameCtrl.text = 'IPL Mega Auction';
                    _currencyMode = 'LAKHS';
                    _purseCtrl.text = '10000';
                    _minSquadCtrl.text = '11';
                    _maxSquadCtrl.text = '25';
                    _maxOsCtrl.text = '8';
                  } else {
                    _nameCtrl.text = 'Village Cricket Cup';
                    _currencyMode = 'POINTS';
                    _purseCtrl.text = '5000';
                    _minSquadCtrl.text = '6';
                    _maxSquadCtrl.text = '15';
                    _maxOsCtrl.text = '15';
                  }
                });
              },
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _nameCtrl,
              decoration: const InputDecoration(labelText: 'Room / Tournament Name', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _purseCtrl,
                    keyboardType: TextInputType.number,
                    decoration: InputDecoration(
                      labelText: _currencyMode == 'LAKHS' ? 'Purse (Lakhs, 10000=100Cr)' : 'Total Purse',
                      border: const OutlineInputBorder(),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    controller: _timerCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Timer (Seconds)', border: OutlineInputBorder()),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _minSquadCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Min Squad', border: OutlineInputBorder()),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    controller: _maxSquadCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Max Squad', border: OutlineInputBorder()),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    controller: _maxOsCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Max OS', border: OutlineInputBorder()),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              value: _currencyMode,
              decoration: const InputDecoration(labelText: 'Currency Unit', border: OutlineInputBorder()),
              items: const [
                DropdownMenuItem(value: 'LAKHS', child: Text('IPL Format (₹ L / Cr)')),
                DropdownMenuItem(value: 'POINTS', child: Text('Tournament Points (Pts)')),
                DropdownMenuItem(value: 'INR', child: Text('Rupees (₹)')),
              ],
              onChanged: (v) => setState(() => _currencyMode = v ?? 'LAKHS'),
            ),
            if (_currencyMode != 'LAKHS') ...[
              const SizedBox(height: 12),
              TextField(
                controller: _customIncCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Bid Increment Step', border: OutlineInputBorder()),
              ),
            ],
            if (_mode == 'CUSTOM') ...[
              const SizedBox(height: 12),
              TextField(
                controller: _customPlayersCtrl,
                maxLines: 5,
                decoration: const InputDecoration(
                  labelText: 'Custom Players (optional — one per line)',
                  hintText: 'Ravi, BAT, 200\nSuresh, BOWL, 150\nKiran, AR, 300',
                  border: OutlineInputBorder(),
                ),
              ),
            ],
            const SizedBox(height: 8),
            SwitchListTile(
              title: const Text('Fill empty teams with AI Bots', style: TextStyle(fontWeight: FontWeight.w700)),
              value: _enableBots,
              onChanged: (v) => setState(() => _enableBots = v),
            ),
            SwitchListTile(
              title: const Text('List in Public Live Rooms', style: TextStyle(fontWeight: FontWeight.w700)),
              value: _isPublic,
              onChanged: (v) => setState(() => _isPublic = v),
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 52,
              child: FilledButton.icon(
                onPressed: _creating ? null : _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFFF5B700),
                  foregroundColor: Colors.black,
                ),
                icon: _creating
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                    : const Icon(Icons.rocket_launch_rounded),
                label: Text(_creating ? 'CREATING ROOM...' : 'CREATE ROOM', style: const TextStyle(fontWeight: FontWeight.w900)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
