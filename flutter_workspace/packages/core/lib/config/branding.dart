// Centralized school branding (white-label config).
// Override at build time:
//   --dart-define=SCHOOL_NAME="Your School Name"
//   --dart-define=SCHOOL_SHORT_NAME="Short Name"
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
