import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Option A — IPL Broadcast Typography System:
/// Body / UI: Plus Jakarta Sans (clean, ultra-legible, modern)
/// Display / Bids / Timers / Prices: Outfit (bold, sporty, tabular-nums)
class AppFonts {
  static TextTheme buildTextTheme([TextTheme? base]) {
    final jakarta = GoogleFonts.plusJakartaSansTextTheme(base ?? ThemeData.light().textTheme);
    return jakarta.copyWith(
      displayLarge: GoogleFonts.outfit(textStyle: jakarta.displayLarge, fontWeight: FontWeight.w900),
      displayMedium: GoogleFonts.outfit(textStyle: jakarta.displayMedium, fontWeight: FontWeight.w900),
      displaySmall: GoogleFonts.outfit(textStyle: jakarta.displaySmall, fontWeight: FontWeight.w800),
      headlineLarge: GoogleFonts.outfit(textStyle: jakarta.headlineLarge, fontWeight: FontWeight.w900),
      headlineMedium: GoogleFonts.outfit(textStyle: jakarta.headlineMedium, fontWeight: FontWeight.w800),
      headlineSmall: GoogleFonts.outfit(textStyle: jakarta.headlineSmall, fontWeight: FontWeight.w800),
      titleLarge: GoogleFonts.outfit(textStyle: jakarta.titleLarge, fontWeight: FontWeight.w800),
      titleMedium: GoogleFonts.outfit(textStyle: jakarta.titleMedium, fontWeight: FontWeight.w700),
    );
  }

  /// Sharp sporty Outfit style for bid amounts, timers, headers, and scores.
  static TextStyle display({
    double size = 18,
    FontWeight weight = FontWeight.w900,
    Color? color,
    double? letterSpacing,
    double? height,
    bool tabular = true,
  }) {
    return GoogleFonts.outfit(
      fontSize: size,
      fontWeight: weight,
      color: color,
      letterSpacing: letterSpacing,
      height: height,
      fontFeatures: tabular ? const [FontFeature.tabularFigures()] : null,
    );
  }
}
