import 'dart:convert';
import 'package:dio/dio.dart' as dio;
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'offline_sync_service.dart';
import '../config/branding.dart';
import '../main.dart';

class ApiService {
  static const String baseUrl = 'http://66.116.252.191:19998';
  static Future<bool>? _refreshInFlight;
  static bool _isLoggingOut = false;

  static String getImageUrl(String? photoUrl) {
    if (photoUrl == null || photoUrl.isEmpty) return '';
    final trimmed = photoUrl.trim().replaceAll('\\', '/');
    if (trimmed.isEmpty || trimmed == 'null' || trimmed == 'undefined') return '';
    
    // Fix for localhost URLs from backend in mobile app
    if (trimmed.contains('localhost:')) {
      final uri = Uri.tryParse(trimmed);
      if (uri != null && uri.path.isNotEmpty) {
        return '$baseUrl${uri.path}';
      }
    }
    
    if (trimmed.startsWith('http') || trimmed.startsWith('data:')) return trimmed;
    if (trimmed.startsWith('/')) return '$baseUrl$trimmed';
    return '$baseUrl/$trimmed';
  }

  static String getAppIconUrl(String filename) {
    if (filename.isEmpty) return '';
    final clean = filename.trim().replaceAll('app icons/', '').replaceAll('app icons\\', '');
    return '$baseUrl/app-icons/${Uri.encodeComponent(clean)}';
  }

  // Base headers for API requests
  static Map<String, String> _getHeaders({String? token, bool isMultipart = false}) {
    final headers = <String, String>{
      'ngrok-skip-browser-warning': '69420',
    };
    if (!isMultipart) {
      headers['Content-Type'] = 'application/json';
    }
    if (token != null) {
      headers['Authorization'] = 'Bearer $token';
    } else if (Branding.activeSchoolCode != null && Branding.activeSchoolCode!.isNotEmpty) {
      headers['X-Tenant-Code'] = Branding.activeSchoolCode!;
    }
    return headers;
  }

  // Get active session token
  static Future<dynamic> get(String endpoint) async {
    final token = await getToken();
    final res = await http.get(Uri.parse('$baseUrl$endpoint'), headers: _getHeaders(token: token));
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return jsonDecode(res.body);
    }
    return null;
  }

  static Future<dynamic> post(String endpoint, Map<String, dynamic> body) async {
    final token = await getToken();
    final res = await http.post(Uri.parse('$baseUrl$endpoint'), headers: _getHeaders(token: token), body: jsonEncode(body));
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return jsonDecode(res.body);
    }
    return null;
  }

  static Future<dynamic> put(String endpoint, Map<String, dynamic> body) async {
    final token = await getToken();
    final res = await http.put(Uri.parse('$baseUrl$endpoint'), headers: _getHeaders(token: token), body: jsonEncode(body));
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return jsonDecode(res.body);
    }
    return null;
  }

  static Future<dynamic> patch(String endpoint, Map<String, dynamic> body) async {
    final token = await getToken();
    final res = await http.patch(Uri.parse('$baseUrl$endpoint'), headers: _getHeaders(token: token), body: jsonEncode(body));
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return jsonDecode(res.body);
    }
    return null;
  }

  static Future<dynamic> delete(String endpoint) async {
    final token = await getToken();
    final res = await http.delete(Uri.parse('$baseUrl$endpoint'), headers: _getHeaders(token: token));
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return jsonDecode(res.body);
    }
    return null;
  }

  static Future<http.StreamedResponse> uploadFile(String endpoint, dynamic file, {String fieldName = 'file'}) async {
    final token = await getToken();
    var request = http.MultipartRequest('POST', Uri.parse('$baseUrl$endpoint'));
    request.headers.addAll(_getHeaders(token: token, isMultipart: true));
    request.files.add(await http.MultipartFile.fromPath(fieldName, file.path));
    return await request.send();
  }

  static Future<Map<String, dynamic>> uploadStudentPhoto(dynamic file) async {
    try {
      final streamedResponse = await uploadFile('/api/uploads/image', file);
      final response = await http.Response.fromStream(streamedResponse);
      final data = jsonDecode(response.body);
      if (response.statusCode >= 200 && response.statusCode < 300) {
        final url = data['url'] ?? data['data']?['url'];
        if (url != null && url.toString().isNotEmpty) {
          return {'success': true, 'url': url.toString()};
        }
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to upload photo'};
    } catch (e) {
      return {'success': false, 'message': 'Upload error: $e'};
    }
  }

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('accessToken');
  }

  // Load cached tenant branding from SharedPreferences on app startup
  static Future<Map<String, dynamic>?> loadCachedTenantBranding() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString('tenant_branding');
      if (raw != null && raw.isNotEmpty) {
        final map = jsonDecode(raw) as Map<String, dynamic>;
        if (Branding.hasFixedSchoolCode) {
          final cachedCode = map['schoolCode']?.toString().trim().toUpperCase() ?? '';
          if (cachedCode != Branding.schoolCode.trim().toUpperCase()) {
            return null;
          }
        }
        Branding.applyTenant(map);
        return map;
      }
    } catch (_) {}
    return null;
  }

  // Fetch public school branding by School Code (used by White-Label flavors & School Code login)
  static Future<Map<String, dynamic>> getTenantInfo(String schoolCode) async {
    final cleanCode = schoolCode.trim().toUpperCase();
    if (cleanCode.isEmpty) {
      return {'success': false, 'message': 'School code is required'};
    }
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/api/saas/tenant-info/$cleanCode'),
        headers: {'ngrok-skip-browser-warning': '69420'},
      );
      final Map<String, dynamic> data = jsonDecode(response.body);
      if (response.statusCode >= 200 && response.statusCode < 300) {
        final tenant = (data['tenant'] ?? data['data']?['tenant']) as Map<String, dynamic>?;
        if (tenant != null) {
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString('tenant_branding', jsonEncode(tenant));
          Branding.applyTenant(tenant);
          return {'success': true, 'tenant': tenant};
        }
      }
      return {'success': false, 'message': data['message'] ?? 'School code not found'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<void> clearTenantBranding() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('tenant_branding');
    } catch (_) {}
    Branding.resetToDefaults();
  }

  // Login method
  static Future<Map<String, dynamic>> login(String email, String password, {String? schoolCode}) async {
    try {
      final effectiveCode = (schoolCode ?? Branding.activeSchoolCode ?? '').trim().toUpperCase();
      final body = <String, dynamic>{
        'email': email,
        'password': password,
        'client': 'mobile',
      };
      if (effectiveCode.isNotEmpty) {
        body['schoolCode'] = effectiveCode;
      }

      final response = await http.post(
        Uri.parse('$baseUrl/api/auth/login'),
        headers: _getHeaders(),
        body: jsonEncode(body),
      );

      final Map<String, dynamic> data = jsonDecode(response.body);

      if (response.statusCode == 200 || response.statusCode == 201) {
        var responseData = data['data'] ?? data;
        String? accessToken = responseData['accessToken'];
        String? refreshToken = responseData['refreshToken'];
        var user = responseData['user'];

        if (accessToken != null) {
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString('accessToken', accessToken);
          if (refreshToken != null) {
            await prefs.setString('refreshToken', refreshToken);
          }
          if (user != null) {
            await prefs.setString('user', jsonEncode(user));
            final tenantRaw = user['tenant'];
            if (tenantRaw is Map<String, dynamic>) {
              final tenantCode = tenantRaw['schoolCode']?.toString().trim().toUpperCase() ?? '';
              final fixedCode = Branding.schoolCode.trim().toUpperCase();
              if (!Branding.hasFixedSchoolCode || tenantCode == fixedCode) {
                await prefs.setString('tenant_branding', jsonEncode(tenantRaw));
                Branding.applyTenant(tenantRaw);
              }
            }
          }
          return {'success': true, 'user': user};
        }
      }
      return {'success': false, 'message': data['message'] ?? 'Login failed'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getMe() async {
    return _performGet('/api/auth/me', 'Failed to get profile');
  }

  static Future<Map<String, dynamic>> getAppInstalls() async {
    return _performGet('/api/users/app-installs', 'Failed to fetch app installs');
  }

  static Future<Map<String, dynamic>?> getUserDetails() async {
    final prefs = await SharedPreferences.getInstance();
    final userStr = prefs.getString('user');
    if (userStr != null) {
      return jsonDecode(userStr) as Map<String, dynamic>;
    }
    return null;
  }

  static Future<Map<String, dynamic>> getAttendance(String studentId, {String? startDate, String? endDate}) async {
    String url = '/api/attendance/student?studentId=$studentId';
    if (startDate != null) url += '&startDate=$startDate';
    if (endDate != null) url += '&endDate=$endDate';
    return _performGet(url, 'Failed to get attendance');
  }

  static Future<Map<String, dynamic>> getFeeStatus(String studentId) async {
    return _performGet('/api/fees/student/$studentId', 'Failed to get fee status');
  }

  static Future<Map<String, dynamic>> getMarks(String studentId) async {
    return _performGet('/api/marks/student/$studentId', 'Failed to get results');
  }

  static Future<Map<String, dynamic>> getTimetable(String classId) async {
    return _performGet('/api/timetable/class?classId=$classId', 'Failed to get timetable');
  }

  static Future<Map<String, dynamic>> getTimetableStats() async {
    return _performGet('/api/timetable/stats', 'Failed to get timetable stats');
  }

  static Future<Map<String, dynamic>> getTimetableClashes() async {
    return _performGet('/api/timetable/clashes', 'Failed to get timetable clashes');
  }

  static Future<Map<String, dynamic>> getLeaveRequests() async {
    return _performGet('/api/leave', 'Failed to get leave requests');
  }

  static Future<Map<String, dynamic>> updateLeaveRequest(String id, String status) async {
    return _performPut('/api/leave/$id', {'status': status}, 'Failed to update leave request');
  }

  static Future<Map<String, dynamic>> getTeacherTimetable(String teacherId) async {
    return _performGet('/api/timetable/teacher/$teacherId', 'Failed to get teacher timetable');
  }

  static Future<Map<String, dynamic>> getMyTeacherTimetable() async {
    return _performGet('/api/timetable/teacher', 'Failed to get your timetable');
  }

  static Future<Map<String, dynamic>> getTimetableConfig({String? category}) async {
    final query = (category != null && category.isNotEmpty) ? '?category=${Uri.encodeComponent(category)}' : '';
    return _performGet('/api/timetable/config$query', 'Failed to get timetable config');
  }

  static Future<Map<String, dynamic>> getMyLeaveRequests() async {
    return _performGet('/api/leave/my-leaves', 'Failed to get your leave requests');
  }

  static Future<Map<String, dynamic>> getAnnouncements() async {
    return _performGet('/api/announcements', 'Failed to get announcements');
  }

  static Future<Map<String, dynamic>> getAnnouncementReadStats(String id) async {
    return _performGet('/api/announcements/$id/read-stats', 'Failed to get read stats');
  }

  static Future<Map<String, dynamic>> markAnnouncementRead(String id) async {
    return _performPost('/api/announcements/$id/read', {}, 'Failed to mark announcement as read');
  }

  static Future<Map<String, dynamic>> createAnnouncement(Map<String, dynamic> data) async {
    return _performPost('/api/announcements', data, 'Failed to create announcement');
  }

  static Future<Map<String, dynamic>> updateAnnouncement(String id, Map<String, dynamic> data) async {
    return _performPut('/api/announcements/$id', data, 'Failed to update announcement');
  }

  static Future<Map<String, dynamic>> togglePinAnnouncement(String id) async {
    return _performPut('/api/announcements/$id/pin', {}, 'Failed to toggle pin');
  }

  static Future<Map<String, dynamic>> deleteAnnouncement(String id) async {
    return _performDelete('/api/announcements/$id', 'Failed to delete announcement');
  }

  static Future<Map<String, dynamic>> getHomework() async {
    return _performGet('/api/homework', 'Failed to get homework');
  }

  // Mobile app home module icons (per role/scope: student | teacher | admin)
  static Future<Map<String, dynamic>> getAppModules(String scope) async {
    return _performGet('/api/settings/app-modules?scope=$scope', 'Failed to get app modules');
  }

  static Future<Map<String, dynamic>> getClasses() async {
    return _performGet('/api/classes', 'Failed to get classes');
  }

  static Future<Map<String, dynamic>> getTodayBirthdayPosters() async {
    return _performGet('/api/birthdays/today-poster', 'Failed to get today birthday posters');
  }

  static Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> payload) async {
    return _performPut('/api/auth/profile', payload, 'Failed to update profile');
  }

  static Future<Map<String, dynamic>> saveDeviceToken(String deviceToken) async {
    return _performPost('/api/users/device-token', {'deviceToken': deviceToken}, 'Failed to save device token');
  }

  static Future<Map<String, dynamic>> updateAppInfo(Map<String, dynamic> payload) async {
    return _performPost('/api/users/app-info', payload, 'Failed to update app info');
  }

  static Future<Map<String, dynamic>> getClassDetails(String classId) async {
    return _performGet('/api/classes/$classId', 'Failed to get class details');
  }

  static Future<Map<String, dynamic>> getClassSubjects(String classId) async {
    return _performGet('/api/classes/$classId/subjects', 'Failed to get class subjects');
  }

  static Future<Map<String, dynamic>> getStudents({String? classId, String? search, int limit = 50}) async {
    String url = '/api/students?limit=$limit';
    if (classId != null && classId.isNotEmpty) {
      url += '&classId=$classId';
    }
    if (search != null && search.isNotEmpty) {
      url += '&search=$search';
    }
    return _performGet(url, 'Failed to get students');
  }

  static Future<Map<String, dynamic>> getAccountantDashboard() async {
    return _performGet('/api/dashboard/accountant', 'Failed to fetch accountant dashboard');
  }

  // ==========================================
  // STAFF / TEACHER ATTENDANCE & HR ENDPOINTS
  // ==========================================

  static Future<Map<String, dynamic>> getTeacherAttendance({String? date, int? month, int? year}) async {
    String url = '/api/teacher-attendance?limit=500';
    if (date != null) url += '&date=$date';
    if (month != null) url += '&month=$month';
    if (year != null) url += '&year=$year';
    return _performGet(url, 'Failed to fetch staff attendance');
  }

  static Future<Map<String, dynamic>> bulkMarkTeacherAttendance(Map<String, dynamic> data) async {
    return _performPost('/api/teacher-attendance/bulk-mark', data, 'Failed to mark staff attendance');
  }

  // ==========================================
  // FEE ENDPOINTS
  // ==========================================

  static Future<Map<String, dynamic>> getStudentById(String id) async {
    return _performGet('/api/students/$id', 'Failed to get student profile');
  }

  static Future<Map<String, dynamic>> getMyStudentProfile() async {
    return _performGet('/api/students/my-profile', 'Failed to get my profile');
  }

  static Future<Map<String, dynamic>> updateStudent(String id, Map<String, dynamic> payload) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('cache_/api/students/$id');
      await prefs.remove('cache_time_/api/students/$id');
      final keys = prefs.getKeys().where((k) => k.startsWith('cache_/api/students')).toList();
      for (final k in keys) {
        await prefs.remove(k);
        await prefs.remove('time_$k');
      }
    } catch (_) {}
    return _performPut('/api/students/$id', payload, 'Failed to update student');
  }

  static Future<Map<String, dynamic>> markAnnouncementAsRead(String id) async {
    return _performPost('/api/announcements/$id/read', {}, 'Failed to mark as read');
  }

  static Future<Map<String, dynamic>> createStudent(Map<String, dynamic> payload) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final keys = prefs.getKeys().where((k) => k.startsWith('cache_/api/students')).toList();
      for (final k in keys) {
        await prefs.remove(k);
        await prefs.remove('time_$k');
      }
    } catch (_) {}
    return _performPost('/api/students', payload, 'Failed to create student');
  }

  static Future<Map<String, dynamic>> getSubjects() async {
    return _performGet('/api/subjects?limit=5000', 'Failed to get subjects');
  }

  static Future<Map<String, dynamic>> createSubject(String name, String? teacherId) async {
    return _performPost('/api/subjects', {
      'name': name,
      if (teacherId != null && teacherId.isNotEmpty) 'teacherId': teacherId,
    }, 'Failed to create subject');
  }

  static Future<Map<String, dynamic>> updateSubject(String id, String name) async {
    return _performPut('/api/subjects/$id', {'name': name}, 'Failed to update subject');
  }

  static Future<Map<String, dynamic>> deleteSubject(String id) async {
    return _performDelete('/api/subjects/$id', 'Failed to delete subject');
  }

  static Future<Map<String, dynamic>> assignTeacherToSubject(String classId, String subjectId, String teacherId) async {
    return _performPost('/api/subjects/assign-teacher', {
      'classId': classId,
      'subjectId': subjectId,
      'teacherId': teacherId,
    }, 'Failed to assign teacher');
  }

  static Future<Map<String, dynamic>> getExams({String classId = ''}) async {
    final url = classId.isNotEmpty ? '/api/exams?classId=$classId' : '/api/exams?limit=500';
    return _performGet(url, 'Failed to get exams');
  }

  static Future<Map<String, dynamic>> createExam(Map<String, dynamic> payload) async {
    return _performPost('/api/exams', payload, 'Failed to create exam');
  }

  static Future<Map<String, dynamic>> updateExam(String examId, Map<String, dynamic> payload) async {
    return _performPut('/api/exams/$examId', payload, 'Failed to update exam');
  }

  static Future<Map<String, dynamic>> deleteExam(String examId) async {
    return _performDelete('/api/exams/$examId', 'Failed to delete exam');
  }

  // ==========================================
  // ONLINE QUIZZES (STUDENT)
  // ==========================================
  static Future<Map<String, dynamic>> getOnlineExams() async {
    return _performGet('/api/online-exams/student', 'Failed to fetch online exams');
  }

  static Future<Map<String, dynamic>> getOnlineExamDetails(String id) async {
    return _performGet('/api/online-exams/$id/take', 'Failed to fetch exam details');
  }

  static Future<Map<String, dynamic>> submitOnlineExam(String id, Map<String, dynamic> answers) async {
    return _performPost('/api/online-exams/$id/submit', {
      'answers': answers,
    }, 'Failed to submit exam');
  }

  // ==========================================
  // COMPETITIVE EXAMS (ONLINE CBT & PROCTORING)
  // ==========================================
  static Future<Map<String, dynamic>> getStudentCompetitiveExams() async {
    return _performGet('/api/competitive-exams/student', 'Failed to fetch competitive exams');
  }

  static Future<Map<String, dynamic>> getStudentCompetitiveExamPaper(String examId) async {
    try {
      final response = await _sendWithAuthRetry((token) => http.get(
            Uri.parse('$baseUrl/api/competitive-exams/$examId/student'),
            headers: _getHeaders(token: token),
          ).timeout(const Duration(seconds: 15)));
      if (response == null) return {'success': false, 'message': 'No session token'};
      final dynamic decoded = _safeDecodeBody(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (decoded is Map) {
          return {
            'success': true,
            'data': decoded.containsKey('data') ? decoded['data'] : decoded,
            'alreadySubmitted': decoded['alreadySubmitted'] == true,
            'submissionId': decoded['submissionId']?.toString(),
          };
        }
        return {'success': true, 'data': decoded};
      }
      return {
        'success': false,
        'message': decoded is Map ? (decoded['message'] ?? 'Failed to load exam paper') : 'Failed to load exam paper',
      };
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> sendCompetitiveExamHeartbeat(
      String examId, Map<String, dynamic> payload) async {
    try {
      final response = await _sendWithAuthRetry((token) => http.post(
            Uri.parse('$baseUrl/api/competitive-exams/$examId/heartbeat'),
            headers: _getHeaders(token: token),
            body: jsonEncode(payload),
          ).timeout(const Duration(seconds: 10)));
      if (response == null) return {'success': false};
      final dynamic decoded = _safeDecodeBody(response.body);
      if (response.statusCode >= 200 && response.statusCode < 300) {
        return {
          'success': true,
          'data': decoded is Map ? decoded : {},
        };
      }
      return {'success': false};
    } catch (_) {
      return {'success': false};
    }
  }

  static Future<Map<String, dynamic>> submitCompetitiveExam(
      String examId, Map<String, dynamic> payload) async {
    return _performPost('/api/competitive-exams/$examId/submit', payload, 'Failed to submit CBT exam');
  }

  static Future<Map<String, dynamic>> getCompetitiveExamResult(
      String examId, {String? submissionId}) async {
    final query = (submissionId != null && submissionId.isNotEmpty)
        ? '?submissionId=${Uri.encodeComponent(submissionId)}'
        : '';
    return _performGet('/api/competitive-exams/$examId/result$query', 'Failed to load exam result');
  }

  static Future<Map<String, dynamic>> getCompetitiveExamLeaderboard(String examId) async {
    try {
      final response = await _sendWithAuthRetry((token) => http.get(
            Uri.parse('$baseUrl/api/competitive-exams/$examId/leaderboard'),
            headers: _getHeaders(token: token),
          ).timeout(const Duration(seconds: 15)));
      if (response == null) return {'success': false, 'message': 'No session token'};
      final dynamic decoded = _safeDecodeBody(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (decoded is Map) {
          return {
            'success': true,
            'data': decoded.containsKey('data') ? decoded['data'] : decoded,
            if (decoded['exam'] is Map) 'exam': decoded['exam'],
          };
        }
        return {'success': true, 'data': decoded};
      }
      return {
        'success': false,
        'message': decoded is Map ? (decoded['message'] ?? 'Failed to load leaderboard') : 'Failed to load leaderboard',
      };
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getAdminCompetitiveExams() async {
    return _performGet('/api/competitive-exams/admin', 'Failed to fetch competitive exams');
  }

  static Future<Map<String, dynamic>> getCompetitiveExamLiveMonitor(String examId) async {
    return _performGet('/api/competitive-exams/$examId/live-monitor', 'Failed to load live monitor');
  }

  static Future<Map<String, dynamic>> forceSubmitCompetitiveExamSession(
      String examId, String studentId) async {
    return _performPost(
        '/api/competitive-exams/$examId/force-submit/$studentId', {}, 'Failed to force submit student session');
  }

  static Future<Map<String, dynamic>> getCompetitiveExamItemAnalysis(String examId) async {
    return _performGet('/api/competitive-exams/$examId/item-analysis', 'Failed to load item analysis');
  }

  static Future<Map<String, dynamic>> getExamById(String examId) async {
    return _performGet('/api/exams/$examId', 'Failed to get exam details');
  }

  static Future<Map<String, dynamic>> getMarksForExam(String examId) async {
    return _performGet('/api/marks/exam/$examId', 'Failed to get marks');
  }

  static Future<Map<String, dynamic>> bulkUploadMarks(Map<String, dynamic> payload) async {
    return _performPost('/api/marks/bulk', payload, 'Failed to save marks');
  }

  static Future<Map<String, dynamic>> uploadMarks(Map<String, dynamic> payload) async {
    return _performPost('/api/marks/bulk', payload, 'Failed to upload marks');
  }

  static Future<Map<String, dynamic>> freezeExamClass(String examId, String classId, bool isFrozen) async {
    return _performPost('/api/exams/$examId/freeze', {'classId': classId, 'isFrozen': isFrozen}, 'Failed to freeze exam');
  }

  static Future<Map<String, dynamic>> clearMarks(String examId, String classId, String subject) async {
    return _performDelete('/api/marks/exam/$examId?classId=$classId&subject=$subject', 'Failed to clear marks');
  }

  static Future<Map<String, dynamic>> sendMarksSMS(String examId, String classId, Map<String, dynamic> payload) async {
    return _performPost('/api/exams/$examId/classes/$classId/send-sms', payload, 'Failed to send SMS');
  }

  static Future<Map<String, dynamic>> getPendingBalances({String? classId, String? search}) async {
    String url = '/api/fees/pending-balances?limit=1000';
    if (classId != null && classId != 'ALL') url += '&classId=$classId';
    if (search != null && search.isNotEmpty) url += '&search=$search';
    return _performGet(url, 'Failed to fetch pending balances');
  }

  static Future<Map<String, dynamic>> applyFeeDiscount({
    required String studentId,
    required String feeStructureId,
    required double discountAmount,
    required String remarks,
  }) async {
    return _performPost('/api/fees/discount', {
      'studentId': studentId,
      'feeStructureId': feeStructureId,
      'discountAmount': discountAmount,
      'remarks': remarks,
    }, 'Failed to apply discount');
  }

  static Future<Map<String, dynamic>> updateFeePayment(String paymentId, Map<String, dynamic> payload) async {
    return _performPut('/api/fees/payments/$paymentId', payload, 'Failed to update payment');
  }

  static Future<Map<String, dynamic>> deleteFeePayment(String paymentId) async {
    return _performDelete('/api/fees/payments/$paymentId', 'Failed to delete payment');
  }

  static Future<Map<String, dynamic>> recordPayments(Map<String, dynamic> payload) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.post(
        Uri.parse('$baseUrl/api/fees/payments'),
        headers: _getHeaders(token: token),
        body: jsonEncode(payload),
      );

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'data': decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded};
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Failed request') : 'Failed request'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getExamResults(String examId, {String classId = '', bool includePhoto = false}) async {
    String url = '/api/exams/$examId/results';
    List<String> params = [];
    if (classId.isNotEmpty) {
      params.add('classId=$classId');
    }
    if (includePhoto) {
      params.add('includePhoto=true');
    }
    if (params.isNotEmpty) {
      url += '?${params.join('&')}';
    }
    return _performGet(url, 'Failed to get exam results');
  }

  static Future<Map<String, dynamic>> getExamStatus() async {
    return _performGet('/api/exams/status/all', 'Failed to get exam status');
  }

  static Future<Map<String, dynamic>> getTeachers({int limit = 500}) async {
    return _performGet('/api/teachers?limit=$limit', 'Failed to get teachers');
  }

  static Future<Map<String, dynamic>> getTeacherById(String id) async {
    return _performGet('/api/teachers/$id', 'Failed to get teacher profile');
  }

  static Future<Map<String, dynamic>> getTeacherClasses(String id) async {
    return _performGet('/api/teachers/$id/assigned-classes', 'Failed to get assigned classes');
  }

  static Future<Map<String, dynamic>> createTeacher(Map<String, dynamic> data) async {
    return _performPost('/api/teachers', data, 'Failed to create teacher');
  }

  static Future<Map<String, dynamic>> updateTeacher(String id, Map<String, dynamic> data) async {
    return _performPut('/api/teachers/$id', data, 'Failed to update teacher');
  }

  static Future<Map<String, dynamic>> getAttendanceByClass(String classId, String date) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.get(
        Uri.parse('$baseUrl/api/attendance/class?classId=$classId&date=$date'),
        headers: _getHeaders(token: token),
      );

      final Map<String, dynamic> data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {'success': true, 'data': data['data'] ?? data};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to get student list'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> submitBulkAttendance(
      String classId, String date, List<Map<String, dynamic>> records) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.post(
        Uri.parse('$baseUrl/api/attendance/bulk'),
        headers: _getHeaders(token: token),
        body: jsonEncode({
          'classId': classId,
          'date': date,
          'records': records,
        }),
      );

      final Map<String, dynamic> data = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'message': data['message'] ?? 'Attendance marked successfully'};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to mark attendance'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> markBulkAttendance(Map<String, dynamic> payload) async {
    return _performPost('/api/attendance/bulk', payload, 'Failed to mark attendance');
  }

  static Future<Map<String, dynamic>> submitHomework(
      String classId, String subjectId, String title, String description, String dueDate) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.post(
        Uri.parse('$baseUrl/api/homework'),
        headers: _getHeaders(token: token),
        body: jsonEncode({
          'classId': classId,
          'subjectId': subjectId,
          'title': title,
          'description': description,
          'dueDate': dueDate,
        }),
      );

      final Map<String, dynamic> data = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'message': data['message'] ?? 'Homework posted successfully'};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to post homework'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> updateHomework(String id, Map<String, dynamic> payload) async {
    return _performPut('/api/homework/$id', payload, 'Failed to update homework');
  }

  static Future<Map<String, dynamic>> deleteHomework(String id) async {
    return _performDelete('/api/homework/$id', 'Failed to delete homework');
  }

  static Future<Map<String, dynamic>> submitBulkMarks(List<Map<String, dynamic>> marks) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.post(
        Uri.parse('$baseUrl/api/marks/bulk'),
        headers: _getHeaders(token: token),
        body: jsonEncode({
          'marks': marks,
        }),
      );

      final Map<String, dynamic> data = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'message': data['message'] ?? 'Marks saved successfully'};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to save marks'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getClassStudents(String classId) async {
    return _performGet('/api/classes/$classId/students', 'Failed request');
  }

  static Future<Map<String, dynamic>> getEvents() async {
    return _performGet('/api/events', 'Failed request');
  }



  static Future<Map<String, dynamic>> getMyLeaves() async {
    return _performGet('/api/leave/my', 'Failed request');
  }

  static Future<Map<String, dynamic>> applyLeave({
    String? userId,
    required String type,
    required String startDate,
    required String endDate,
    required String reason,
  }) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.post(
        Uri.parse('$baseUrl/api/leave'),
        headers: _getHeaders(token: token),
        body: jsonEncode({
          if (userId != null) 'userId': userId,
          'type': type,
          'startDate': startDate,
          'endDate': endDate,
          'reason': reason,
        }),
      );

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'message': decoded is Map ? (decoded['message'] ?? 'Success') : 'Success'};
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Failed request') : 'Failed request'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getAllLeaves({String? status}) async {
    final qs = status != null && status != 'ALL' ? '?status=$status' : '';
    return _performGet('/api/leave$qs', 'Failed request');
  }

  static Future<Map<String, dynamic>> updateLeaveStatus(String id, String status, {String? rejectionReason}) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.put(
        Uri.parse('$baseUrl/api/leave/$id/status'),
        headers: _getHeaders(token: token),
        body: jsonEncode({
          'status': status,
          if (rejectionReason != null) 'rejectionReason': rejectionReason,
        }),
      );

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'message': decoded is Map ? (decoded['message'] ?? 'Success') : 'Success'};
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Failed request') : 'Failed request'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getGatePasses({String? status, int limit = 250}) async {
    final params = <String>['limit=$limit'];
    if (status != null && status.isNotEmpty) {
      params.add('status=${Uri.encodeQueryComponent(status)}');
    }
    return _performGet('/api/gate-pass?${params.join('&')}', 'Failed to get gate passes');
  }

  static Future<Map<String, dynamic>> lookupGatePassByCode(String rawCode) async {
    final cleanCode = rawCode.trim();
    if (cleanCode.isEmpty) {
      return {'success': false, 'message': 'Please enter a Gate Pass Number or scan QR code'};
    }
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.get(
        Uri.parse('$baseUrl/api/gate-pass/lookup?code=${Uri.encodeQueryComponent(cleanCode)}'),
        headers: _getHeaders(token: token),
      ).timeout(const Duration(seconds: 12));

      if (response.statusCode == 200) {
        final decoded = _safeDecodeBody(response.body);
        return {
          'success': true,
          'data': decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded,
        };
      }
      if (response.statusCode == 404 && !response.body.contains('Cannot GET')) {
        final decoded = _safeDecodeBody(response.body);
        return {
          'success': false,
          'message': decoded is Map ? (decoded['message'] ?? 'Gate Pass not found') : 'Gate Pass not found',
        };
      }
    } catch (_) {
      // Fallback to list lookup below
    }

    // Fallback: query latest passes list if dedicated lookup route is not deployed yet
    final listRes = await getGatePasses(limit: 250);
    if (listRes['success'] == true) {
      final passes = (listRes['data'] as List<dynamic>? ?? []);
      String searchCode = cleanCode;
      if (searchCode.startsWith('{')) {
        try {
          final parsed = jsonDecode(searchCode);
          if (parsed is Map) {
            searchCode = (parsed['slipNumber'] ?? parsed['passNo'] ?? parsed['id'] ?? searchCode).toString().trim();
          }
        } catch (_) {}
      }
      final upper = searchCode.toUpperCase();
      final gpUpper = RegExp(r'^\d{5,8}$').hasMatch(upper) ? 'GP-$upper' : upper;

      for (final p in passes) {
        if (p is Map) {
          final idStr = (p['id'] ?? '').toString().trim();
          final slipStr = (p['slipNumber'] ?? '').toString().trim().toUpperCase();
          if (idStr == searchCode || slipStr == upper || slipStr == gpUpper) {
            return {'success': true, 'data': p};
          }
        }
      }
    }
    return {'success': false, 'message': 'No Gate Pass found for "$cleanCode"'};
  }

  static Future<Map<String, dynamic>> scanGatePass(String code, {String? action}) async {
    return _performPost(
      '/api/gate-pass/scan',
      {
        'code': code.trim(),
        'qrData': code.trim(),
        if (action != null && action.isNotEmpty) 'action': action,
      },
      'Failed to process gate pass scan',
    );
  }

  static Future<Map<String, dynamic>> updateGatePass(String id, Map<String, dynamic> data) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.patch(
        Uri.parse('$baseUrl/api/gate-pass/$id'),
        headers: _getHeaders(token: token),
        body: jsonEncode(data),
      );

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {
          'success': true,
          'data': decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded,
          'message': decoded is Map ? (decoded['message'] ?? 'Success') : 'Success',
        };
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Failed request') : 'Failed request'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> deleteGatePass(String id) async {
    return _performDelete('/api/gate-pass/$id', 'Failed to delete gate pass');
  }

  static Future<Map<String, dynamic>> applyGatePass({
    String? studentId,
    String? staffId,
    required String reason,
    required String destination,
    required String outTime,
    String? expectedReturnTime,
    bool? isReturnable,
    String? requestType,
  }) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.post(
        Uri.parse('$baseUrl/api/gate-pass'),
        headers: _getHeaders(token: token),
        body: jsonEncode({
          if (studentId != null) 'studentId': studentId,
          if (staffId != null) 'staffId': staffId,
          'reason': reason,
          'destination': destination,
          'exitTime': outTime,
          if (expectedReturnTime != null) 'returnTime': expectedReturnTime,
          if (isReturnable != null) 'isReturnable': isReturnable,
          if (requestType != null) 'requestType': requestType,
        }),
      );

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {
          'success': true,
          'data': decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded,
          'message': decoded is Map ? (decoded['message'] ?? 'Success') : 'Success',
        };
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Failed request') : 'Failed request'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getSalary() async {
    return _performGet('/api/salary', 'Failed to get salary details');
  }

  static Future<Map<String, dynamic>> getSlipTests() async {
    return _performGet('/api/slipTests', 'Failed to get slip tests');
  }

  static Future<Map<String, dynamic>> sendCustomNotification(Map<String, dynamic> payload) async {
    return _performPost('/api/notifications/send-custom', payload, 'Failed to send notification');
  }

  static Future<Map<String, dynamic>> getNotifications() async {
    return _performGet('/api/notifications', 'Failed to get notifications');
  }

  static Future<Map<String, dynamic>> markNotificationsRead() async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.put(
        Uri.parse('$baseUrl/api/notifications/read-all'),
        headers: _getHeaders(token: token),
      );

      return {'success': response.statusCode == 200 || response.statusCode == 201};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getChatConversations() async {
    return _performGet('/api/messages/conversations', 'Failed to get conversations');
  }

  static Future<Map<String, dynamic>> getConversation(String userId) async {
    return _performGet('/api/messages/$userId', 'Failed to get messages');
  }

  static Future<Map<String, dynamic>> sendMessage(String receiverId, String content) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.post(
        Uri.parse('$baseUrl/api/messages'),
        headers: _getHeaders(token: token),
        body: jsonEncode({
          'receiverId': receiverId,
          'content': content,
        }),
      );

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'data': decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded};
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Failed request') : 'Failed request'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> uploadImage(String filePath) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      var request = http.MultipartRequest('POST', Uri.parse('$baseUrl/api/uploads/image'));
      request.headers.addAll(_getHeaders(token: token));
      request.files.add(await http.MultipartFile.fromPath('file', filePath));

      var streamedResponse = await request.send();
      var response = await http.Response.fromStream(streamedResponse);

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'url': decoded['url']};
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Upload failed') : 'Upload failed'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>?> getCachedResponse(String endpoint) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final cachedStr = prefs.getString('cache_$endpoint');
      if (cachedStr == null || cachedStr.isEmpty) return null;
      final dynamic decoded = jsonDecode(cachedStr);
      if (decoded is Map || decoded is List) {
        final data = decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded;
        return {'success': true, 'data': data, 'isCached': true};
      }
    } catch (_) {}
    return null;
  }

  /// Refresh expired access token once across concurrent requests.
  static Future<bool> _refreshAccessToken() {
    if (_refreshInFlight != null) return _refreshInFlight!;
    _refreshInFlight = () async {
      try {
        final prefs = await SharedPreferences.getInstance();
        final refreshToken = prefs.getString('refreshToken');
        if (refreshToken == null || refreshToken.isEmpty) return false;

        final res = await http.post(
          Uri.parse('$baseUrl/api/auth/refresh'),
          headers: _getHeaders(),
          body: jsonEncode({'refreshToken': refreshToken}),
        ).timeout(const Duration(seconds: 10));

        if (res.statusCode >= 200 && res.statusCode < 300) {
          final decoded = jsonDecode(res.body);
          final data = decoded is Map ? (decoded['data'] ?? decoded) : null;
          final newToken = data is Map ? data['accessToken']?.toString() : null;
          if (newToken != null && newToken.isNotEmpty) {
            await prefs.setString('accessToken', newToken);
            return true;
          }
        }
        return false;
      } catch (_) {
        return false;
      } finally {
        _refreshInFlight = null;
      }
    }();
    return _refreshInFlight!;
  }

  /// Sends an authenticated request, refreshing once on 401; never logs out on 403.
  static Future<http.Response?> _sendWithAuthRetry(
    Future<http.Response> Function(String token) requestFn,
  ) async {
    final token = await getToken();
    if (token == null || token.isEmpty) return null;

    var response = await requestFn(token);
    if (response.statusCode == 401) {
      final refreshed = await _refreshAccessToken();
      if (refreshed) {
        final newToken = await getToken();
        if (newToken != null && newToken.isNotEmpty) {
          response = await requestFn(newToken);
        }
      }
      if (response.statusCode == 401) {
        await logout();
      }
    }
    return response;
  }

  static dynamic _safeDecodeBody(String body) {
    if (body.isEmpty) return {};
    try {
      return jsonDecode(body);
    } catch (_) {
      return {};
    }
  }

  static Future<Map<String, dynamic>> _performGet(String endpoint, String errorMsg) async {
    try {
      try {
        final response = await _sendWithAuthRetry((token) => http.get(
              Uri.parse('$baseUrl$endpoint'),
              headers: _getHeaders(token: token),
            ).timeout(const Duration(seconds: 15)));

        if (response == null) {
          return {'success': false, 'message': 'No session token'};
        }

        final dynamic decoded = _safeDecodeBody(response.body);
        if (response.statusCode == 200 || response.statusCode == 201) {
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString('cache_$endpoint', response.body);
          await prefs.setInt('cache_time_$endpoint', DateTime.now().millisecondsSinceEpoch);

          return {'success': true, 'data': decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded};
        }
        if (response.statusCode == 401) {
          return {'success': false, 'message': 'Session expired. Please login again.'};
        }
        if (response.statusCode == 403) {
          return {
            'success': false,
            'statusCode': 403,
            'message': decoded is Map ? (decoded['message'] ?? 'Access denied for this module') : 'Access denied for this module',
          };
        }
        return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? errorMsg) : errorMsg};
      } catch (e) {
        final prefs = await SharedPreferences.getInstance();
        final cachedStr = prefs.getString('cache_$endpoint');

        if (cachedStr != null) {
          final dynamic decoded = jsonDecode(cachedStr);
          if (decoded is Map || decoded is List) {
            final data = decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded;
            return {'success': true, 'data': data, 'isCached': true};
          }
        }
        return {'success': false, 'message': 'Network error and no offline data. Please check your connection.'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Unexpected error: $e'};
    }
  }

  /// Shared helper for POST, PUT, PATCH, and DELETE mutations with auth retry & offline queueing.
  static Future<Map<String, dynamic>> _performMutation(
    String method,
    String endpoint,
    Map<String, dynamic>? payload,
    String errorMsg,
  ) async {
    try {
      final response = await _sendWithAuthRetry((token) {
        final uri = Uri.parse('$baseUrl$endpoint');
        final headers = _getHeaders(token: token);
        if (method == 'POST') {
          return http.post(uri, headers: headers, body: jsonEncode(payload ?? {})).timeout(const Duration(seconds: 15));
        }
        if (method == 'PUT') {
          return http.put(uri, headers: headers, body: jsonEncode(payload ?? {})).timeout(const Duration(seconds: 15));
        }
        if (method == 'PATCH') {
          return http.patch(uri, headers: headers, body: jsonEncode(payload ?? {})).timeout(const Duration(seconds: 15));
        }
        return http.delete(uri, headers: headers).timeout(const Duration(seconds: 15));
      });

      if (response == null) return {'success': false, 'message': 'No session token'};

      final dynamic decoded = _safeDecodeBody(response.body);
      if (response.statusCode == 200 || response.statusCode == 201 || response.statusCode == 204) {
        return {'success': true, 'data': decoded is Map && decoded.containsKey('data') ? decoded['data'] : decoded};
      }
      if (response.statusCode == 401) {
        return {'success': false, 'message': 'Session expired. Please login again.'};
      }
      if (response.statusCode == 403) {
        return {
          'success': false,
          'statusCode': 403,
          'message': decoded is Map ? (decoded['message'] ?? 'Access denied for this module') : 'Access denied for this module',
        };
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? errorMsg) : errorMsg};
    } catch (e) {
      await OfflineSyncService.enqueueRequest(method: method, endpoint: endpoint, body: payload);
      return {'success': true, 'isOfflineQueued': true, 'message': 'Network error. Request saved offline and will sync later.', 'data': {}};
    }
  }

  static Future<Map<String, dynamic>> _performPost(String endpoint, Map<String, dynamic> payload, String errorMsg) =>
      _performMutation('POST', endpoint, payload, errorMsg);

  static Future<Map<String, dynamic>> _performPut(String endpoint, Map<String, dynamic> payload, String errorMsg) =>
      _performMutation('PUT', endpoint, payload, errorMsg);

  static Future<Map<String, dynamic>> _performPatch(String endpoint, Map<String, dynamic> payload, String errorMsg) =>
      _performMutation('PATCH', endpoint, payload, errorMsg);

  static Future<Map<String, dynamic>> _performDelete(String endpoint, String errorMsg) =>
      _performMutation('DELETE', endpoint, null, errorMsg);

  static Future<Map<String, dynamic>> getAdminDashboardStats() async {
    return _performGet('/api/dashboard/admin', 'Failed to get admin statistics');
  }

  static Future<Map<String, dynamic>> getAccountantDashboardStats() async {
    return _performGet('/api/dashboard/accountant', 'Failed to get accountant statistics');
  }

  static Future<Map<String, dynamic>> getQuestionPapers() async {
    return _performGet('/api/question-papers', 'Failed to get question papers');
  }

  static Future<Map<String, dynamic>> createQuestionPaper(Map<String, dynamic> data) async {
    return _performPost('/api/question-papers', data, 'Failed to create question paper');
  }

  static Future<Map<String, dynamic>> getQuestionPaperDashboardStats() async {
    return _performGet('/api/question-papers/dashboard-stats', 'Failed to get question paper statistics');
  }

  static Future<Map<String, dynamic>> approveQuestionPaper(String id) async {
    return _performPut('/api/question-papers/$id/approve', {}, 'Failed to approve question paper');
  }

  static Future<Map<String, dynamic>> rejectQuestionPaper(String id) async {
    return _performPut('/api/question-papers/$id/reject', {}, 'Failed to reject question paper');
  }

  static Future<Map<String, dynamic>> publishQuestionPaper(String id) async {
    return _performPut('/api/question-papers/$id/publish', {}, 'Failed to publish question paper');
  }

  static Future<Map<String, dynamic>> deleteQuestionPaper(String id) async {
    return _performDelete('/api/question-papers/$id', 'Failed to delete question paper');
  }

  static Future<Map<String, dynamic>> updateAnswerKey(String id, String answerKey, String answerKeyUrl) async {
    return _performPut('/api/question-papers/$id/answer-key', {
      'answerKey': answerKey,
      'answerKeyUrl': answerKeyUrl,
    }, 'Failed to update answer key');
  }

  static Future<Map<String, dynamic>> getGeneratedPapers() async {
    return _performGet('/api/generatedPapers', 'Failed to get generated papers');
  }

  static Future<Map<String, dynamic>> getAnswerKeys() async {
    return _performGet('/api/answerKeys', 'Failed to get answer keys');
  }

  static Future<Map<String, dynamic>> getOfficeTools() async {
    return {'success': true, 'data': []};
  }

  static Future<Map<String, dynamic>> getReports() async {
    return {'success': true, 'data': []};
  }

  static Future<Map<String, dynamic>> changePassword(String currentPassword, String newPassword) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.put(
        Uri.parse('$baseUrl/api/auth/change-password'),
        headers: _getHeaders(token: token),
        body: jsonEncode({
          'currentPassword': currentPassword,
          'newPassword': newPassword,
        }),
      );

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'message': decoded is Map ? (decoded['message'] ?? 'Password changed successfully') : 'Success'};
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Failed to change password') : 'Failed request'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getAttendanceStats() async {
    return _performGet('/api/dashboard/teacher', 'Failed to get teacher dashboard stats');
  }

  static Future<Map<String, dynamic>> getFeeStructures() async {
    return _performGet('/api/fees/structures', 'Failed to get fee structures');
  }

  static Future<Map<String, dynamic>> getFeePayments() async {
    return _performGet('/api/fees/payments?limit=10000', 'Failed to get fee payments');
  }

  static Future<Map<String, dynamic>> getFeeGroups() async {
    return _performGet('/api/fees/groups', 'Failed to get fee groups');
  }

  static Future<Map<String, dynamic>> getFeeHeads() async {
    return _performGet('/api/fees/heads', 'Failed to get fee heads');
  }

  static Future<Map<String, dynamic>> approvePayment(String paymentId) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.put(
        Uri.parse('$baseUrl/api/fees/payments/$paymentId'),
        headers: _getHeaders(token: token),
        body: jsonEncode({'status': 'PAID'}),
      );

      final dynamic decoded = jsonDecode(response.body);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'message': decoded is Map ? (decoded['message'] ?? 'Success') : 'Success'};
      }
      return {'success': false, 'message': decoded is Map ? (decoded['message'] ?? 'Failed request') : 'Failed request'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }


  static Future<Map<String, dynamic>> getDailyAttendanceSummary(String date) async {
    return _performGet('/api/attendance/daily-summary?date=$date', 'Failed to load daily report');
  }

  static Future<Map<String, dynamic>> getAttendanceDashboardStats() async {
    return _performGet('/api/attendance/dashboard-stats', 'Failed to load dashboard stats');
  }

  static Future<Map<String, dynamic>> getStudentDashboardStats() async {
    return _performGet('/api/dashboard/student', 'Failed to get student stats');
  }

  // ── Fee Settings (Groups / Heads / Concessions) ──────────────────────────

  static Future<Map<String, dynamic>> getFeeConcessions() async =>
      _performGet('/api/fees/concessions', 'Failed to load fee concessions');

  static Future<Map<String, dynamic>> createFeeGroup(Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.post(Uri.parse('$baseUrl/api/fees/groups'), headers: _getHeaders(token: token), body: jsonEncode(body));
      final data = jsonDecode(res.body);
      return res.statusCode == 200 || res.statusCode == 201
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> createFeeHead(Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.post(Uri.parse('$baseUrl/api/fees/heads'), headers: _getHeaders(token: token), body: jsonEncode(body));
      final data = jsonDecode(res.body);
      return res.statusCode == 200 || res.statusCode == 201
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> createFeeConcession(Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.post(Uri.parse('$baseUrl/api/fees/concessions'), headers: _getHeaders(token: token), body: jsonEncode(body));
      final data = jsonDecode(res.body);
      return res.statusCode == 200 || res.statusCode == 201
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> deleteItem(String path) async {
    try {
      final token = await getToken();
      final res = await http.delete(Uri.parse('$baseUrl$path'), headers: _getHeaders(token: token));
      return res.statusCode == 200 || res.statusCode == 204
          ? {'success': true}
          : {'success': false, 'message': 'Failed to delete'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> getAllStudents() async =>
      _performGet('/api/students?limit=5000', 'Failed to load students');

  // ── Salary / HR ────────────────────────────────────────────────────────────



  static Future<Map<String, dynamic>?> getUserInfo() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final userJson = prefs.getString('user');
      if (userJson == null) return null;
      return jsonDecode(userJson) as Map<String, dynamic>;
    } catch (_) { return null; }
  }

  static Future<Map<String, dynamic>> getSalaries({required int year, int? month}) async {
    final q = month != null ? 'year=$year&month=$month' : 'year=$year';
    return _performGet('/api/salary?$q', 'Failed to load salaries');
  }

  static Future<Map<String, dynamic>> createSalary(Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.post(
        Uri.parse('$baseUrl/api/salary'),
        headers: _getHeaders(token: token),
        body: jsonEncode(body),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200 || res.statusCode == 201
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> updateSalary(String id, Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.put(
        Uri.parse('$baseUrl/api/salary/$id'),
        headers: _getHeaders(token: token),
        body: jsonEncode(body),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> markSalaryPaid(String id) async {
    try {
      final token = await getToken();
      final res = await http.patch(
        Uri.parse('$baseUrl/api/salary/$id/mark-paid'),
        headers: _getHeaders(token: token),
      );
      return res.statusCode == 200
          ? {'success': true}
          : {'success': false, 'message': 'Failed to mark paid'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> deleteSalary(String id) async {
    try {
      final token = await getToken();
      final res = await http.delete(
        Uri.parse('$baseUrl/api/salary/$id'),
        headers: _getHeaders(token: token),
      );
      return res.statusCode == 200
          ? {'success': true}
          : {'success': false, 'message': 'Failed to delete'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  // ── Settings & Admin ────────────────────────────────────────────────────────
  
  static Future<Map<String, dynamic>> getSettings() async {
    return _performGet('/api/settings', 'Failed to load system settings');
  }

  static Future<Map<String, dynamic>> updateSettings(Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.put(
        Uri.parse('$baseUrl/api/settings'),
        headers: _getHeaders(token: token),
        body: jsonEncode(body),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> getUsers({int page = 1, int limit = 10, String? search, String? role}) async {
    String q = 'page=$page&limit=$limit';
    if (search != null && search.isNotEmpty) q += '&search=$search';
    if (role != null && role.isNotEmpty) q += '&role=$role';
    return _performGet('/api/users?$q', 'Failed to load users');
  }

  static Future<Map<String, dynamic>> createUser(Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.post(
        Uri.parse('$baseUrl/api/users'),
        headers: _getHeaders(token: token),
        body: jsonEncode(body),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200 || res.statusCode == 201
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> updateUser(String id, Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.put(
        Uri.parse('$baseUrl/api/users/$id'),
        headers: _getHeaders(token: token),
        body: jsonEncode(body),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  // ── Question Bank / Generated Papers ────────────────────────────────────────


  static Future<Map<String, dynamic>> getGeneratedPaperById(String id) async {
    return _performGet('/api/generated-papers/$id', 'Failed to load paper details');
  }

  static Future<Map<String, dynamic>> saveGeneratedPaper(Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.post(
        Uri.parse('$baseUrl/api/generated-papers'),
        headers: _getHeaders(token: token),
        body: jsonEncode(body),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200 || res.statusCode == 201
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> updateGeneratedPaper(String id, Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.put(
        Uri.parse('$baseUrl/api/generated-papers/$id'),
        headers: _getHeaders(token: token),
        body: jsonEncode(body),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  static Future<Map<String, dynamic>> deleteGeneratedPaper(String id) async {
    return deleteItem('/api/generated-papers/$id');
  }

  static Future<Map<String, dynamic>> generateQuestionsFromAI(Map<String, dynamic> body) async {
    try {
      final token = await getToken();
      final res = await http.post(
        Uri.parse('$baseUrl/api/questions/import-ai'),
        headers: _getHeaders(token: token),
        body: jsonEncode(body),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200 || res.statusCode == 201
          ? {'success': true, 'data': data}
          : {'success': false, 'message': data['message'] ?? 'Failed'};
    } catch (e) { return {'success': false, 'message': e.toString()}; }
  }

  // ==========================================
  // MESSAGING ENDPOINTS
  // ==========================================
  static Future<Map<String, dynamic>> getConversations() async {
    return _performGet('/api/messages/conversations', 'Failed to fetch conversations');
  }



  /// Clear saved auth session without navigating away from current screen.
  static Future<void> clearSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('accessToken');
    await prefs.remove('refreshToken');
    await prefs.remove('user');
  }

  static Future<void> logout() async {
    if (_isLoggingOut) return;
    _isLoggingOut = true;
    try {
      await clearSession();
      navigatorKey.currentState?.pushNamedAndRemoveUntil('/', (route) => false);
    } finally {
      Future.delayed(const Duration(milliseconds: 500), () {
        _isLoggingOut = false;
      });
    }
  }

  // ==========================================
  // GATE PASS STATS ENDPOINT
  // ==========================================
  static Future<Map<String, dynamic>> getGatePassStats() async {
    return _performGet('/api/gate-pass/stats', 'Failed to fetch gate pass stats');
  }

  // ==========================================
  // TRANSPORT ENDPOINTS
  // ==========================================
  static Future<Map<String, dynamic>> getTransportDashboard() async {
    return _performGet('/api/transport/dashboard', 'Failed to fetch transport stats');
  }
  
  static Future<Map<String, dynamic>> getTransportRoutes() async {
    return _performGet('/api/transport/routes', 'Failed to fetch transport routes');
  }
  
  static Future<Map<String, dynamic>> getTransportVehicles() async {
    return _performGet('/api/transport/vehicles', 'Failed to fetch transport vehicles');
  }
  
  static Future<Map<String, dynamic>> getTransportStudents() async {
    return _performGet('/api/transport/students', 'Failed to fetch transport students');
  }
  
  static Future<Map<String, dynamic>> getFuelLogs() async {
    return _performGet('/api/transport/fuel-logs', 'Failed to fetch fuel logs');
  }
  
  static Future<Map<String, dynamic>> getMaintenanceLogs() async {
    return _performGet('/api/transport/maintenance-logs', 'Failed to fetch maintenance logs');
  }

  // ==========================================
  // PUBLIC GENERIC METHODS (For newer screens)
  // ==========================================
  static Future<Map<String, dynamic>> performGet(String url, String errorMessage) async {
    return _performGet(url, errorMessage);
  }

  static Future<Map<String, dynamic>> performPost(String url, Map<String, dynamic> body, String errorMessage) async {
    return _performPost(url, body, errorMessage);
  }

  static Future<Map<String, dynamic>> performPut(String url, Map<String, dynamic> body, String errorMessage) async {
    return _performPut(url, body, errorMessage);
  }

  static Future<Map<String, dynamic>> deleteLeave(String id) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No session token'};

      final response = await http.delete(
        Uri.parse('$baseUrl/api/leave/$id'),
        headers: _getHeaders(token: token),
      );

      if (response.statusCode == 200 || response.statusCode == 204) {
        return {'success': true};
      } else {
        final data = jsonDecode(response.body);
        return {'success': false, 'message': data['message'] ?? 'Failed to delete'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Network error: ${e.toString()}'};
    }
  }

  static Future<Map<String, dynamic>> uploadDocument(List<int> bytes, String filename) async {
    try {
      final token = await getToken();
      final request = http.MultipartRequest('POST', Uri.parse('$baseUrl/api/uploads/document'));
      if (token != null) {
        request.headers['Authorization'] = 'Bearer $token';
      }
      request.headers['ngrok-skip-browser-warning'] = '69420';
      
      final multipartFile = http.MultipartFile.fromBytes(
        'file',
        bytes,
        filename: filename,
      );
      request.files.add(multipartFile);
      
      final streamedResponse = await request.send();
      final response = await http.Response.fromStream(streamedResponse);
      final data = jsonDecode(response.body);
      
      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'url': data['url'] ?? data['data']?['url']};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to upload document'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  // ── Phase 3 Fee Payment Methods ──────────────────────────────────────────

  static Future<Map<String, dynamic>> getStudentPayments() async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No token'};

      final res = await http.get(
        Uri.parse('$baseUrl/api/fees/payments?limit=50'),
        headers: _getHeaders(token: token),
      );
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        return {'success': true, 'data': data['data'] ?? []};
      }
      return {'success': false, 'message': 'Failed to load payments'};
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> studentPayFeeWithScreenshot({
    required double amount,
    required String paymentMethod,
    required String referenceNumber,
    String? notes,
    String? feeStructureId,
    required List<int> imageBytes,
    required String imageFilename,
  }) async {
    try {
      final token = await getToken();
      final request = http.MultipartRequest('POST', Uri.parse('$baseUrl/api/fees/student/pay'));
      request.headers.addAll(_getHeaders(token: token, isMultipart: true));

      request.fields['amount'] = amount.toString();
      request.fields['amountPaid'] = amount.toString();
      request.fields['paymentMethod'] = paymentMethod;
      request.fields['method'] = paymentMethod;
      request.fields['referenceNumber'] = referenceNumber;
      request.fields['utrNumber'] = referenceNumber;
      if (notes != null) request.fields['notes'] = notes;
      if (feeStructureId != null && feeStructureId.isNotEmpty) request.fields['feeStructureId'] = feeStructureId;

      final multipartFile = http.MultipartFile.fromBytes(
        'screenshot',
        imageBytes,
        filename: imageFilename,
      );
      request.files.add(multipartFile);

      final streamedResponse = await request.send();
      final response = await http.Response.fromStream(streamedResponse);
      final data = jsonDecode(response.body);

      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'data': data['data'] ?? data};
      }
      return {'success': false, 'message': data['message'] ?? 'Payment submission failed'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> updateSettingsWithFile({
    required Map<String, String> fields,
    List<int>? fileBytes,
    String? filename,
  }) async {
    try {
      final token = await getToken();
      final request = http.MultipartRequest('PUT', Uri.parse('$baseUrl/api/settings'));
      request.headers.addAll(_getHeaders(token: token, isMultipart: true));

      request.fields.addAll(fields);

      if (fileBytes != null && filename != null) {
        final multipartFile = http.MultipartFile.fromBytes(
          'qrCode',
          fileBytes,
          filename: filename,
        );
        request.files.add(multipartFile);
      }

      final streamedResponse = await request.send();
      final response = await http.Response.fromStream(streamedResponse);
      final data = jsonDecode(response.body);

      if (response.statusCode == 200 || response.statusCode == 201) {
        return {'success': true, 'data': data['data'] ?? data};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to update settings'};
    } catch (e) {
      return {'success': false, 'message': 'Network error: $e'};
    }
  }

  static Future<Map<String, dynamic>> getPendingFeeApprovals() async {
    return _performGet('/api/fees/admin/pending', 'Failed to load pending fee approvals');
  }

  static Future<Map<String, dynamic>> approveFeePayment(String paymentId, {required bool approve}) async {
    return _performPost('/api/fees/admin/approve', {'paymentId': paymentId, 'approve': approve}, 'Failed to process fee approval');
  }

  // Admissions API
  static Future<Map<String, dynamic>> getAdmissions() async {
    return _performGet('/api/admissions', 'Failed to load admissions');
  }

  static Future<Map<String, dynamic>> submitAdmission(Map<String, dynamic> payload) async {
    return _performPost('/api/admissions/apply', payload, 'Failed to submit admission application');
  }

  static Future<Map<String, dynamic>> updateAdmissionStatus(String id, String status) async {
    return _performPut('/api/admissions/$id', {'status': status}, 'Failed to update admission status');
  }

  static Future<Map<String, dynamic>> deleteAdmission(String id) async {
    return _performDelete('/api/admissions/$id', 'Failed to delete admission');
  }

  static Future<Map<String, dynamic>> getAdmissionConfig() async {
    return _performGet('/api/admissions/config', 'Failed to load admission settings');
  }

  // ==========================================
  // STUDENT FEEDBACK ENDPOINTS (Teacher -> Admin)
  // ==========================================
  static Future<Map<String, dynamic>> submitStudentFeedback(Map<String, dynamic> body) async {
    return _performPost('/api/student-feedback', body, 'Failed to submit student feedback');
  }

  static Future<Map<String, dynamic>> getMyStudentFeedbacks() async {
    return _performGet('/api/student-feedback/my', 'Failed to load your feedback history');
  }

  static Future<Map<String, dynamic>> getAdminStudentFeedbacks() async {
    return _performGet('/api/student-feedback/admin', 'Failed to load student feedbacks');
  }

  static Future<Map<String, dynamic>> reviewStudentFeedback(
    String id, {
    required String status,
    required String adminNote,
  }) async {
    return _performPut(
      '/api/student-feedback/$id/review',
      {'status': status, 'adminNote': adminNote},
      'Failed to save feedback review',
    );
  }

  static Future<Map<String, dynamic>> deleteStudentFeedback(String id) async {
    return _performDelete('/api/student-feedback/$id', 'Failed to delete student feedback');
  }

  // ==========================================
  // TALENT TEST & EVENT REGISTRATION ENDPOINTS
  // ==========================================
  static Future<Map<String, dynamic>> getTalentTestEvents() async {
    return _performGet('/api/talent-test/events', 'Failed to load events');
  }

  static Future<Map<String, dynamic>> getTalentTestRegistrations({String eventId = '1'}) async {
    return _performGet(
      '/api/talent-test/events/$eventId/registrations',
      'Failed to load event registrations',
    );
  }

  static Future<Map<String, dynamic>> registerTalentTestStudent(
    String eventId,
    Map<String, dynamic> payload,
  ) async {
    return _performPost(
      '/api/talent-test/events/$eventId/registrations',
      payload,
      'Failed to register candidate',
    );
  }

  static Future<Map<String, dynamic>> verifyTalentTestRegistration(
    String registrationId, {
    String paymentStatus = 'VERIFIED',
  }) async {
    return _performPut(
      '/api/talent-test/registrations/$registrationId',
      {'paymentStatus': paymentStatus},
      'Failed to update payment verification status',
    );
  }

  static Future<Map<String, dynamic>> uploadPaymentScreenshot(
    List<int> bytes,
    String filename, {
    void Function(double progress)? onProgress,
  }) async {
    try {
      String? token = await getToken();
      if (token == null || token.isEmpty) {
        return {'success': false, 'message': 'Authentication required. Please log in again.'};
      }

      final client = dio.Dio(
        dio.BaseOptions(
          baseUrl: baseUrl,
          connectTimeout: const Duration(seconds: 20),
          receiveTimeout: const Duration(seconds: 30),
        ),
      );

      Future<dio.Response<dynamic>> sendWithToken(String authToken) {
        final formData = dio.FormData.fromMap({
          'file': dio.MultipartFile.fromBytes(bytes, filename: filename),
        });
        return client.post(
          '/api/uploads/payment-screenshot',
          data: formData,
          options: dio.Options(
            headers: {
              'Authorization': 'Bearer $authToken',
              'ngrok-skip-browser-warning': '69420',
            },
            validateStatus: (status) => status != null && status < 500,
          ),
          onSendProgress: (sent, total) {
            if (onProgress != null && total > 0) {
              onProgress((sent / total).clamp(0.0, 1.0));
            }
          },
        );
      }

      var response = await sendWithToken(token);
      if (response.statusCode == 401) {
        final refreshed = await _refreshAccessToken();
        if (refreshed) {
          final nextToken = await getToken();
          if (nextToken != null && nextToken.isNotEmpty) {
            response = await sendWithToken(nextToken);
          }
        }
      }

      final data = response.data is Map ? Map<String, dynamic>.from(response.data) : <String, dynamic>{};
      if (response.statusCode == 200 || response.statusCode == 201) {
        final inner = data['data'] is Map ? Map<String, dynamic>.from(data['data']) : data;
        return {
          'success': true,
          'url': inner['url'] ?? data['url'],
          'fileName': inner['fileName'] ?? filename,
          'sizeBytes': inner['sizeBytes'] ?? bytes.length,
          'message': data['message'] ?? 'Payment screenshot uploaded securely!',
        };
      }
      return {
        'success': false,
        'message': data['message']?.toString() ?? 'Failed to upload screenshot',
      };
    } catch (e) {
      return {'success': false, 'message': 'Network error during upload: $e'};
    }
  }

  // ==========================================
  // HR & STAFF MANAGEMENT SUITE ENDPOINTS
  // ==========================================
  static Future<Map<String, dynamic>> getHrOverview() async {
    return _performGet('/api/hr/overview', 'Failed to load HR overview');
  }

  static Future<Map<String, dynamic>> getHrDepartments() async {
    return _performGet('/api/hr/departments', 'Failed to load departments');
  }

  static Future<Map<String, dynamic>> createHrDepartment(Map<String, dynamic> body) async {
    return _performPost('/api/hr/departments', body, 'Failed to create department');
  }

  static Future<Map<String, dynamic>> updateHrDepartment(String id, Map<String, dynamic> body) async {
    return _performPut('/api/hr/departments/$id', body, 'Failed to update department');
  }

  static Future<Map<String, dynamic>> deleteHrDepartment(String id) async {
    return _performDelete('/api/hr/departments/$id', 'Failed to delete department');
  }

  static Future<Map<String, dynamic>> getHrDesignations() async {
    return _performGet('/api/hr/designations', 'Failed to load designations');
  }

  static Future<Map<String, dynamic>> createHrDesignation(Map<String, dynamic> body) async {
    return _performPost('/api/hr/designations', body, 'Failed to create designation');
  }

  static Future<Map<String, dynamic>> deleteHrDesignation(String id) async {
    return _performDelete('/api/hr/designations/$id', 'Failed to delete designation');
  }

  static Future<Map<String, dynamic>> getHrStaff() async {
    return _performGet('/api/hr/staff', 'Failed to load staff directory');
  }

  static Future<Map<String, dynamic>> createHrStaff(Map<String, dynamic> body) async {
    return _performPost('/api/hr/staff', body, 'Failed to add staff member');
  }

  static Future<Map<String, dynamic>> updateHrStaff(String id, Map<String, dynamic> body) async {
    return _performPut('/api/hr/staff/$id', body, 'Failed to update staff member');
  }

  static Future<Map<String, dynamic>> deleteHrStaff(String id) async {
    return _performDelete('/api/hr/staff/$id', 'Failed to delete staff member');
  }

  static Future<Map<String, dynamic>> getHrDocuments({String? staffId}) async {
    final query = (staffId != null && staffId.isNotEmpty)
        ? '?staffId=${Uri.encodeComponent(staffId)}'
        : '';
    return _performGet('/api/hr/documents$query', 'Failed to load staff documents');
  }

  static Future<Map<String, dynamic>> createHrDocument(Map<String, dynamic> body) async {
    return _performPost('/api/hr/documents', body, 'Failed to save staff document');
  }

  static Future<Map<String, dynamic>> verifyHrDocument(String id, bool isVerified) async {
    return _performPatch(
      '/api/hr/documents/$id/verify',
      {'isVerified': isVerified},
      'Failed to update document verification',
    );
  }

  static Future<Map<String, dynamic>> deleteHrDocument(String id) async {
    return _performDelete('/api/hr/documents/$id', 'Failed to delete document');
  }

  static Future<Map<String, dynamic>> getHrReports({
    required String type,
    required int month,
    required int year,
  }) async {
    return _performGet(
      '/api/hr/reports?type=${Uri.encodeComponent(type)}&month=$month&year=$year',
      'Failed to load HR report',
    );
  }

  static Future<Map<String, dynamic>> getHrStatutoryConfig() async {
    return _performGet('/api/hr/statutory-config', 'Failed to load statutory config');
  }

  static Future<Map<String, dynamic>> updateHrStatutoryConfig(Map<String, dynamic> body) async {
    return _performPut('/api/hr/statutory-config', body, 'Failed to save statutory config');
  }

  static Future<Map<String, dynamic>> getHrBiometricLogs({String? date, String? monthPrefix}) async {
    String query = '';
    if (date != null && date.isNotEmpty) {
      query = '?date=${Uri.encodeComponent(date)}';
    } else if (monthPrefix != null && monthPrefix.isNotEmpty) {
      query = '?monthPrefix=${Uri.encodeComponent(monthPrefix)}';
    }
    return _performGet('/api/hr/biometric-logs$query', 'Failed to load biometric logs');
  }

  static Future<Map<String, dynamic>> createHrBiometricLog(Map<String, dynamic> body) async {
    return _performPost('/api/hr/biometric-logs', body, 'Failed to save punch log');
  }

  static Future<Map<String, dynamic>> deleteHrBiometricLog(String id) async {
    return _performDelete('/api/hr/biometric-logs/$id', 'Failed to delete punch log');
  }

  static Future<Map<String, dynamic>> getHrPfEsiReport({required int month, required int year}) async {
    return _performGet('/api/hr/pf-esi-report?month=$month&year=$year', 'Failed to load PF & ESI report');
  }

  static Future<Map<String, dynamic>> getHrResignations() async {
    return _performGet('/api/hr/resignations', 'Failed to load resignations');
  }

  static Future<Map<String, dynamic>> createHrResignation(Map<String, dynamic> body) async {
    return _performPost('/api/hr/resignations', body, 'Failed to record resignation');
  }

  static Future<Map<String, dynamic>> updateHrResignation(String id, Map<String, dynamic> body) async {
    return _performPatch('/api/hr/resignations/$id', body, 'Failed to update resignation status');
  }

  static Future<Map<String, dynamic>> deleteHrResignation(String id) async {
    return _performDelete('/api/hr/resignations/$id', 'Failed to delete resignation');
  }

  static Future<Map<String, dynamic>> getHrPerformance() async {
    return _performGet('/api/hr/performance', 'Failed to load HR performance data');
  }

  static Future<Map<String, dynamic>> createHrReview(Map<String, dynamic> body) async {
    return _performPost('/api/hr/performance/reviews', body, 'Failed to save performance evaluation');
  }

  static Future<Map<String, dynamic>> deleteHrReview(String id) async {
    return _performDelete('/api/hr/performance/reviews/$id', 'Failed to delete evaluation');
  }

  static Future<Map<String, dynamic>> createHrWorkReport(Map<String, dynamic> body) async {
    return _performPost('/api/hr/performance/work-reports', body, 'Failed to save work report');
  }

  static Future<Map<String, dynamic>> updateHrWorkReport(String id, Map<String, dynamic> body) async {
    return _performPatch('/api/hr/performance/work-reports/$id', body, 'Failed to update work report');
  }

  static Future<Map<String, dynamic>> deleteHrWorkReport(String id) async {
    return _performDelete('/api/hr/performance/work-reports/$id', 'Failed to delete work report');
  }

  static Future<Map<String, dynamic>> createHrTraining(Map<String, dynamic> body) async {
    return _performPost('/api/hr/performance/trainings', body, 'Failed to save training record');
  }

  static Future<Map<String, dynamic>> deleteHrTraining(String id) async {
    return _performDelete('/api/hr/performance/trainings/$id', 'Failed to delete training record');
  }

  static Future<Map<String, dynamic>> getHrNotices() async {
    return _performGet('/api/hr/notices', 'Failed to load staff notices');
  }

  static Future<Map<String, dynamic>> createHrNotice(Map<String, dynamic> body) async {
    return _performPost('/api/hr/notices', body, 'Failed to publish notice');
  }

  static Future<Map<String, dynamic>> deleteHrNotice(String id) async {
    return _performDelete('/api/hr/notices/$id', 'Failed to delete notice');
  }

  static Future<Map<String, dynamic>> getHrComplaints() async {
    return _performGet('/api/hr/complaints', 'Failed to load grievances');
  }

  static Future<Map<String, dynamic>> createHrComplaint(Map<String, dynamic> body) async {
    return _performPost('/api/hr/complaints', body, 'Failed to log grievance');
  }

  static Future<Map<String, dynamic>> updateHrComplaint(String id, Map<String, dynamic> body) async {
    return _performPatch('/api/hr/complaints/$id', body, 'Failed to update grievance');
  }

  static Future<Map<String, dynamic>> deleteHrComplaint(String id) async {
    return _performDelete('/api/hr/complaints/$id', 'Failed to delete grievance');
  }

  static Future<Map<String, dynamic>> getHrSchoolSettings() async {
    return _performGet('/api/settings', 'Failed to load school settings');
  }
}
