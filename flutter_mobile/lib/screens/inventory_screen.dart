import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../services/api_service.dart';
import '../widgets/app_drawer.dart';

class InventoryScreen extends StatefulWidget {
  final int initialTab;
  const InventoryScreen({super.key, this.initialTab = 0});

  @override
  State<InventoryScreen> createState() => _InventoryScreenState();
}

class _InventoryScreenState extends State<InventoryScreen>
    with SingleTickerProviderStateMixin {
  static const Color _navy = Color(0xFF0E2666);
  static const Color _navyDark = Color(0xFF081742);
  static const Color _bg = Color(0xFFF3F6FB);
  static const Color _emerald = Color(0xFF059669);
  static const Color _amber = Color(0xFFD97706);
  static const Color _rose = Color(0xFFDC2626);

  late TabController _tabController;
  final TextEditingController _searchCtrl = TextEditingController();
  final TextEditingController _tagCtrl = TextEditingController();
  MobileScannerController? _scannerController;

  bool _loading = true;
  bool _lowOnly = false;
  bool _torchOn = false;
  bool _lookingUp = false;
  String? _lastTag;
  DateTime? _lastScanAt;

  Map<String, dynamic>? _summary;
  List<dynamic> _items = [];
  List<dynamic> _assets = [];
  Map<String, dynamic>? _scannedAsset;
  String? _scanError;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(
      length: 3,
      vsync: this,
      initialIndex: widget.initialTab.clamp(0, 2),
    );
    _tabController.addListener(_onTabChanged);
    if (widget.initialTab == 2) {
      _initScanner();
    }
    _loadAll();
  }

  void _onTabChanged() {
    if (_tabController.index == 2 && _scannerController == null) {
      _initScanner();
      setState(() {});
    }
  }

  void _initScanner() {
    _scannerController = MobileScannerController(
      detectionSpeed: DetectionSpeed.noDuplicates,
    );
  }

  @override
  void dispose() {
    _tabController.removeListener(_onTabChanged);
    _tabController.dispose();
    _searchCtrl.dispose();
    _tagCtrl.dispose();
    _scannerController?.dispose();
    super.dispose();
  }

  String _inr(dynamic val) {
    final n = double.tryParse(val?.toString() ?? '0') ?? 0;
    return '₹${NumberFormat('#,##,##0', 'en_IN').format(n.round())}';
  }

  double _num(dynamic val) => double.tryParse(val?.toString() ?? '0') ?? 0;

  Future<void> _loadAll() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        ApiService.get('/api/inventory/summary'),
        ApiService.get('/api/inventory/items'),
        ApiService.get('/api/inventory/assets'),
      ]);
      if (!mounted) return;
      final sumRes = results[0];
      final itemRes = results[1];
      final assetRes = results[2];
      setState(() {
        _summary = (sumRes is Map && sumRes['data'] is Map)
            ? Map<String, dynamic>.from(sumRes['data'] as Map)
            : null;
        _items = (itemRes is Map && itemRes['data'] is List)
            ? itemRes['data'] as List
            : [];
        _assets = (assetRes is Map && assetRes['data'] is List)
            ? assetRes['data'] as List
            : [];
        _loading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  List<dynamic> get _filteredItems {
    final q = _searchCtrl.text.trim().toLowerCase();
    return _items.where((raw) {
      if (raw is! Map) return false;
      final avail = _num(raw['availableQty']);
      final min = _num(raw['minStockAlert']);
      if (_lowOnly && avail > min) return false;
      if (q.isNotEmpty) {
        final hay =
            '${raw['name'] ?? ''} ${raw['code'] ?? ''} ${raw['location'] ?? ''} ${raw['category'] ?? ''}'
                .toLowerCase();
        if (!hay.contains(q)) return false;
      }
      return true;
    }).toList();
  }

  void _onBarcodeDetected(BarcodeCapture capture) {
    if (_lookingUp) return;
    final code = capture.barcodes
        .map((b) => (b.rawValue ?? '').trim())
        .firstWhere((v) => v.isNotEmpty, orElse: () => '');
    if (code.isEmpty) return;

    final now = DateTime.now();
    if (_lastTag == code &&
        _lastScanAt != null &&
        now.difference(_lastScanAt!).inSeconds < 3) {
      return;
    }
    _lastTag = code;
    _lastScanAt = now;
    _lookupAsset(code);
  }

  Future<void> _lookupAsset(String rawTag) async {
    final tag = rawTag.trim();
    if (tag.isEmpty) return;
    setState(() {
      _lookingUp = true;
      _scanError = null;
    });
    try {
      final encoded = Uri.encodeComponent(tag);
      final res = await ApiService.get('/api/inventory/assets/lookup/$encoded');
      if (!mounted) return;
      if (res is Map && res['success'] == true && res['data'] is Map) {
        setState(() {
          _scannedAsset = Map<String, dynamic>.from(res['data'] as Map);
          _lookingUp = false;
        });
      } else {
        setState(() {
          _scannedAsset = null;
          _scanError = 'No asset found for "$tag"';
          _lookingUp = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _scannedAsset = null;
          _scanError = 'Failed to lookup asset "$tag"';
          _lookingUp = false;
        });
      }
    }
  }

  void _openIssueSheet(Map<String, dynamic> item) {
    final qtyCtrl = TextEditingController(text: '1');
    final personCtrl = TextEditingController();
    final deptCtrl = TextEditingController();
    bool submitting = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheet) => SafeArea(
          bottom: true,
          child: Padding(
            padding: EdgeInsets.only(
              left: 20,
              right: 20,
              top: 18,
              bottom: MediaQuery.of(ctx).viewInsets.bottom + 18,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Issue Item — ${item['name'] ?? ''}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: _navy,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Available: ${item['availableQty']} ${item['unit'] ?? 'pcs'}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _emerald,
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: qtyCtrl,
                  keyboardType: TextInputType.number,
                  decoration: _inputDecoration('Quantity'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: personCtrl,
                  decoration: _inputDecoration('Recipient Name *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: deptCtrl,
                  decoration: _inputDecoration('Department / Class'),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  height: 46,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _amber,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    onPressed: submitting
                        ? null
                        : () async {
                            final qty = double.tryParse(qtyCtrl.text.trim()) ?? 0;
                            final person = personCtrl.text.trim();
                            if (qty <= 0 || person.isEmpty) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Enter quantity and recipient name'),
                                ),
                              );
                              return;
                            }
                            setSheet(() => submitting = true);
                            final res = await ApiService.post(
                              '/api/inventory/issue',
                              {
                                'itemId': item['id'],
                                'quantity': qty,
                                'personName': person,
                                'department': deptCtrl.text.trim(),
                              },
                            );
                            if (!mounted) return;
                            Navigator.pop(ctx);
                            if (res is Map && res['success'] == true) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    res['message']?.toString() ?? 'Item issued!',
                                  ),
                                  backgroundColor: _emerald,
                                ),
                              );
                              _loadAll();
                            } else {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Failed to issue item. Check stock.'),
                                  backgroundColor: _rose,
                                ),
                              );
                            }
                          },
                    child: Text(
                      submitting ? 'Issuing...' : 'Confirm Issue',
                      style: GoogleFonts.plusJakartaSans(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _openServiceLogSheet(Map<String, dynamic> asset) {
    final descCtrl = TextEditingController();
    final costCtrl = TextEditingController(text: '0');
    String logType = 'MAINTENANCE';
    bool syncExp = true;
    bool submitting = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheet) => SafeArea(
          bottom: true,
          child: Padding(
            padding: EdgeInsets.only(
              left: 20,
              right: 20,
              top: 18,
              bottom: MediaQuery.of(ctx).viewInsets.bottom + 18,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Log Service — ${asset['assetTag'] ?? ''}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: _navy,
                  ),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: logType,
                  decoration: _inputDecoration('Service Type'),
                  items: const [
                    DropdownMenuItem(value: 'MAINTENANCE', child: Text('Maintenance')),
                    DropdownMenuItem(value: 'REPAIR', child: Text('Repair')),
                    DropdownMenuItem(value: 'AMC', child: Text('AMC Service')),
                    DropdownMenuItem(value: 'INSPECTION', child: Text('Inspection')),
                  ],
                  onChanged: (v) => setSheet(() => logType = v ?? 'MAINTENANCE'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: descCtrl,
                  decoration: _inputDecoration('Work / Repair Details *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: costCtrl,
                  keyboardType: TextInputType.number,
                  decoration: _inputDecoration('Cost (₹)'),
                ),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  value: syncExp,
                  activeColor: _navy,
                  onChanged: (v) => setSheet(() => syncExp = v ?? true),
                  title: Text(
                    'Sync cost to School Expenses',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  height: 46,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _navy,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    onPressed: submitting
                        ? null
                        : () async {
                            final desc = descCtrl.text.trim();
                            if (desc.isEmpty) return;
                            setSheet(() => submitting = true);
                            final res = await ApiService.post(
                              '/api/inventory/assets/${asset['id']}/logs',
                              {
                                'logType': logType,
                                'description': desc,
                                'cost': double.tryParse(costCtrl.text.trim()) ?? 0,
                                'syncToExpense': syncExp,
                              },
                            );
                            if (!mounted) return;
                            Navigator.pop(ctx);
                            if (res is Map && res['success'] == true) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Service log saved!'),
                                  backgroundColor: _emerald,
                                ),
                              );
                              _lookupAsset(asset['assetTag']?.toString() ?? '');
                              _loadAll();
                            }
                          },
                    child: Text(
                      submitting ? 'Saving...' : 'Save Service Log',
                      style: GoogleFonts.plusJakartaSans(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  InputDecoration _inputDecoration(String label) => InputDecoration(
        labelText: label,
        labelStyle: GoogleFonts.plusJakartaSans(
          fontSize: 12,
          fontWeight: FontWeight.w600,
          color: Colors.grey.shade600,
        ),
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: Colors.grey.shade300),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: Colors.grey.shade300),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: _navy, width: 1.5),
        ),
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      drawer: const AppDrawer(currentRoute: 'inventory'),
      appBar: AppBar(
        backgroundColor: _navy,
        foregroundColor: Colors.white,
        elevation: 0,
        title: Text(
          'Inventory & Assets',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 17,
            fontWeight: FontWeight.w800,
          ),
        ),
        actions: [
          IconButton(
            onPressed: _loadAll,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: Colors.amberAccent,
          indicatorWeight: 3,
          labelStyle: GoogleFonts.plusJakartaSans(
            fontSize: 12.5,
            fontWeight: FontWeight.w800,
          ),
          unselectedLabelColor: Colors.white70,
          labelColor: Colors.white,
          tabs: const [
            Tab(icon: Icon(Icons.dashboard_rounded, size: 18), text: 'Overview'),
            Tab(icon: Icon(Icons.inventory_2_rounded, size: 18), text: 'Stock'),
            Tab(icon: Icon(Icons.qr_code_scanner_rounded, size: 18), text: 'QR Scan'),
          ],
        ),
      ),
      body: SafeArea(
        bottom: true,
        child: TabBarView(
          controller: _tabController,
          children: [
            _buildOverviewTab(),
            _buildStockTab(),
            _buildQrScanTab(),
          ],
        ),
      ),
    );
  }

  Widget _buildOverviewTab() {
    if (_loading && _summary == null) {
      return const Center(child: CircularProgressIndicator());
    }
    final lowItems = (_summary?['lowStockItems'] is List)
        ? _summary!['lowStockItems'] as List
        : [];
    final recent = (_summary?['recentTransactions'] is List)
        ? _summary!['recentTransactions'] as List
        : [];

    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [_navy, _navyDark],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [
                BoxShadow(
                  color: _navy.withOpacity(0.25),
                  blurRadius: 16,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'TOTAL STOCK VALUE',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1.1,
                    color: Colors.white70,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  _inr(_summary?['totalStockValue'] ?? 0),
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 30,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    _heroStat('Items', '${_summary?['totalItems'] ?? 0}', Colors.white),
                    _heroStat('Low Stock', '${_summary?['lowStockCount'] ?? 0}', Colors.redAccent.shade100),
                    _heroStat('Assets', '${_assets.length}', Colors.cyanAccent.shade100),
                    _heroStat('Issued (Mo)', '${_num(_summary?['issuedThisMonth']).round()}', Colors.amberAccent.shade100),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          Text(
            'Low Stock Alerts (${lowItems.length})',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
          const SizedBox(height: 8),
          if (lowItems.isEmpty)
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: Colors.grey.shade200),
              ),
              child: Row(
                children: [
                  const Icon(Icons.check_circle_rounded, color: _emerald),
                  const SizedBox(width: 10),
                  Text(
                    'All items are well stocked!',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: Colors.grey.shade700,
                    ),
                  ),
                ],
              ),
            )
          else
            ...lowItems.take(6).map((it) => Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: _rose.withOpacity(0.28)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.warning_amber_rounded, color: _rose, size: 20),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              it['name']?.toString() ?? 'Item',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              'Left: ${it['availableQty']} ${it['unit'] ?? ''} (Min ${it['minStockAlert']})',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: _rose,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                )),
          const SizedBox(height: 16),
          Text(
            'Recent Stock Movements',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
          const SizedBox(height: 8),
          if (recent.isEmpty)
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
              ),
              child: const Text('No recent movements recorded.'),
            )
          else
            ...recent.take(8).map((tx) {
              final isIn = tx['type'] == 'STOCK_IN';
              return Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.grey.shade200),
                ),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 17,
                      backgroundColor: (isIn ? _emerald : _amber).withOpacity(0.12),
                      child: Icon(
                        isIn ? Icons.south_west_rounded : Icons.north_east_rounded,
                        size: 18,
                        color: isIn ? _emerald : _amber,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tx['itemName']?.toString() ?? 'Item',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Text(
                            isIn
                                ? (tx['supplierName']?.toString() ?? 'Stock In')
                                : (tx['personName']?.toString() ?? 'Issued'),
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11,
                              color: Colors.grey.shade600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Text(
                      '${isIn ? '+' : '-'}${tx['quantity']} ${tx['itemUnit'] ?? ''}',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        fontWeight: FontWeight.w900,
                        color: isIn ? _emerald : _amber,
                      ),
                    ),
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _heroStat(String label, String value, Color color) => Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              value,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 17,
                fontWeight: FontWeight.w900,
                color: color,
              ),
            ),
            Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                color: Colors.white70,
              ),
            ),
          ],
        ),
      );

  Widget _buildStockTab() {
    final list = _filteredItems;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _searchCtrl,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    hintText: 'Search item name or code...',
                    prefixIcon: const Icon(Icons.search_rounded, size: 20),
                    filled: true,
                    fillColor: Colors.white,
                    contentPadding: const EdgeInsets.symmetric(vertical: 10),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: Colors.grey.shade300),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: Colors.grey.shade300),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilterChip(
                selected: _lowOnly,
                onSelected: (v) => setState(() => _lowOnly = v),
                selectedColor: _rose,
                label: Text(
                  'Low',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: _lowOnly ? Colors.white : _rose,
                  ),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _loadAll,
            child: list.isEmpty
                ? ListView(
                    children: [
                      const SizedBox(height: 80),
                      Center(
                        child: Text(
                          'No matching items found.',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: Colors.grey.shade500,
                          ),
                        ),
                      ),
                    ],
                  )
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
                    itemCount: list.length,
                    itemBuilder: (_, idx) {
                      final it = Map<String, dynamic>.from(list[idx] as Map);
                      final avail = _num(it['availableQty']);
                      final min = _num(it['minStockAlert']);
                      final isLow = avail <= min;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                            color: isLow
                                ? _rose.withOpacity(0.35)
                                : Colors.grey.shade200,
                          ),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    it['name']?.toString() ?? 'Item',
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w800,
                                      color: const Color(0xFF0F172A),
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    '${it['code'] ?? ''} • ${_inr(it['unitPrice'])}/${it['unit'] ?? 'pcs'}${it['location'] != null ? ' • ${it['location']}' : ''}',
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                      color: Colors.grey.shade600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                Text(
                                  '${avail % 1 == 0 ? avail.toInt() : avail} ${it['unit'] ?? ''}',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w900,
                                    color: isLow ? _rose : _emerald,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                InkWell(
                                  onTap: () => _openIssueSheet(it),
                                  borderRadius: BorderRadius.circular(10),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: _amber.withOpacity(0.12),
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                    child: Text(
                                      'Issue Out',
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w800,
                                        color: _amber,
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }

  Widget _buildQrScanTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(22),
          child: SizedBox(
            height: 240,
            child: Stack(
              fit: StackFit.expand,
              children: [
                if (_scannerController != null)
                  MobileScanner(
                    controller: _scannerController!,
                    onDetect: _onBarcodeDetected,
                  )
                else
                  Container(
                    color: _navyDark,
                    child: const Center(
                      child: CircularProgressIndicator(color: Colors.white),
                    ),
                  ),
                Positioned(
                  right: 12,
                  top: 12,
                  child: CircleAvatar(
                    backgroundColor: Colors.black54,
                    child: IconButton(
                      icon: Icon(
                        _torchOn ? Icons.flash_on_rounded : Icons.flash_off_rounded,
                        color: Colors.white,
                      ),
                      onPressed: () async {
                        await _scannerController?.toggleTorch();
                        setState(() => _torchOn = !_torchOn);
                      },
                    ),
                  ),
                ),
                if (_lookingUp)
                  Container(
                    color: Colors.black45,
                    child: const Center(
                      child: CircularProgressIndicator(color: Colors.white),
                    ),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _tagCtrl,
                textCapitalization: TextCapitalization.characters,
                decoration: _inputDecoration('Or type Asset Tag (e.g. JY-AST-26-...)'),
                onSubmitted: _lookupAsset,
              ),
            ),
            const SizedBox(width: 8),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: _navy,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              onPressed: () => _lookupAsset(_tagCtrl.text),
              child: const Icon(Icons.search_rounded),
            ),
          ],
        ),
        if (_scanError != null) ...[
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: _rose.withOpacity(0.08),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: _rose.withOpacity(0.3)),
            ),
            child: Text(
              _scanError!,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: _rose,
              ),
            ),
          ),
        ],
        if (_scannedAsset != null) ...[
          const SizedBox(height: 14),
          _buildAssetDetailCard(_scannedAsset!),
        ],
      ],
    );
  }

  Widget _buildAssetDetailCard(Map<String, dynamic> a) {
    final logs = (a['logs'] is List) ? a['logs'] as List : [];
    final cond = a['condition']?.toString() ?? 'GOOD';
    final condColor = cond == 'GOOD'
        ? _emerald
        : (cond == 'RETIRED' ? Colors.blueGrey : _amber);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _navy.withOpacity(0.2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.grey.shade300),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: QrImageView(
                  data: a['assetTag']?.toString() ?? '',
                  size: 62,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      a['assetTag']?.toString() ?? '',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: _navy,
                      ),
                    ),
                    Text(
                      a['name']?.toString() ?? 'Asset',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    Container(
                      margin: const EdgeInsets.only(top: 4),
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: condColor.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        cond.replaceAll('_', ' '),
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          color: condColor,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const Divider(height: 22),
          _kv('Category', a['category']?.toString() ?? '—'),
          _kv('Location', a['location']?.toString() ?? '—'),
          _kv('Assigned To', a['assignedTo']?.toString() ?? '—'),
          _kv('Serial No', a['serialNumber']?.toString() ?? '—'),
          _kv('Purchase Cost', _inr(a['purchaseCost'] ?? 0)),
          if (a['warrantyExpiry'] != null)
            _kv('Warranty Expiry', a['warrantyExpiry'].toString().substring(0, 10)),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 44,
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: _amber,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              onPressed: () => _openServiceLogSheet(a),
              icon: const Icon(Icons.build_rounded, size: 18),
              label: Text(
                'Log Maintenance / Repair',
                style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800),
              ),
            ),
          ),
          if (logs.isNotEmpty) ...[
            const SizedBox(height: 14),
            Text(
              'Service History (${logs.length})',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w800,
                color: _navy,
              ),
            ),
            const SizedBox(height: 6),
            ...logs.take(5).map((l) => Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          '${l['logType'] ?? ''}: ${l['description'] ?? ''}',
                          style: GoogleFonts.plusJakartaSans(fontSize: 11.5),
                        ),
                      ),
                      Text(
                        _inr(l['cost'] ?? 0),
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                )),
          ],
        ],
      ),
    );
  }

  Widget _kv(String k, String v) => Padding(
        padding: const EdgeInsets.only(bottom: 5),
        child: Row(
          children: [
            SizedBox(
              width: 112,
              child: Text(
                k,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: Colors.grey.shade600,
                ),
              ),
            ),
            Expanded(
              child: Text(
                v,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ),
          ],
        ),
      );
}
