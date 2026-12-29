import 'dart:typed_data';
import 'package:http/http.dart' as http;

Future<Uint8List?> readRecordedBytes(String path) async {
  try {
    final res = await http.get(Uri.parse(path)).timeout(const Duration(seconds: 6));
    if (res.statusCode == 200) return res.bodyBytes;
  } catch (_) {}
  return null;
}

Future<String?> getVoiceTempPath() async => '';
