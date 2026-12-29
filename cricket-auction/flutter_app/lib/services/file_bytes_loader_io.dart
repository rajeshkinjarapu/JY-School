import 'dart:io';
import 'dart:typed_data';
import 'package:path_provider/path_provider.dart';

Future<Uint8List?> readRecordedBytes(String path) async {
  try {
    final file = File(path);
    if (!await file.exists()) return null;
    final bytes = await file.readAsBytes();
    try {
      await file.delete();
    } catch (_) {}
    return bytes;
  } catch (_) {
    return null;
  }
}

Future<String?> getVoiceTempPath() async {
  try {
    final dir = await getTemporaryDirectory();
    return '${dir.path}/ca_voice_${DateTime.now().millisecondsSinceEpoch}.m4a';
  } catch (_) {
    return null;
  }
}
