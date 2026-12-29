import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../utils/formatters.dart';

class TeamLogoBadge extends StatelessWidget {
  final String code;
  final String? hexColor;
  final String? textHexColor;
  final double size;
  final bool roundedCard;

  const TeamLogoBadge({
    super.key,
    required this.code,
    this.hexColor,
    this.textHexColor,
    this.size = 44,
    this.roundedCard = false,
  });

  @override
  Widget build(BuildContext context) {
    final cleanCode = code.trim().toUpperCase();
    final bg = AuctionFormatters.hexToColor(hexColor, fallback: const Color(0xFF0E2666));
    final fg = AuctionFormatters.hexToColor(textHexColor, fallback: Colors.white);
    final logoUrl = '${AppConfig.serverUrl}/api/team-logo?code=${Uri.encodeComponent(cleanCode)}';
    final radius = roundedCard ? size * 0.24 : size * 0.5;

    return Container(
      width: size,
      height: size,
      padding: EdgeInsets.all(size * (roundedCard ? 0.1 : 0.14)),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: roundedCard ? BorderRadius.circular(radius) : null,
        shape: roundedCard ? BoxShape.rectangle : BoxShape.circle,
        border: Border.all(color: bg.withOpacity(0.32), width: roundedCard ? 1.5 : 1.6),
        boxShadow: [
          BoxShadow(
            color: bg.withOpacity(0.18),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Image.network(
        logoUrl,
        fit: BoxFit.contain,
        loadingBuilder: (context, child, progress) {
          if (progress == null) return child;
          return _fallback(cleanCode, bg, fg, roundedCard);
        },
        errorBuilder: (_, __, ___) => _fallback(cleanCode, bg, fg, roundedCard),
      ),
    );
  }

  Widget _fallback(String cleanCode, Color bg, Color fg, bool isRounded) {
    return Container(
      decoration: BoxDecoration(
        color: bg,
        borderRadius: isRounded ? BorderRadius.circular(size * 0.16) : null,
        shape: isRounded ? BoxShape.rectangle : BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Text(
        cleanCode.length > 4 ? cleanCode.substring(0, 4) : cleanCode,
        style: TextStyle(
          color: fg,
          fontSize: size * 0.23,
          fontWeight: FontWeight.w900,
          letterSpacing: 0.2,
        ),
      ),
    );
  }
}
