import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../services/api_service.dart';
import '../../widgets/custom_network_image.dart';

class HrColors {
  static const Color bg = Color(0xFFF4F7FE);
  static const Color surface = Colors.white;
  static const Color navy = Color(0xFF0F172A);
  static const Color slate = Color(0xFF64748B);
  static const Color border = Color(0xFFE2E8F0);
  static const Color indigo = Color(0xFF4F46E5);
  static const Color violet = Color(0xFF7C3AED);
  static const Color emerald = Color(0xFF10B981);
  static const Color amber = Color(0xFFF59E0B);
  static const Color rose = Color(0xFFE11D48);
  static const Color sky = Color(0xFF0EA5E9);
  static const Color teal = Color(0xFF0D9488);

  static const LinearGradient headerGradient = LinearGradient(
    colors: [Color(0xFF312E81), Color(0xFF4F46E5), Color(0xFF7C3AED)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}

final List<List<Color>> _hrAvatarGradients = [
  [const Color(0xFF6366F1), const Color(0xFF4F46E5)],
  [const Color(0xFF2DD4BF), const Color(0xFF0D9488)],
  [const Color(0xFFFB7185), const Color(0xFFE11D48)],
  [const Color(0xFFFBBF24), const Color(0xFFF97316)],
  [const Color(0xFF38BDF8), const Color(0xFF2563EB)],
  [const Color(0xFFA78BFA), const Color(0xFF7C3AED)],
];

String hrFormatCurrency(dynamic amount) {
  final num val = amount is num ? amount : (double.tryParse(amount?.toString() ?? '0') ?? 0);
  return NumberFormat.currency(symbol: '₹', decimalDigits: 0, locale: 'en_IN').format(val);
}

String hrShortDate(dynamic raw) {
  if (raw == null) return '—';
  final s = raw.toString().trim();
  if (s.isEmpty) return '—';
  if (s.contains('T')) return s.split('T').first;
  return s;
}

String hrMonthName(int month) {
  const names = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  if (month >= 1 && month <= 12) return names[month - 1];
  return 'Month';
}

void hrShowSnack(BuildContext context, String message, {bool isError = false}) {
  if (!context.mounted) return;
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(
        message,
        style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, fontSize: 13),
      ),
      backgroundColor: isError ? HrColors.rose : HrColors.emerald,
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      margin: const EdgeInsets.all(14),
    ),
  );
}

Future<void> hrLaunchWhatsApp(BuildContext context, String? phone) async {
  final raw = (phone ?? '').trim();
  if (raw.isEmpty) {
    hrShowSnack(context, 'Phone number not available', isError: true);
    return;
  }
  String clean = raw.replaceAll(RegExp(r'\D'), '');
  if (!clean.startsWith('91') && clean.length == 10) {
    clean = '91$clean';
  }
  final uri = Uri.parse('https://wa.me/$clean');
  try {
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  } catch (_) {
    hrShowSnack(context, 'Could not open WhatsApp', isError: true);
  }
}

Future<void> hrLaunchCall(BuildContext context, String? phone) async {
  final raw = (phone ?? '').trim();
  if (raw.isEmpty) {
    hrShowSnack(context, 'Phone number not available', isError: true);
    return;
  }
  final uri = Uri.parse('tel:$raw');
  try {
    await launchUrl(uri);
  } catch (_) {
    hrShowSnack(context, 'Could not open dialer', isError: true);
  }
}

Future<void> hrLaunchUrl(BuildContext context, String? rawUrl) async {
  final urlStr = ApiService.getImageUrl(rawUrl);
  if (urlStr.isEmpty) {
    hrShowSnack(context, 'Document link is empty', isError: true);
    return;
  }
  final uri = Uri.tryParse(urlStr);
  if (uri == null) {
    hrShowSnack(context, 'Invalid URL', isError: true);
    return;
  }
  try {
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  } catch (_) {
    hrShowSnack(context, 'Unable to open document', isError: true);
  }
}

Future<bool> hrConfirmDelete(
  BuildContext context, {
  required String title,
  required String message,
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      title: Text(
        title,
        style: GoogleFonts.outfit(fontWeight: FontWeight.bold, color: HrColors.navy),
      ),
      content: Text(
        message,
        style: GoogleFonts.plusJakartaSans(fontSize: 13.5, color: HrColors.slate),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(ctx).pop(false),
          child: Text('Cancel', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600)),
        ),
        ElevatedButton(
          style: ElevatedButton.styleFrom(
            backgroundColor: HrColors.rose,
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
          ),
          onPressed: () => Navigator.of(ctx).pop(true),
          child: Text('Delete', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        ),
      ],
    ),
  );
  return result == true;
}

class HrAppBar extends StatelessWidget implements PreferredSizeWidget {
  final String title;
  final String? subtitle;
  final List<Widget>? actions;
  final PreferredSizeWidget? bottom;

  const HrAppBar({
    super.key,
    required this.title,
    this.subtitle,
    this.actions,
    this.bottom,
  });

  @override
  Size get preferredSize => Size.fromHeight(kToolbarHeight + (bottom?.preferredSize.height ?? 0));

  @override
  Widget build(BuildContext context) {
    return AppBar(
      elevation: 0,
      foregroundColor: Colors.white,
      backgroundColor: Colors.transparent,
      flexibleSpace: Container(
        decoration: const BoxDecoration(gradient: HrColors.headerGradient),
      ),
      title: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            title,
            style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 19, color: Colors.white),
          ),
          if (subtitle != null && subtitle!.isNotEmpty)
            Text(
              subtitle!,
              style: GoogleFonts.plusJakartaSans(fontSize: 11, color: Colors.white.withOpacity(0.82)),
            ),
        ],
      ),
      actions: actions,
      bottom: bottom,
    );
  }
}

class HrKpiTile extends StatelessWidget {
  final String label;
  final String value;
  final String? subtitle;
  final IconData icon;
  final Color color;
  final bool isSelected;
  final VoidCallback? onTap;

  const HrKpiTile({
    super.key,
    required this.label,
    required this.value,
    this.subtitle,
    required this.icon,
    required this.color,
    this.isSelected = false,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: isSelected ? color.withOpacity(0.10) : Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: isSelected ? color : HrColors.border,
            width: isSelected ? 1.6 : 1,
          ),
          boxShadow: [
            BoxShadow(
              color: color.withOpacity(isSelected ? 0.12 : 0.05),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: color.withOpacity(0.12),
                    borderRadius: BorderRadius.circular(11),
                  ),
                  child: Icon(icon, color: color, size: 19),
                ),
                const Spacer(),
                if (onTap != null)
                  Icon(Icons.arrow_forward_ios_rounded, size: 12, color: color.withOpacity(0.6)),
              ],
            ),
            const SizedBox(height: 10),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.outfit(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: HrColors.navy,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: HrColors.slate,
              ),
            ),
            if (subtitle != null && subtitle!.isNotEmpty) ...[
              const SizedBox(height: 3),
              Text(
                subtitle!,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w500,
                  color: color,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class HrStatusBadge extends StatelessWidget {
  final String label;
  final Color? color;

  const HrStatusBadge(this.label, {super.key, this.color});

  Color _resolveColor() {
    if (color != null) return color!;
    final upper = label.toUpperCase();
    if (upper.contains('ACTIVE') && !upper.contains('INACTIVE') ||
        upper.contains('COMPLETED') ||
        upper.contains('VERIFIED') ||
        upper.contains('RESOLVED') ||
        upper.contains('REVIEWED') ||
        upper.contains('ON TIME') ||
        upper.contains('EXCELLENT') ||
        upper.contains('PAID')) {
      return HrColors.emerald;
    }
    if (upper.contains('APPROVED') ||
        upper.contains('GOOD') ||
        upper.contains('TEACHING') && !upper.contains('NON')) {
      return HrColors.indigo;
    }
    if (upper.contains('PENDING') ||
        upper.contains('SUBMITTED') ||
        upper.contains('EARLY') ||
        upper.contains('SATISFACTORY') ||
        upper.contains('MEDIUM')) {
      return HrColors.amber;
    }
    if (upper.contains('REJECT') ||
        upper.contains('LATE') ||
        upper.contains('OPEN') ||
        upper.contains('HIGH') ||
        upper.contains('URGENT') ||
        upper.contains('INACTIVE') ||
        upper.contains('NEEDS')) {
      return HrColors.rose;
    }
    return HrColors.slate;
  }

  @override
  Widget build(BuildContext context) {
    final c = _resolveColor();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: c.withOpacity(0.11),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: c.withOpacity(0.28)),
      ),
      child: Text(
        label,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 10.5,
          fontWeight: FontWeight.w700,
          color: c,
        ),
      ),
    );
  }
}

class HrStaffAvatar extends StatelessWidget {
  final String name;
  final String? photoUrl;
  final double size;

  const HrStaffAvatar({
    super.key,
    required this.name,
    this.photoUrl,
    this.size = 44,
  });

  String _initials() {
    final trimmed = name.trim();
    if (trimmed.isEmpty) return 'ST';
    final parts = trimmed.split(RegExp(r'\s+'));
    if (parts.length >= 2) {
      return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    }
    return trimmed.substring(0, trimmed.length >= 2 ? 2 : 1).toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final safe = name.trim().isEmpty ? 'Staff' : name.trim();
    final grad = _hrAvatarGradients[safe.codeUnitAt(0) % _hrAvatarGradients.length];
    final resolved = ApiService.getImageUrl(photoUrl);

    if (resolved.isNotEmpty) {
      return Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(size * 0.30),
          border: Border.all(color: Colors.white, width: 1.5),
          boxShadow: [
            BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 6, offset: const Offset(0, 2)),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(size * 0.27),
          child: CustomNetworkImage(
            resolved,
            fit: BoxFit.cover,
            width: size,
            height: size,
            headers: const {'ngrok-skip-browser-warning': '69420'},
            errorBuilder: (_, __, ___) => _fallback(grad),
          ),
        ),
      );
    }
    return _fallback(grad);
  }

  Widget _fallback(List<Color> grad) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.30),
        gradient: LinearGradient(colors: grad, begin: Alignment.topLeft, end: Alignment.bottomRight),
        boxShadow: [
          BoxShadow(color: grad[1].withOpacity(0.28), blurRadius: 6, offset: const Offset(0, 3)),
        ],
      ),
      alignment: Alignment.center,
      child: Text(
        _initials(),
        style: GoogleFonts.outfit(
          color: Colors.white,
          fontWeight: FontWeight.w700,
          fontSize: size * 0.35,
        ),
      ),
    );
  }
}

class HrEmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const HrEmptyState({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 40),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 68,
              height: 68,
              decoration: BoxDecoration(
                color: HrColors.indigo.withOpacity(0.08),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, size: 32, color: HrColors.indigo.withOpacity(0.6)),
            ),
            const SizedBox(height: 14),
            Text(
              title,
              textAlign: TextAlign.center,
              style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w700, color: HrColors.navy),
            ),
            const SizedBox(height: 6),
            Text(
              subtitle,
              textAlign: TextAlign.center,
              style: GoogleFonts.plusJakartaSans(fontSize: 13, color: HrColors.slate),
            ),
          ],
        ),
      ),
    );
  }
}

/// Interactive searchable picker bottom sheet for selecting a staff member
/// from `/api/hr/staff`.
Future<Map<String, dynamic>?> showHrStaffPickerSheet(
  BuildContext context, {
  required List<dynamic> staffList,
  String title = 'Select Staff Member',
}) async {
  String search = '';
  return showModalBottomSheet<Map<String, dynamic>>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) {
      return StatefulBuilder(
        builder: (ctx, setModalState) {
          final filtered = staffList.where((item) {
            if (item is! Map) return false;
            if (search.trim().isEmpty) return true;
            final q = search.toLowerCase();
            final name = (item['fullName'] ?? '').toString().toLowerCase();
            final code = (item['employeeCode'] ?? '').toString().toLowerCase();
            final dept = (item['departmentName'] ?? '').toString().toLowerCase();
            return name.contains(q) || code.contains(q) || dept.contains(q);
          }).toList();

          return SafeArea(
            bottom: true,
            child: Container(
              height: MediaQuery.of(ctx).size.height * 0.72,
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              child: Column(
                children: [
                  const SizedBox(height: 10),
                  Container(
                    width: 44,
                    height: 4,
                    decoration: BoxDecoration(
                      color: HrColors.border,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(18, 14, 18, 10),
                    child: Row(
                      children: [
                        Text(
                          title,
                          style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w700, color: HrColors.navy),
                        ),
                        const Spacer(),
                        IconButton(
                          icon: const Icon(Icons.close_rounded),
                          onPressed: () => Navigator.of(ctx).pop(),
                        ),
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: TextField(
                      onChanged: (v) => setModalState(() => search = v),
                      decoration: InputDecoration(
                        hintText: 'Search by name, code, or department...',
                        prefixIcon: const Icon(Icons.search_rounded, size: 20),
                        filled: true,
                        fillColor: HrColors.bg,
                        contentPadding: const EdgeInsets.symmetric(vertical: 10, horizontal: 14),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: BorderSide.none,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Expanded(
                    child: filtered.isEmpty
                        ? const HrEmptyState(
                            icon: Icons.person_search_rounded,
                            title: 'No staff matched',
                            subtitle: 'Try a different name or employee code',
                          )
                        : ListView.separated(
                            padding: const EdgeInsets.fromLTRB(16, 6, 16, 20),
                            itemCount: filtered.length,
                            separatorBuilder: (_, __) => const SizedBox(height: 8),
                            itemBuilder: (_, idx) {
                              final s = Map<String, dynamic>.from(filtered[idx] as Map);
                              final name = (s['fullName'] ?? 'Staff').toString();
                              final code = (s['employeeCode'] ?? '').toString();
                              final cat = (s['category'] ?? '').toString();
                              final dept = (s['departmentName'] ?? '').toString();
                              return InkWell(
                                borderRadius: BorderRadius.circular(14),
                                onTap: () => Navigator.of(ctx).pop(s),
                                child: Container(
                                  padding: const EdgeInsets.all(12),
                                  decoration: BoxDecoration(
                                    color: HrColors.bg,
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(color: HrColors.border),
                                  ),
                                  child: Row(
                                    children: [
                                      HrStaffAvatar(name: name, photoUrl: s['photoUrl']?.toString(), size: 40),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              name,
                                              style: GoogleFonts.outfit(
                                                fontWeight: FontWeight.w700,
                                                fontSize: 14.5,
                                                color: HrColors.navy,
                                              ),
                                            ),
                                            const SizedBox(height: 2),
                                            Text(
                                              [code, cat, dept].where((e) => e.isNotEmpty).join(' • '),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: GoogleFonts.plusJakartaSans(
                                                fontSize: 11.5,
                                                color: HrColors.slate,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      const Icon(Icons.chevron_right_rounded, color: HrColors.indigo),
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                  ),
                ],
              ),
            ),
          );
        },
      );
    },
  );
}

InputDecoration hrInputDecoration(String label, {IconData? icon, String? hint}) {
  return InputDecoration(
    labelText: label,
    hintText: hint,
    prefixIcon: icon != null ? Icon(icon, size: 19, color: HrColors.indigo) : null,
    filled: true,
    fillColor: HrColors.bg,
    labelStyle: GoogleFonts.plusJakartaSans(fontSize: 13, color: HrColors.slate, fontWeight: FontWeight.w600),
    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: HrColors.border),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: HrColors.border),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: HrColors.indigo, width: 1.5),
    ),
  );
}
