import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'transport_routes_screen.dart';
import 'transport_vehicles_screen.dart';
import 'transport_fuel_screen.dart';
import 'transport_maintenance_screen.dart';
import 'transport_students_screen.dart';
import 'active_trip_screen.dart';
import 'live_tracking_screen.dart';

class TransportScreen extends StatefulWidget {
  const TransportScreen({super.key});

  @override
  State<TransportScreen> createState() => _TransportScreenState();
}

class _TransportScreenState extends State<TransportScreen> {
  bool _isLoading = true;
  Map<String, dynamic> _stats = {};
  String _userRole = '';
  Map<String, dynamic> _userMap = {};

  @override
  void initState() {
    super.initState();
    _initData();
  }

  Map<String, dynamic>? _studentTransportInfo;

  Future<void> _initData() async {
    final prefs = await SharedPreferences.getInstance();
    final userStr = prefs.getString('user');
    if (userStr != null) {
      _userMap = jsonDecode(userStr);
      _userRole = _userMap['role'] ?? '';
    }
    
    if (_userRole != 'STUDENT') {
      _fetchDashboardStats();
    } else {
      _fetchStudentProfile();
    }
  }

  Future<void> _fetchStudentProfile() async {
    setState(() => _isLoading = true);
    try {
      final res = await ApiService.getMyStudentProfile();
      if (mounted) {
        if (res['success']) {
          setState(() {
            _studentTransportInfo = res['data']['transport'];
            _isLoading = false;
          });
        } else {
          setState(() => _isLoading = false);
        }
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _fetchDashboardStats() async {
    setState(() => _isLoading = true);
    try {
      final res = await ApiService.getTransportDashboard();
      if (mounted) {
        if (res['success']) {
          setState(() {
            _stats = res['data'];
            _isLoading = false;
          });
        } else {
          setState(() => _isLoading = false);
        }
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _navigateTo(Widget screen) {
    Navigator.push(context, MaterialPageRoute(builder: (_) => screen));
  }

  @override
  Widget build(BuildContext context) {
    final isStudent = _userRole == 'STUDENT';

    if (_isLoading && _userRole.isEmpty) {
      return const Scaffold(
        backgroundColor: Color(0xFFF8FAFC),
        body: Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5))),
      );
    }

    if (isStudent) {
      return _buildStudentScaffold();
    } else {
      return _buildAdminScaffold();
    }
  }

  Widget _buildStudentScaffold() {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        drawer: const AppDrawer(currentRoute: 'transport'),
        appBar: AppBar(
          toolbarHeight: 62,
          title: Text(
            'My Transport',
            style: GoogleFonts.outfit(
              color: Colors.white,
              fontWeight: FontWeight.bold,
              fontSize: 19,
            ),
          ),
          backgroundColor: Colors.transparent,
          flexibleSpace: Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFF00114F), Color(0xFF000A30)],
                begin: Alignment.centerLeft,
                end: Alignment.centerRight,
              ),
            ),
          ),
          elevation: 0,
          iconTheme: const IconThemeData(color: Colors.white),
          bottom: TabBar(
            indicatorColor: Colors.white,
            indicatorWeight: 3,
            labelColor: Colors.white,
            unselectedLabelColor: Colors.white70,
            labelStyle: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 16),
            unselectedLabelStyle: GoogleFonts.outfit(fontWeight: FontWeight.w500, fontSize: 16),
            tabs: const [
              Tab(text: 'Bus Details'),
              Tab(text: 'Live Tracking'),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            // Tab 1: Bus Details
            SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  _buildRouteDetailsCard(),
                  const SizedBox(height: 24),
                  _buildSupportCard(),
                  const SizedBox(height: 40),
                ],
              ),
            ),
            // Tab 2: Live Tracking Embedded
            _studentTransportInfo == null
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Text(
                        'Live tracking is unavailable because you are not assigned to any school transport route.',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.outfit(
                          fontSize: 16,
                          fontWeight: FontWeight.w500,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ),
                  )
                : const LiveTrackingScreen(routeData: {}, isEmbedded: true),
          ],
        ),
      ),
    );
  }

  Widget _buildAdminScaffold() {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      drawer: const AppDrawer(currentRoute: 'transport'),
      appBar: AppBar(
        toolbarHeight: 62,
        title: Text(
          'Transport Dashboard',
          style: GoogleFonts.outfit(
            color: Colors.white,
            fontWeight: FontWeight.bold,
            fontSize: 19,
          ),
        ),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.white),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
            onPressed: _fetchDashboardStats,
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)))
          : RefreshIndicator(
              onRefresh: _fetchDashboardStats,
              color: const Color(0xFF00114F),
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
                padding: EdgeInsets.fromLTRB(
                  16,
                  16,
                  16,
                  24 + MediaQuery.of(context).padding.bottom,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildStatsRow(),
                    const SizedBox(height: 20),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Management Modules',
                          style: GoogleFonts.outfit(
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF2FF),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: const Color(0xFFC7D2FE)),
                          ),
                          child: Text(
                            '7 Modules',
                            style: GoogleFonts.poppins(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF3730A3),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    _buildGridOptions(),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildRouteDetailsCard() {
    if (_studentTransportInfo == null) {
      return Container(
        padding: const EdgeInsets.all(30),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 15, offset: const Offset(0, 5))],
          border: Border.all(color: Colors.grey.withOpacity(0.1)),
        ),
        child: Column(
          children: [
            Icon(Icons.directions_bus_rounded, size: 60, color: Colors.grey.withOpacity(0.3)),
            const SizedBox(height: 16),
            Text('No Bus Assigned', style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
            const SizedBox(height: 8),
            Text('You are not currently assigned to any school transport route.', textAlign: TextAlign.center, style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF64748B))),
          ],
        ),
      );
    }

    final route = _studentTransportInfo!['route'] ?? {};
    final stop = _studentTransportInfo!['stop'] ?? {};

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 15, offset: const Offset(0, 5))],
        border: Border.all(color: Colors.grey.withOpacity(0.1)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(color: const Color(0xFFF59E0B).withOpacity(0.1), shape: BoxShape.circle),
                child: const Icon(Icons.alt_route_rounded, color: Color(0xFFF59E0B), size: 24),
              ),
              const SizedBox(width: 12),
              Text('My Route Details', style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
            ],
          ),
          const SizedBox(height: 20),
          _buildInfoRow(Icons.directions_bus_rounded, 'Assigned Bus', route['vehicleNumber'] ?? 'N/A'),
          const Divider(height: 30),
          _buildInfoRow(Icons.map_rounded, 'Route Name', route['name'] ?? 'N/A'),
          const Divider(height: 30),
          _buildInfoRow(Icons.place_rounded, 'Pickup/Drop Stop', stop['stopName'] ?? 'N/A'),
          const Divider(height: 30),
          _buildInfoRow(Icons.access_time_rounded, 'Pickup Time', stop['pickupTime'] ?? 'N/A'),
          const Divider(height: 30),
          _buildInfoRow(Icons.access_time_filled_rounded, 'Drop Time', stop['dropTime'] ?? 'N/A'),
        ],
      ),
    );
  }

  Widget _buildSupportCard() {
    if (_studentTransportInfo == null) return const SizedBox.shrink();

    final route = _studentTransportInfo!['route'] ?? {};
    final driverName = route['driverName'] ?? 'Not Assigned';
    final driverPhone = route['driverPhone'] ?? 'N/A';

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 15, offset: const Offset(0, 5))],
        border: Border.all(color: Colors.grey.withOpacity(0.1)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(color: const Color(0xFF10B981).withOpacity(0.1), shape: BoxShape.circle),
                child: const Icon(Icons.support_agent_rounded, color: Color(0xFF10B981), size: 24),
              ),
              const SizedBox(width: 12),
              Text('Driver & Support', style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
            ],
          ),
          const SizedBox(height: 20),
          _buildInfoRow(Icons.person_rounded, 'Driver Name', driverName),
          const Divider(height: 30),
          _buildInfoRow(Icons.phone_rounded, 'Contact Number', driverPhone),
          const SizedBox(height: 20),
          if (driverPhone != 'N/A')
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.call_rounded, size: 20),
                label: const Text('Call Driver'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF10B981),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  elevation: 0,
                ),
              ),
            )
        ],
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String title, String value) {
    return Row(
      children: [
        Icon(icon, color: const Color(0xFF94A3B8), size: 20),
        const SizedBox(width: 12),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 12, fontWeight: FontWeight.w500)),
            const SizedBox(height: 2),
            Text(value, style: GoogleFonts.outfit(color: const Color(0xFF1E293B), fontSize: 16, fontWeight: FontWeight.w600)),
          ],
        )
      ],
    );
  }

  String _formatCompactCurrency(dynamic raw) {
    final val = double.tryParse(raw?.toString() ?? '0') ?? 0.0;
    if (val >= 10000000) return '₹${(val / 10000000).toStringAsFixed(1)}Cr';
    if (val >= 100000) return '₹${(val / 100000).toStringAsFixed(1)}L';
    if (val >= 10000) return '₹${(val / 1000).toStringAsFixed(1)}K';
    return '₹${val.toStringAsFixed(0)}';
  }

  Widget _buildStatsRow() {
    final items = <Map<String, dynamic>>[
      {
        'label': 'Vehicles',
        'value': _stats['totalVehicles']?.toString() ?? '0',
        'icon': Icons.directions_bus_rounded,
        'color': const Color(0xFF4F46E5),
      },
      {
        'label': 'Routes',
        'value': _stats['totalRoutes']?.toString() ?? '0',
        'icon': Icons.map_rounded,
        'color': const Color(0xFF059669),
      },
      {
        'label': 'Fuel',
        'value': _formatCompactCurrency(_stats['monthlyFuelCost']),
        'icon': Icons.local_gas_station_rounded,
        'color': const Color(0xFFE11D48),
      },
      {
        'label': 'Service',
        'value': _formatCompactCurrency(_stats['monthlyMaintenanceCost']),
        'icon': Icons.build_rounded,
        'color': const Color(0xFFD97706),
      },
    ];

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withOpacity(0.05),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          for (int i = 0; i < items.length; i++) ...[
            Expanded(
              child: _buildStatCard(
                items[i]['label'] as String,
                items[i]['value'] as String,
                items[i]['icon'] as IconData,
                items[i]['color'] as Color,
              ),
            ),
            if (i != items.length - 1)
              Container(
                width: 1,
                height: 44,
                color: const Color(0xFFE2E8F0),
              ),
          ],
        ],
      ),
    );
  }

  Widget _buildStatCard(String title, String value, IconData icon, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: color.withOpacity(0.11),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, color: color, size: 18),
          ),
          const SizedBox(height: 8),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              maxLines: 1,
              style: GoogleFonts.outfit(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: color,
                height: 1.1,
              ),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.poppins(
              fontSize: 10.5,
              fontWeight: FontWeight.w600,
              color: const Color(0xFF64748B),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGridOptions() {
    final modules = <Map<String, dynamic>>[
      {
        'title': 'Bus Routes',
        'icon': Icons.map_rounded,
        'color': const Color(0xFF2563EB),
        'screen': const TransportRoutesScreen(),
      },
      {
        'title': 'Vehicles',
        'icon': Icons.directions_bus_rounded,
        'color': const Color(0xFF7C3AED),
        'screen': const TransportVehiclesScreen(),
      },
      {
        'title': 'Students',
        'icon': Icons.groups_rounded,
        'color': const Color(0xFFDB2777),
        'screen': const TransportStudentsScreen(),
      },
      {
        'title': 'Active Trip',
        'icon': Icons.play_circle_fill_rounded,
        'color': const Color(0xFFD97706),
        'screen': const ActiveTripScreen(
          routeData: {
            'name': 'Route A',
            'stops': [
              {'stopName': 'Stop 1'},
              {'stopName': 'Stop 2'},
            ],
          },
        ),
      },
      {
        'title': 'Live Tracking',
        'icon': Icons.location_on_rounded,
        'color': const Color(0xFF0D9488),
        'screen': const LiveTrackingScreen(routeData: {}),
      },
      {
        'title': 'Fuel Logs',
        'icon': Icons.local_gas_station_rounded,
        'color': const Color(0xFFE11D48),
        'screen': const TransportFuelScreen(),
      },
      {
        'title': 'Maintenance',
        'icon': Icons.build_rounded,
        'color': const Color(0xFF059669),
        'screen': const TransportMaintenanceScreen(),
      },
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: modules.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        crossAxisSpacing: 14,
        mainAxisSpacing: 14,
        childAspectRatio: 0.94,
      ),
      itemBuilder: (context, index) {
        final item = modules[index];
        return _buildGridItem(
          item['title'] as String,
          item['icon'] as IconData,
          item['color'] as Color,
          item['screen'] as Widget,
        );
      },
    );
  }

  Widget _buildGridItem(String title, IconData icon, Color color, Widget screen) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: () => _navigateTo(screen),
        borderRadius: BorderRadius.circular(18),
        splashColor: color.withOpacity(0.12),
        highlightColor: color.withOpacity(0.06),
        child: Ink(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: color.withOpacity(0.15)),
            boxShadow: [
              BoxShadow(
                color: color.withOpacity(0.11),
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 50,
                height: 50,
                decoration: BoxDecoration(
                  color: color.withOpacity(0.11),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: color.withOpacity(0.16)),
                ),
                child: Icon(icon, color: color, size: 25),
              ),
              const SizedBox(height: 9),
              Text(
                title,
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.poppins(
                  color: const Color(0xFF1E293B),
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  height: 1.15,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
