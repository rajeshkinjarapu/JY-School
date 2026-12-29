import 'package:audioplayers/audioplayers.dart';
import '../config/app_config.dart';

class AuctionSoundService {
  final AudioPlayer _player = AudioPlayer();
  bool isMuted = false;

  Future<void> playTeamSoldSong(String? teamCode) async {
    if (isMuted) return;
    final cleanCode = (teamCode ?? 'SOLD').trim().toUpperCase();
    final url = '${AppConfig.serverUrl}/api/team-song?code=${Uri.encodeComponent(cleanCode.isEmpty ? 'SOLD' : cleanCode)}';
    try {
      await _player.stop();
      await _player.setReleaseMode(ReleaseMode.stop);
      await _player.setVolume(0.5);
      await _player.play(UrlSource(url));
    } catch (_) {
      // Ignore autoplay/network/missing-file errors gracefully
    }
  }

  Future<void> playUnsoldSound() async {
    if (isMuted) return;
    final url = '${AppConfig.serverUrl}/api/team-song?code=UNSOLD';
    try {
      await _player.stop();
      await _player.setReleaseMode(ReleaseMode.stop);
      await _player.setVolume(0.7);
      await _player.play(UrlSource(url));
    } catch (_) {
      // Ignore autoplay/network/missing-file errors gracefully
    }
  }

  Future<void> stop() async {
    try {
      await _player.stop();
    } catch (_) {}
  }

  void dispose() {
    _player.dispose();
  }
}
