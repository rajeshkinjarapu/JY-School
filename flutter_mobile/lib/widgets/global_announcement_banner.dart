import 'dart:async';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';

import '../screens/announcement_details_screen.dart';
import '../services/api_service.dart';
import 'custom_network_image.dart';

/// Shared auto-sliding announcement banner (images + YouTube video thumbnails,
/// no dot indicators, automatic expiry filtering). Used across Accountant,
/// Security, Front Office, and any other flavor/role dashboards so every app
/// shows the exact same clean announcement banner experience.
class GlobalAnnouncementBanner extends StatefulWidget {
  final String userRole;
  final EdgeInsetsGeometry margin;

  const GlobalAnnouncementBanner({
    super.key,
    required this.userRole,
    this.margin = const EdgeInsets.symmetric(horizontal: 16),
  });

  @override
  State<GlobalAnnouncementBanner> createState() =>
      _GlobalAnnouncementBannerState();
}

class _GlobalAnnouncementBannerState extends State<GlobalAnnouncementBanner> {
  final PageController _pageController = PageController();
  Timer? _autoSlideTimer;
  List<Map<String, dynamic>> _slides = [];
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    _fetchAnnouncements();
  }

  @override
  void dispose() {
    _autoSlideTimer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  static String? _extractYouTubeId(String url) {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return null;
    final uri = Uri.tryParse(trimmed);
    if (uri == null) return null;
    final host = uri.host.toLowerCase();
    if (host.contains('youtu.be')) {
      return uri.pathSegments.isNotEmpty ? uri.pathSegments.first : null;
    }
    if (host.contains('youtube.com')) {
      final v = uri.queryParameters['v'];
      if (v != null && v.isNotEmpty) return v;
      final idx = uri.pathSegments.indexOf('shorts');
      if (idx != -1 && idx + 1 < uri.pathSegments.length) {
        return uri.pathSegments[idx + 1];
      }
      final eIdx = uri.pathSegments.indexOf('embed');
      if (eIdx != -1 && eIdx + 1 < uri.pathSegments.length) {
        return uri.pathSegments[eIdx + 1];
      }
    }
    return null;
  }

  Future<void> _fetchAnnouncements() async {
    try {
      final res = await ApiService.getAnnouncements();
      if (!mounted || res['success'] != true) return;
      final rawData = res['data'];
      List<dynamic> items = [];
      if (rawData is List) {
        items = rawData;
      } else if (rawData is Map && rawData['items'] is List) {
        items = rawData['items'] as List;
      }

      final now = DateTime.now();
      final List<Map<String, dynamic>> slides = [];
      for (final rawItem in items) {
        if (rawItem is! Map) continue;
        final ann = Map<String, dynamic>.from(rawItem);

        // Skip expired announcements
        final exp = ann['expiresAt'];
        if (exp != null && exp.toString().trim().isNotEmpty && exp.toString() != 'null') {
          try {
            if (DateTime.parse(exp.toString()).isBefore(now)) continue;
          } catch (_) {}
        }

        final List<String> candidates = [];
        final primary = (ann['imageUrl'] ??
                ann['image'] ??
                ann['posterUrl'] ??
                ann['attachmentUrl'] ??
                '')
            .toString()
            .trim();
        if (primary.isNotEmpty && primary != 'null' && primary != 'undefined') {
          candidates.add(primary);
        }
        if (ann['attachments'] is List) {
          for (final att in ann['attachments']) {
            final s = (att ?? '').toString().trim();
            if (s.isNotEmpty && s != 'null' && s != 'undefined' && !candidates.contains(s)) {
              candidates.add(s);
            }
          }
        }

        for (final img in candidates) {
          final ytId = _extractYouTubeId(img);
          if (ytId != null) {
            slides.add({
              'image': 'https://img.youtube.com/vi/$ytId/hqdefault.jpg',
              'announcement': ann,
              'isVideo': true,
              'videoUrl': img,
            });
            continue;
          }
          if (img.startsWith('data:image') || !img.toLowerCase().endsWith('.pdf')) {
            slides.add({
              'image': img,
              'announcement': ann,
              'isVideo': false,
              'videoUrl': '',
            });
          }
        }
      }

      if (!mounted) return;
      setState(() {
        _slides = slides;
        _currentIndex = 0;
      });
      _startAutoSlide();
    } catch (_) {}
  }

  void _startAutoSlide() {
    _autoSlideTimer?.cancel();
    if (_slides.length <= 1) return;
    _autoSlideTimer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (!mounted || !_pageController.hasClients || _slides.length <= 1) return;
      final next = (_currentIndex + 1) % _slides.length;
      _pageController.animateToPage(
        next,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_slides.isEmpty) return const SizedBox.shrink();

    return Container(
      margin: widget.margin,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF4F46E5).withOpacity(0.22),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: AspectRatio(
          aspectRatio: 1200 / 520,
          child: PageView.builder(
            controller: _pageController,
            itemCount: _slides.length,
            onPageChanged: (i) => _currentIndex = i,
            itemBuilder: (context, index) {
              final slide = _slides[index];
              final String rawImg = (slide['image'] ?? '').toString();
              final bool isVideo = slide['isVideo'] == true;
              final String videoUrl = (slide['videoUrl'] ?? '').toString().trim();
              final Map<String, dynamic> ann =
                  Map<String, dynamic>.from(slide['announcement'] as Map);
              final String title = (ann['title'] ?? 'Latest Announcement').toString();
              final String content = (ann['content'] ?? '').toString();

              return GestureDetector(
                onTap: () async {
                  if (isVideo && videoUrl.isNotEmpty) {
                    final uri = Uri.tryParse(videoUrl);
                    if (uri != null) {
                      final launched = await launchUrl(
                        uri,
                        mode: LaunchMode.externalApplication,
                      );
                      if (launched) return;
                    }
                  }
                  if (!context.mounted) return;
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => AnnouncementDetailsScreen(
                        announcement: ann,
                        userRole: widget.userRole,
                      ),
                    ),
                  );
                },
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    CustomNetworkImage(
                      ApiService.getImageUrl(rawImg),
                      fit: BoxFit.cover,
                      width: double.infinity,
                      height: double.infinity,
                      errorBuilder: (_, __, ___) => Container(
                        padding: const EdgeInsets.all(14),
                        decoration: const BoxDecoration(
                          gradient: LinearGradient(
                            colors: [Color(0xFF7C3AED), Color(0xFF4F46E5)],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.outfit(
                                color: Colors.white,
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              content,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.poppins(
                                color: Colors.white.withOpacity(0.9),
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    if (isVideo)
                      Center(
                        child: Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            color: Colors.black.withOpacity(0.55),
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 2),
                          ),
                          child: const Icon(
                            Icons.play_arrow_rounded,
                            color: Colors.white,
                            size: 30,
                          ),
                        ),
                      ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
