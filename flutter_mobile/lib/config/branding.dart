// Centralized school branding (white-label config).
// Override at build time:
//   --dart-define=SCHOOL_NAME="Your School Name"
//   --dart-define=SCHOOL_SHORT_NAME="Short Name"
//
// NOTE: Do NOT route package/app IDs (com.jyschool.erp*) or the push
// notification channel id (jyschool_alerts_v3) through here — those are
// operational identity values and changing them breaks app updates / push.
class Branding {
  static const String _defaultSchoolName = 'SRI VENKATESWARA JY SCHOOL';
  static const String _defaultSchoolShortName = 'JY SCHOOL';
  static const String _defaultDemoSchoolName = 'RAJESH EDUCATIONAL INSTITUTE';
  static const String _defaultDemoSchoolShortName = 'RAJESH DEMO';

  static const String schoolName = String.fromEnvironment(
    'SCHOOL_NAME',
    defaultValue: _defaultSchoolName,
  );

  static const String schoolShortName = String.fromEnvironment(
    'SCHOOL_SHORT_NAME',
    defaultValue: _defaultSchoolShortName,
  );

  /// Optional fixed school code injected at build time for White-Label Flavor builds:
  ///   --dart-define=SCHOOL_CODE=RK0305
  /// Leave empty for the primary/universal app.
  static const String schoolCode = String.fromEnvironment(
    'SCHOOL_CODE',
    defaultValue: '',
  );

  static bool get hasFixedSchoolCode => schoolCode.trim().isNotEmpty;

  static bool get isDemoMode =>
      schoolCode.trim().toUpperCase() == 'DEMO' ||
      (_tenantCode != null && _tenantCode!.toUpperCase() == 'DEMO');

  // Runtime dynamic tenant branding (loaded from /api/saas/tenant-info/:code or cache)
  static String? _tenantCode;
  static String? _tenantName;
  static String? _tenantLogoUrl;
  static String? _tenantTagline;
  static String? _tenantCity;
  static String? _tenantStatus;

  static String? get activeSchoolCode =>
      (_tenantCode != null && _tenantCode!.isNotEmpty)
          ? _tenantCode
          : (hasFixedSchoolCode ? schoolCode.trim().toUpperCase() : null);

  static String get activeSchoolName {
    if (_tenantName != null && _tenantName!.isNotEmpty) return _tenantName!;
    if (isDemoMode && (schoolName.trim().isEmpty || schoolName == _defaultSchoolName)) {
      return _defaultDemoSchoolName;
    }
    return schoolName;
  }

  static String get activeSchoolShortName {
    if (_tenantName != null && _tenantName!.isNotEmpty) return _tenantName!;
    if (isDemoMode &&
        (schoolShortName.trim().isEmpty || schoolShortName == _defaultSchoolShortName)) {
      return _defaultDemoSchoolShortName;
    }
    return schoolShortName;
  }

  static String? get activeLogoUrl => _tenantLogoUrl;
  static String? get activeTagline => _tenantTagline;
  static String? get activeCity => _tenantCity;
  static String? get activeStatus => _tenantStatus;

  static void applyTenant(Map<String, dynamic> tenant) {
    final code = tenant['schoolCode']?.toString().trim().toUpperCase();
    final name = tenant['schoolName']?.toString().trim();
    final logo = tenant['logoUrl']?.toString().trim();
    final tag = tenant['tagline']?.toString().trim();
    final city = tenant['city']?.toString().trim();
    final status = tenant['status']?.toString().trim().toUpperCase();

    _tenantCode = (code != null && code.isNotEmpty) ? code : _tenantCode;
    _tenantName = (name != null && name.isNotEmpty) ? name : _tenantName;
    _tenantLogoUrl = (logo != null && logo.isNotEmpty) ? logo : _tenantLogoUrl;
    _tenantTagline = (tag != null && tag.isNotEmpty) ? tag : _tenantTagline;
    _tenantCity = (city != null && city.isNotEmpty) ? city : _tenantCity;
    _tenantStatus = (status != null && status.isNotEmpty) ? status : _tenantStatus;
  }

  static void resetToDefaults() {
    _tenantCode = null;
    _tenantName = null;
    _tenantLogoUrl = null;
    _tenantTagline = null;
    _tenantCity = null;
    _tenantStatus = null;
  }
}
