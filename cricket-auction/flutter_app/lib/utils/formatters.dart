import 'package:flutter/material.dart';

class AuctionFormatters {
  static String formatMoney(num amount, String currencyMode) {
    final n = amount.round();
    if (currencyMode == 'POINTS') {
      return '${_indianComma(n)} Pts';
    }
    if (currencyMode == 'INR') {
      return '₹${_indianComma(n)}';
    }
    // LAKHS (100 = 1 Cr)
    if (n >= 100) {
      final cr = n / 100.0;
      final txt = cr.toStringAsFixed(2).replaceAll(RegExp(r'\.?0+$'), '');
      return '₹$txt Cr';
    }
    return '₹$n L';
  }

  static String _indianComma(int value) {
    final neg = value < 0;
    final s = value.abs().toString();
    if (s.length <= 3) return neg ? '-$s' : s;
    final last3 = s.substring(s.length - 3);
    final rest = s.substring(0, s.length - 3);
    final buffer = StringBuffer();
    int count = 0;
    for (int i = rest.length - 1; i >= 0; i--) {
      buffer.write(rest[i]);
      count++;
      if (count % 2 == 0 && i != 0) {
        buffer.write(',');
      }
    }
    final formattedRest = buffer.toString().split('').reversed.join();
    final out = '$formattedRest,$last3';
    return neg ? '-$out' : out;
  }

  static Color hexToColor(String? hex, {Color fallback = const Color(0xFF1E3A8A)}) {
    if (hex == null || hex.trim().isEmpty) return fallback;
    final clean = hex.replaceAll('#', '').trim();
    if (clean.length == 6) {
      final val = int.tryParse('FF$clean', radix: 16);
      if (val != null) return Color(val);
    } else if (clean.length == 8) {
      final val = int.tryParse(clean, radix: 16);
      if (val != null) return Color(val);
    }
    return fallback;
  }

  static String roleLabel(String role) {
    switch (role.toUpperCase()) {
      case 'BAT':
        return 'BATSMAN';
      case 'BOWL':
        return 'BOWLER';
      case 'AR':
        return 'ALL-ROUNDER';
      case 'WK':
        return 'WICKETKEEPER';
      default:
        return role.toUpperCase();
    }
  }

  static Color roleColor(String role) {
    switch (role.toUpperCase()) {
      case 'BAT':
        return const Color(0xFF38BDF8);
      case 'BOWL':
        return const Color(0xFF34D399);
      case 'AR':
        return const Color(0xFFF5B700);
      case 'WK':
        return const Color(0xFFA78BFA);
      default:
        return const Color(0xFF94A3B8);
    }
  }
}
