import 'package:flutter/material.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// CCTV & Gates — on-duty camera/gate status check with an offline-persisted
/// online/offline map. Security_Officer_App_Plan.md §4.7.
class SecurityCctvScreen extends StatefulWidget {
  const SecurityCctvScreen({super.key});

  @override
  State<SecurityCctvScreen> createState() => _SecurityCctvScreenState();
}

class _SecurityCctvScreenState extends State<SecurityCctvScreen> {
  bool _loading = true;
  late List<_Camera> _cameras;
  Map<String, bool> _status = {};

  @override
  void initState() {
    super.initState();
    _cameras = [
      ...SecurityOpsService.gates.map((g) => _Camera(g, 'GATE')),
      const _Camera('Corridor A', 'AREA'),
      const _Camera('Playground', 'AREA'),
      const _Camera('Library', 'AREA'),
      const _Camera('Cafeteria', 'AREA'),
    ];
    _load();
  }

  Future<void> _load() async {
    final stored = await SecurityOpsService.loadCctvStatus();
    final map = <String, bool>{
      for (final c in _cameras) c.name: stored[c.name] ?? true,
    };
    if (!mounted) return;
    setState(() {
      _status = map;
      _loading = false;
    });
  }

  Future<void> _toggle(String name, bool value) async {
    setState(() => _status[name] = value);
    await SecurityOpsService.saveCctvStatus(_status);
  }

  int get _onlineCount => _status.values.where((v) => v).length;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'CCTV & Gates',
        subtitle: 'Camera status',
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: EdgeInsets.fromLTRB(
                  14, 16, 14, 24 + MediaQuery.of(context).padding.bottom),
              children: [
                _buildStats(),
                const SizedBox(height: 16),
                _buildList(),
                const SizedBox(height: 16),
                _noteCard(),
              ],
            ),
    );
  }

  Widget _buildStats() {
    return Row(
      children: [
        Expanded(
          child: _statTile('Online', _onlineCount, Icons.videocam_rounded,
              AppColors.emerald),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _statTile('Total', _cameras.length, Icons.camera_alt_rounded,
              AppColors.indigo),
        ),
      ],
    );
  }

  Widget _statTile(String label, int value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.rMd,
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.tinted(color),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(width: 11),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('$value', style: AppText.heading(size: 20)),
              Text(label,
                  style: AppText.body(
                      size: 11.5,
                      color: AppColors.muted,
                      weight: FontWeight.w600)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildList() {
    return Container(
      decoration: AppDecor.card(),
      child: Column(
        children: [
          for (var i = 0; i < _cameras.length; i++) ...[
            if (i > 0)
              const Divider(
                  height: 1, thickness: 1, color: AppColors.borderSoft),
            _cameraRow(_cameras[i]),
          ],
        ],
      ),
    );
  }

  Widget _cameraRow(_Camera c) {
    final online = _status[c.name] ?? true;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: online ? AppColors.emeraldTint : AppColors.roseTint,
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(
              online ? Icons.videocam_rounded : Icons.videocam_off_rounded,
              color: online ? AppColors.emerald : AppColors.rose,
              size: 19,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(c.name, style: AppText.heading(size: 13.5)),
                const SizedBox(height: 4),
                Row(
                  children: [
                    _tag(c.kind),
                    const SizedBox(width: 6),
                    Text(
                      online ? 'Online' : 'Offline',
                      style: AppText.body(
                        size: 10.5,
                        color: online ? AppColors.emerald : AppColors.rose,
                        weight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Switch(
            value: online,
            activeThumbColor: AppColors.indigo,
            onChanged: (v) => _toggle(c.name, v),
          ),
        ],
      ),
    );
  }

  Widget _tag(String kind) {
    final isGate = kind == 'GATE';
    final color = isGate ? AppColors.indigo : AppColors.teal;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(
        kind,
        style: AppText.label(size: 9.5, color: color),
      ),
    );
  }

  Widget _noteCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.skyTint,
        borderRadius: AppRadius.rMd,
        border: Border.all(color: AppColors.sky.withValues(alpha: 0.25)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.info_outline_rounded,
              color: AppColors.sky, size: 20),
          const SizedBox(width: 11),
          Expanded(
            child: Text(
              'Live streaming requires the CCTV/NVR backend integration '
              '(planned). Status shown here reflects the officer\'s on-duty '
              'check.',
              style: AppText.body(
                  size: 12, color: AppColors.sky, weight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }
}

class _Camera {
  final String name;
  final String kind;
  const _Camera(this.name, this.kind);
}
