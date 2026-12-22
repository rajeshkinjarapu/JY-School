import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// ============================================================================
/// JY School ERP — Central Design System
/// ----------------------------------------------------------------------------
/// Single source of truth for colours, typography, spacing, radii and shadows.
/// Implements the standards defined in `Security_Officer_App_Plan.md` §8
/// (navy header, light background, Outfit/Poppins typography, 4pt grid,
/// 16–22 card radius, soft shadow, WCAG AA contrast).
///
/// Light theme only — per project hard constraint (no dark mode).
/// ============================================================================

/// Brand + semantic colour palette.
class AppColors {
  AppColors._();

  // ---------------------------------------------------------- brand --------
  /// Deep Navy — the primary brand colour used for all headers.
  static const Color navy = Color(0xFF132A54);

  /// Darker navy — header bottom border and gradient depth.
  static const Color navyDeep = Color(0xFF0B1F42);

  /// Mid navy — gradient stop for hero / header banners.
  static const Color navyMid = Color(0xFF2C4A8A);

  /// Indigo — the neutral action accent (buttons, active states).
  static const Color indigo = Color(0xFF4F46E5);
  static const Color indigoLight = Color(0xFF6366F1);

  /// Teal — the secondary brand accent (outside / info movement).
  static const Color teal = Color(0xFF0F766E);

  // ------------------------------------------------------- surfaces --------
  /// App background — the soft blue-grey canvas.
  static const Color bg = Color(0xFFF1F5FB);
  static const Color surface = Colors.white;

  // ----------------------------------------------------------- text --------
  /// Primary text (ink).
  static const Color ink = Color(0xFF0F172A);

  /// Secondary text (muted).
  static const Color muted = Color(0xFF64748B);

  /// Tertiary text (faded) — hints and captions.
  static const Color faded = Color(0xFF94A3B8);

  /// Subtitle text on navy headers.
  static const Color onNavyMuted = Color(0xFFB6C2DE);

  // ---------------------------------------------------------- lines --------
  static const Color border = Color(0xFFE2E8F0);
  static const Color borderSoft = Color(0xFFE9EEF7);
  static const Color chipMuted = Color(0xFFD3DCEA);

  // --------------------------------------------------------- status --------
  /// Approved / present / inside campus.
  static const Color emerald = Color(0xFF059669);
  static const Color emeraldDeep = Color(0xFF047857);
  static const Color emeraldTint = Color(0xFFECFDF5);
  static const Color emeraldBorder = Color(0xFFA7F3D0);

  /// Pending / awaiting approval.
  static const Color amber = Color(0xFFD97706);
  static const Color amberTint = Color(0xFFFEF3C7);

  /// Rejected / overdue / danger.
  static const Color rose = Color(0xFFE11D48);
  static const Color roseTint = Color(0xFFFFF1F2);
  static const Color roseBorder = Color(0xFFFECDD3);

  /// Informational sky blue.
  static const Color sky = Color(0xFF0284C7);
  static const Color skyTint = Color(0xFFE0F2FE);

  static const Color indigoTint = Color(0xFFEEF2FF);

  // ------------------------------------------------------ gradients --------
  /// Hero / app-bar navy gradient.
  static const LinearGradient navyBanner = LinearGradient(
    colors: [navy, navyMid],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  /// Action-button indigo gradient.
  static const LinearGradient indigoAction = LinearGradient(
    colors: [indigoLight, indigo],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  /// Danger / sign-out gradient.
  static const LinearGradient dangerAction = LinearGradient(
    colors: [Color(0xFFFF4E6A), rose],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}

/// Corner radii (4pt-grid friendly).
class AppRadius {
  AppRadius._();
  static const double xs = 10;
  static const double sm = 14;
  static const double md = 16;
  static const double lg = 20;
  static const double xl = 22;
  static const double pill = 999;

  static const BorderRadius rSm = BorderRadius.all(Radius.circular(sm));
  static const BorderRadius rMd = BorderRadius.all(Radius.circular(md));
  static const BorderRadius rLg = BorderRadius.all(Radius.circular(lg));
  static const BorderRadius rXl = BorderRadius.all(Radius.circular(xl));
}

/// Elevation / shadow presets (soft, low-opacity — never harsh black).
class AppShadow {
  AppShadow._();

  /// Subtle card lift.
  static List<BoxShadow> card = [
    BoxShadow(
      color: Colors.black.withOpacity(0.04),
      blurRadius: 10,
      offset: const Offset(0, 4),
    ),
  ];

  /// Tinted coloured glow used behind stat tiles / accent cards.
  static List<BoxShadow> tinted(Color color, {double opacity = 0.10}) => [
        BoxShadow(
          color: color.withOpacity(opacity),
          blurRadius: 12,
          offset: const Offset(0, 5),
        ),
      ];

  /// Elevated hero banner shadow.
  static List<BoxShadow> hero = [
    BoxShadow(
      color: AppColors.navy.withOpacity(0.22),
      blurRadius: 16,
      offset: const Offset(0, 8),
    ),
  ];
}

/// Typography helpers backed by Google Fonts (Outfit heading / Poppins body).
class AppText {
  AppText._();

  static TextStyle heading({
    double size = 16,
    Color color = AppColors.ink,
    FontWeight weight = FontWeight.w800,
  }) =>
      GoogleFonts.outfit(color: color, fontSize: size, fontWeight: weight);

  static TextStyle body({
    double size = 12.5,
    Color color = AppColors.muted,
    FontWeight weight = FontWeight.w500,
    double? height,
  }) =>
      GoogleFonts.poppins(
        color: color,
        fontSize: size,
        fontWeight: weight,
        height: height,
      );

  /// Uppercase micro-label (letter-spaced caption).
  static TextStyle label({
    double size = 10,
    Color color = AppColors.faded,
  }) =>
      GoogleFonts.outfit(
        color: color,
        fontSize: size,
        fontWeight: FontWeight.w800,
        letterSpacing: 0.6,
      );
}

/// Shared decorations used across every screen for a uniform look.
class AppDecor {
  AppDecor._();

  /// Standard white content card.
  static BoxDecoration card({Color? borderColor}) => BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.rMd,
        border: Border.all(color: borderColor ?? AppColors.border),
        boxShadow: AppShadow.card,
      );

  /// Status pill (background tint + coloured text) used for badges.
  static BoxDecoration pill(Color color) => BoxDecoration(
        color: color.withOpacity(0.10),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      );

  /// Themed AppBar for a Security screen — deep navy, no refresh action.
  static PreferredSizeWidget securityAppBar({
    required String title,
    String? subtitle,
    List<Widget> actions = const [],
    PreferredSizeWidget? bottom,
  }) {
    return AppBar(
      backgroundColor: Colors.transparent,
      surfaceTintColor: Colors.transparent,
      flexibleSpace: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF00114F), Color(0xFF000A30)],
            begin: Alignment.centerLeft,
            end: Alignment.centerRight,
          ),
        ),
      ),
      elevation: 0,
      foregroundColor: Colors.white,
      iconTheme: const IconThemeData(color: Colors.white),
      titleSpacing: subtitle == null ? null : 12,
      title: subtitle == null
          ? Text(
              title,
              style: GoogleFonts.outfit(
                color: Colors.white,
                fontWeight: FontWeight.w800,
                fontSize: 18,
              ),
            )
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  title,
                  style: GoogleFonts.outfit(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                    fontSize: 18,
                  ),
                ),
                Text(
                  subtitle,
                  style: GoogleFonts.poppins(
                    color: AppColors.onNavyMuted,
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
      actions: actions,
      bottom: bottom ??
          PreferredSize(
            preferredSize: const Size.fromHeight(1),
            child: Container(height: 1, color: AppColors.navyDeep),
          ),
    );
  }
}
