import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../utils/formatters.dart';

class TeamLogoBadge extends StatelessWidget {
  final String code;
  final String? hexColor;
  final String? textHexColor;
  final double size;

  const TeamLogoBadge({
    super.key,
    required this.code,
    this.hexColor,
    this.textHexColor,
    this.size = 44,
  });

  @override
  Widget build(BuildContext context) {
    final cleanCode = code.trim().toUpperCase();
    final bg = AuctionFormatters.hexToColor(hexColor, fallback: const Color(0xFF0E2666));
    final fg = AuctionFormatters.hexToColor(textHexColor, fallback: Colors.white);
    final logoUrl = '${AppConfig.serverUrl}/api/team-logo?code=${Uri.encodeComponent(cleanCode)}';

    return Container(
      width: size,
      height: size,
      padding: EdgeInsets.all(size * 0.08),
      decoration: BoxDecoration(
        color: Colors.white,
        shape: BoxShape.circle,
        border: Border.all(color: bg.withOpacity(0.55), width: 1.6),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.14),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: ClipOval(
        child: Image.network(
          logoUrl,
          fit: BoxFit.contain,
          loadingBuilder: (context, child, progress) {
            if (progress == null) return child;
            return _fallback(cleanCode, bg, fg);
          },
          errorBuilder: (_, __, ___) => _fallback(cleanCode, bg, fg),
        ),
      ),
    );
  }

  Widget _fallback(String cleanCode, Color bg, Color fg) {
    return Container(
      decoration: BoxDecoration(
        color: bg,
        shape: BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Text(
        cleanCode.length > 4 ? cleanCode.substring(0, 4) : cleanCode,
        style: TextStyle(
          color: fg,
          fontSize: size * 0.24,
          fontWeight: FontWeight.w900,
          letterSpacing: 0.2,
        ),
      ),
    );
  }
}
