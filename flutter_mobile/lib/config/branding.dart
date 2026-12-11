// Centralized school branding (white-label config).
// Override at build time:
//   --dart-define=SCHOOL_NAME="Your School Name"
//   --dart-define=SCHOOL_SHORT_NAME="Short Name"
//
// NOTE: Do NOT route package/app IDs (com.jyschool.erp*) or the push
// notification channel id (jyschool_alerts_v3) through here — those are
// operational identity values and changing them breaks app updates / push.
class Branding {
  static const String schoolName = String.fromEnvironment(
    'SCHOOL_NAME',
    defaultValue: 'SRI VENKATESWARA JY SCHOOL',
  );

  static const String schoolShortName = String.fromEnvironment(
    'SCHOOL_SHORT_NAME',
    defaultValue: 'JY SCHOOL',
  );
}
