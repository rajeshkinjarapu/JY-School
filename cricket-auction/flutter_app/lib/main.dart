import 'package:flutter/material.dart';
import 'config/app_config.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AppConfig.load();
  runApp(const CricketAuctionApp());
}

class CricketAuctionApp extends StatelessWidget {
  const CricketAuctionApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Cricket Auction Live',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.light,
        scaffoldBackgroundColor: const Color(0xFFEEF3FA),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0E2666),
          brightness: Brightness.light,
          surface: Colors.white,
          primary: const Color(0xFF0E2666),
          secondary: const Color(0xFFF5B700),
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF0A1638),
          foregroundColor: Colors.white,
          elevation: 0,
        ),
        cardColor: Colors.white,
      ),
      home: AppConfig.isLoggedIn ? const HomeScreen() : const LoginScreen(),
    );
  }
}
