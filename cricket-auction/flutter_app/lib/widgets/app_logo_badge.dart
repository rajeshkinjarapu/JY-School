import 'package:flutter/material.dart';

class AppLogoBadge extends StatelessWidget {
  final double size;
  final double zoom;
  final bool showBorder;
  final double borderWidth;
  final Color borderColor;
  final bool showShadow;

  const AppLogoBadge({
    super.key,
    this.size = 48,
    this.zoom = 1.42,
    this.showBorder = false,
    this.borderWidth = 1.2,
    this.borderColor = const Color(0xFFF5B700),
    this.showShadow = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: Colors.transparent,
        border: showBorder ? Border.all(color: borderColor, width: borderWidth) : null,
        boxShadow: showShadow
            ? [
                BoxShadow(
                  color: const Color(0xFF0A1638).withOpacity(0.18),
                  blurRadius: 18,
                  offset: const Offset(0, 7),
                ),
                BoxShadow(
                  color: const Color(0xFFF5B700).withOpacity(0.24),
                  blurRadius: 14,
                  offset: const Offset(0, 3),
                ),
              ]
            : null,
      ),
      child: ClipOval(
        child: Transform.scale(
          scale: zoom,
          child: Image.asset(
            'assets/images/app_logo.png',
            width: size,
            height: size,
            fit: BoxFit.cover,
            filterQuality: FilterQuality.high,
            errorBuilder: (_, __, ___) => Center(
              child: Icon(
                Icons.gavel_rounded,
                color: const Color(0xFFF5B700),
                size: size * 0.45,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
