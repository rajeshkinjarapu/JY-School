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
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF070D1F),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFF5B700),
          brightness: Brightness.dark,
          surface: const Color(0xFF0F1A36),
          primary: const Color(0xFFF5B700),
          secondary: const Color(0xFF10B981),
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF0B1430),
          foregroundColor: Colors.white,
          elevation: 0,
        ),
        cardColor: const Color(0xFF0F1A36),
      ),
      home: AppConfig.isLoggedIn ? const HomeScreen() : const LoginScreen(),
    );
  }
}
