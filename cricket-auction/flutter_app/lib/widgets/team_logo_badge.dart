import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../utils/formatters.dart';

class TeamLogoBadge extends StatelessWidget {
  final String code;
  final String? hexColor;
  final String? textHexColor;
  final double size;
  final double? width;
  final double? height;
  final EdgeInsetsGeometry? padding;
  final bool roundedCard;

  const TeamLogoBadge({
    super.key,
    required this.code,
    this.hexColor,
    this.textHexColor,
    this.size = 44,
    this.width,
    this.height,
    this.padding,
    this.roundedCard = false,
  });

  @override
  Widget build(BuildContext context) {
    final cleanCode = code.trim().toUpperCase();
    final bg = AuctionFormatters.hexToColor(hexColor, fallback: const Color(0xFF0E2666));
    final fg = AuctionFormatters.hexToColor(textHexColor, fallback: Colors.white);
    final logoUrl = '${AppConfig.serverUrl}/api/team-logo?code=${Uri.encodeComponent(cleanCode)}';
    final effectiveHeight = height ?? size;
    final finiteHeight = effectiveHeight.isFinite ? effectiveHeight : size;
    final radius = roundedCard ? 16.0 : finiteHeight * 0.5;
    final innerPad = padding ?? EdgeInsets.all(roundedCard ? finiteHeight * 0.055 : size * 0.09);

    return Container(
      width: width ?? size,
      height: effectiveHeight,
      padding: innerPad,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: roundedCard ? BorderRadius.circular(radius) : null,
        shape: roundedCard ? BoxShape.rectangle : BoxShape.circle,
        border: Border.all(color: bg.withOpacity(0.28), width: roundedCard ? 1.4 : 1.5),
        boxShadow: [
          BoxShadow(
            color: bg.withOpacity(0.16),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(roundedCard ? (radius - 4).clamp(6.0, 20.0).toDouble() : finiteHeight * 0.5),
        child: SizedBox.expand(
          child: Image.network(
            logoUrl,
            fit: BoxFit.contain,
            alignment: Alignment.center,
            loadingBuilder: (context, child, progress) {
              if (progress == null) return child;
              return _fallback(cleanCode, bg, fg, roundedCard);
            },
            errorBuilder: (_, __, ___) => _fallback(cleanCode, bg, fg, roundedCard),
          ),
        ),
      ),
    );
  }

  Widget _fallback(String cleanCode, Color bg, Color fg, bool isRounded) {
    final rawSize = height ?? size;
    final baseSize = rawSize.isFinite ? rawSize : size;
    return Container(
      decoration: BoxDecoration(
        color: bg,
        borderRadius: isRounded ? BorderRadius.circular(10) : null,
        shape: isRounded ? BoxShape.rectangle : BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Text(
        cleanCode.length > 4 ? cleanCode.substring(0, 4) : cleanCode,
        style: TextStyle(
          color: fg,
          fontSize: (baseSize * 0.24).clamp(11.0, 22.0).toDouble(),
          fontWeight: FontWeight.w900,
          letterSpacing: 0.4,
        ),
      ),
    );
  }
}
