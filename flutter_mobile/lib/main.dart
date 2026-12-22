import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter/foundation.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'screens/login_screen.dart';
import 'screens/welcome_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/main_layout.dart';
import 'services/api_service.dart';
import 'services/notification_service.dart';
import 'services/offline_sync_service.dart';
import 'services/cache_manager_service.dart';
import 'widgets/offline_banner.dart';
import 'config/app_config.dart';
import 'services/update_service.dart';
import 'services/device_info_service.dart';
import 'screens/student_fee_overview_screen.dart';
import 'screens/student_pay_fee_screen.dart';
import 'screens/student_payment_submission_screen.dart';
import 'screens/student_payment_success_screen.dart';
import 'screens/homework_screen.dart';

final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

@pragma('vm:entry-point')
Future<void> _firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
  debugPrint("Handling a background message: ${message.messageId}");
  
  // If it's a data-only message (no notification block), we must show it manually
  if (message.notification == null && message.data.isNotEmpty) {
    // Only works if flutter_local_notifications is initialized inside the background isolate,
    // but typically for standard push notifications the backend sends the `notification` payload
    // which Android handles automatically using the default_notification_channel_id we set!
  }
}

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Global Error Handlers
  FlutterError.onError = (FlutterErrorDetails details) {
    FlutterError.presentError(details);
    debugPrint("Global Flutter Error: ${details.exception}");
  };
  PlatformDispatcher.instance.onError = (error, stack) {
    debugPrint("Global Platform Error: $error");
    return true; // Prevent app crash
  };

  AppConfig.initialize(AppFlavor.universal);
  
  // Initialize Firebase only on non-web platforms (since web options aren't configured yet)
  if (!kIsWeb) {
    try {
      await Firebase.initializeApp();
      FirebaseMessaging.onBackgroundMessage(_firebaseMessagingBackgroundHandler);
    } catch (e) {
      debugPrint("Firebase initialization skipped/failed: $e");
    }
  }
  
  // Initialize Local Notifications only on non-web
  if (!kIsWeb) {
    NotificationService().initialize(navigatorKey);
  }
  // Initialize Offline Sync and Cache Manager Services
  if (!kIsWeb) {
    OfflineSyncService.initialize();
    CacheManagerService.initialize();
  }

  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      navigatorKey: navigatorKey,
      title: AppConfig.current.appName,
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: AppConfig.current.primaryColor,
          primary: AppConfig.current.primaryColor,
          secondary: AppConfig.current.secondaryColor,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF00114F),
          foregroundColor: Colors.white,
          surfaceTintColor: Colors.transparent,
          elevation: 0,
          iconTheme: IconThemeData(color: Colors.white),
          actionsIconTheme: IconThemeData(color: Colors.white),
          systemOverlayStyle: SystemUiOverlayStyle.light,
        ),
        textTheme: GoogleFonts.interTextTheme(
          Theme.of(context).textTheme,
        ),
      ),
      builder: (context, child) {
        final mq = MediaQuery.of(context);
        final shortest = mq.size.shortestSide;
        // Normalize textScaler proportionally to 392dp baseline so small phones match large phones without OS zoom distortion
        final double scaleFactor = shortest > 0 && shortest < 600
            ? (shortest / 392.0).clamp(0.78, 1.02)
            : 1.0;

        return MediaQuery(
          data: mq.copyWith(
            textScaler: TextScaler.linear(scaleFactor),
          ),
          child: OfflineBanner(child: child!),
        );
      },
      routes: {
        '/student/fees': (context) => const StudentFeeOverviewScreen(),
        '/student/fees/pay': (context) => const StudentPayFeeScreen(),
        '/student/fees/submit': (context) => const StudentPaymentSubmissionScreen(),
        '/student/fees/success': (context) => const StudentPaymentSuccessScreen(),
        '/student/homework': (context) => const HomeworkScreen(),
      },
      home: const AuthCheck(),
    );
  }
}

class AuthCheck extends StatefulWidget {
  const AuthCheck({super.key});

  @override
  State<AuthCheck> createState() => _AuthCheckState();
}

class _AuthCheckState extends State<AuthCheck> {
  bool _checkingAuth = true;
  bool _isAuthenticated = false;

  @override
  void initState() {
    super.initState();
    _checkStatus();
  }

  Future<void> _checkStatus() async {
    // 1. Validate JSON safely to avoid crashes later
    final prefs = await SharedPreferences.getInstance();
    final userStr = prefs.getString('user');
    if (userStr != null) {
      try {
        final decoded = jsonDecode(userStr);
        if (decoded is! Map<String, dynamic> || !decoded.containsKey('role')) {
          throw const FormatException('Invalid user schema');
        }
      } catch (e) {
        // Data is corrupted or outdated schema, clear everything
        debugPrint("User data corrupted. Clearing local storage.");
        await prefs.clear();
      }
    }

    final token = await ApiService.getToken();
    if (mounted) {
      UpdateService.checkForUpdate(context);
      if (token != null) {
        DeviceInfoService.updateAppInfo();
      }
      setState(() {
        _isAuthenticated = token != null;
        _checkingAuth = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_checkingAuth) {
      return const Scaffold(
        body: Center(
          child: CircularProgressIndicator(),
        ),
      );
    }
    return _isAuthenticated ? const MainLayout() : const WelcomeScreen();
  }
}
