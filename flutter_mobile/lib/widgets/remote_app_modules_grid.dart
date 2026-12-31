import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import 'custom_network_image.dart';

/// Shared live home module grid driven by `/api/settings/app-modules?scope=...`.
/// Used by Security, Front Office, and Accountant dashboards so Web Studio edits
/// sync automatically across every app flavor & Universal App within seconds.
class RemoteAppModulesGrid extends StatefulWidget {
  final String scope;
  final String sectionTitle;
  final Widget Function(BuildContext context)? fallbackBuilder;
  final void Function(String slug, String link) onOpenModule;
  final IconData Function(String slug) iconResolver;
  final Color Function(String slug) colorResolver;
  final int maxItems;

  const RemoteAppModulesGrid({
    super.key,
    required this.scope,
    required this.sectionTitle,
    required this.onOpenModule,
    required this.iconResolver,
    required this.colorResolver,
    this.fallbackBuilder,
    this.maxItems = 9,
  });

  @override
  State<RemoteAppModulesGrid> createState() => _RemoteAppModulesGridState();
}

class _RemoteAppModulesGridState extends State<RemoteAppModulesGrid>
    with WidgetsBindingObserver {
  List<dynamic> _modules = [];
  String _signature = '';
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _hydrateCache();
    _fetchLive();
    _timer = Timer.periodic(const Duration(seconds: 12), (_) => _fetchLive());
  }

  @override
  void dispose() {
    _timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _fetchLive();
    }
  }

  Future<void> _hydrateCache() async {
    final cached = await ApiService.getCachedResponse(
      '/api/settings/app-modules?scope=${widget.scope}',
    );
    if (cached != null) _applyResponse(cached);
  }

  Future<void> _fetchLive() async {
    try {
      final res = await ApiService.getAppModules(widget.scope);
      _applyResponse(res);
    } catch (_) {}
  }

  void _applyResponse(Map<String, dynamic> res) {
    if (!mounted || res['success'] != true) return;
    final data = res['data'];
    final list = data is Map ? data['modules'] : null;
    if (list is List && list.isNotEmpty) {
      final sig = jsonEncode(list);
      if (sig != _signature) {
        setState(() {
          _signature = sig;
          _modules = list;
        });
      }
    } else if (_modules.isNotEmpty || _signature.isNotEmpty) {
      setState(() {
        _signature = '';
        _modules = [];
      });
    }
  }

  Color _parseBgColor(String? bg) {
    if (bg == null || bg.isEmpty) return const Color(0xFFEEF2FF);
    final match = RegExp(r'#([0-9A-Fa-f]{6})').firstMatch(bg);
    if (match != null) {
      return Color(int.parse('FF${match.group(1)!}', radix: 16));
    }
    return const Color(0xFFEEF2FF);
  }

  String? _resolveImageUrl(Map<String, dynamic> m) {
    final custom = (m['customIconUrl'] ?? '').toString().trim();
    if (custom.isNotEmpty && custom != 'null' && custom != 'undefined') {
      return ApiService.getImageUrl(custom);
    }
    final img = (m['image'] ?? '').toString().trim();
    if (img.isNotEmpty && img != 'null' && img != 'undefined') {
      if (img.startsWith('http') || img.startsWith('data:')) return img;
      if (img.startsWith('/uploads/') || img.startsWith('uploads/')) {
        return ApiService.getImageUrl(img);
      }
      return ApiService.getAppIconUrl(img);
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    if (_modules.isEmpty) {
      return widget.fallbackBuilder != null
          ? widget.fallbackBuilder!(context)
          : const SizedBox.shrink();
    }

    final display = _modules.take(widget.maxItems).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (widget.sectionTitle.isNotEmpty) ...[
          Text(
            widget.sectionTitle,
            style: GoogleFonts.outfit(
              color: const Color(0xFF0F172A),
              fontSize: 15.5,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 10),
        ],
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          padding: EdgeInsets.zero,
          itemCount: display.length,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 3,
            crossAxisSpacing: 10,
            mainAxisSpacing: 10,
            childAspectRatio: 0.96,
          ),
          itemBuilder: (context, index) {
            final m = Map<String, dynamic>.from(display[index] as Map);
            final slug = (m['slug'] ?? m['link'] ?? '').toString();
            final link = (m['link'] ?? slug).toString();
            final label = (m['label'] ?? 'Module').toString();
            final accent = widget.colorResolver(slug);
            final bgColor = _parseBgColor(m['bg']?.toString());
            final icon = widget.iconResolver(slug);
            final imageUrl = _resolveImageUrl(m);
            final bool hasImage = imageUrl != null && imageUrl.isNotEmpty;

            return GestureDetector(
              onTap: () => widget.onOpenModule(slug, link),
              child: Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: accent.withOpacity(hasImage ? 0.50 : 0.28),
                    width: hasImage ? 2.0 : 1.5,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: accent.withOpacity(0.14),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: hasImage
                    ? CustomNetworkImage(
                        imageUrl,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => _iconFallback(
                          label: label,
                          icon: icon,
                          accent: accent,
                          bgColor: bgColor,
                        ),
                      )
                    : _iconFallback(
                        label: label,
                        icon: icon,
                        accent: accent,
                        bgColor: bgColor,
                      ),
              ),
            );
          },
        ),
      ],
    );
  }

  Widget _iconFallback({
    required String label,
    required IconData icon,
    required Color accent,
    required Color bgColor,
  }) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(6, 7, 6, 5),
      child: Column(
        children: [
          Expanded(
            child: Container(
              width: double.infinity,
              decoration: BoxDecoration(
                color: bgColor,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: accent.withOpacity(0.16)),
              ),
              alignment: Alignment.center,
              child: Icon(icon, color: accent, size: 28),
            ),
          ),
          const SizedBox(height: 5),
          Text(
            label,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.poppins(
              color: const Color(0xFF1E293B),
              fontSize: 10,
              fontWeight: FontWeight.w700,
              height: 1.0,
            ),
          ),
        ],
      ),
    );
  }
}
