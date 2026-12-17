import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../services/api_service.dart';
import '../add_teacher_screen.dart';
import '../teacher_profile_screen.dart';
import 'hr_setup_screen.dart';
import 'hr_ui_helpers.dart';

class HrStaffDirectoryScreen extends StatefulWidget {
  final String initialCategory;
  final bool openAddModalOnStart;

  const HrStaffDirectoryScreen({
    super.key,
    this.initialCategory = 'ALL',
    this.openAddModalOnStart = false,
  });

  @override
  State<HrStaffDirectoryScreen> createState() => _HrStaffDirectoryScreenState();
}

class _HrStaffDirectoryScreenState extends State<HrStaffDirectoryScreen> {
  bool _isLoading = true;
  String? _error;

  List<dynamic> _staff = [];
  List<dynamic> _departments = [];
  List<dynamic> _designations = [];

  String _search = '';
  String _selectedCategory = 'ALL';
  String _selectedDepartment = 'ALL';

  @override
  void initState() {
    super.initState();
    _selectedCategory = widget.initialCategory;
    _loadData().then((_) {
      if (mounted && widget.openAddModalOnStart) {
        _openNonTeachingModal();
      }
    });
  }

  Future<void> _loadData() async {
    if (mounted) {
      setState(() {
        _isLoading = true;
        _error = null;
      });
    }
    final results = await Future.wait([
      ApiService.getHrStaff(),
      ApiService.getHrDepartments(),
      ApiService.getHrDesignations(),
    ]);
    if (!mounted) return;
    final staffRes = results[0];
    final deptRes = results[1];
    final desigRes = results[2];

    if (staffRes['success'] == true) {
      setState(() {
        _staff = staffRes['data'] is List ? List<dynamic>.from(staffRes['data']) : [];
        _departments = deptRes['success'] == true && deptRes['data'] is List
            ? List<dynamic>.from(deptRes['data'])
            : [];
        _designations = desigRes['success'] == true && desigRes['data'] is List
            ? List<dynamic>.from(desigRes['data'])
            : [];
        _isLoading = false;
      });
    } else {
      setState(() {
        _error = staffRes['message']?.toString() ?? 'Failed to load staff directory';
        _isLoading = false;
      });
    }
  }

  List<dynamic> get _filteredStaff {
    final q = _search.trim().toLowerCase();
    return _staff.where((raw) {
      if (raw is! Map) return false;
      final cat = (raw['category'] ?? '').toString().toUpperCase();
      final dept = (raw['departmentName'] ?? '').toString();

      if (_selectedCategory == 'NON_TEACHING_OPS') {
        if (cat == 'TEACHING') return false;
      } else if (_selectedCategory != 'ALL' && cat != _selectedCategory) {
        return false;
      }

      if (_selectedDepartment != 'ALL' && dept != _selectedDepartment) {
        return false;
      }

      if (q.isNotEmpty) {
        final name = (raw['fullName'] ?? '').toString().toLowerCase();
        final code = (raw['employeeCode'] ?? '').toString().toLowerCase();
        final phone = (raw['phone'] ?? '').toString().toLowerCase();
        final desig = (raw['designationName'] ?? '').toString().toLowerCase();
        final deptLower = dept.toLowerCase();
        if (!name.contains(q) &&
            !code.contains(q) &&
            !phone.contains(q) &&
            !desig.contains(q) &&
            !deptLower.contains(q)) {
          return false;
        }
      }
      return true;
    }).toList();
  }

  List<String> get _departmentOptions {
    final set = <String>{};
    for (final s in _staff) {
      if (s is Map) {
        final d = (s['departmentName'] ?? '').toString().trim();
        if (d.isNotEmpty) set.add(d);
      }
    }
    for (final d in _departments) {
      if (d is Map) {
        final n = (d['name'] ?? '').toString().trim();
        if (n.isNotEmpty) set.add(n);
      }
    }
    final list = set.toList()..sort();
    return ['ALL', ...list];
  }

  Future<void> _deleteNonTeachingStaff(Map<String, dynamic> staff) async {
    final ok = await hrConfirmDelete(
      context,
      title: 'Delete Staff Member?',
      message: 'Remove ${staff['fullName']} (${staff['employeeCode']}) from the Non-Teaching directory?',
    );
    if (!ok) return;
    final res = await ApiService.deleteHrStaff(staff['id'].toString());
    if (!mounted) return;
    if (res['success'] == true) {
      hrShowSnack(context, 'Staff member deleted');
      _loadData();
    } else {
      hrShowSnack(context, res['message']?.toString() ?? 'Failed to delete', isError: true);
    }
  }

  Future<void> _openNonTeachingModal({Map<String, dynamic>? existing}) async {
    final isEdit = existing != null;
    final nameCtrl = TextEditingController(text: existing?['fullName']?.toString() ?? '');
    final codeCtrl = TextEditingController(text: existing?['employeeCode']?.toString() ?? '');
    final phoneCtrl = TextEditingController(text: existing?['phone']?.toString() ?? '');
    final emailCtrl = TextEditingController(text: existing?['email']?.toString() ?? '');
    final salaryCtrl = TextEditingController(
      text: (existing?['basicSalary'] ?? 0).toString(),
    );
    final joiningCtrl = TextEditingController(
      text: (existing?['joiningDate']?.toString().isNotEmpty == true)
          ? existing!['joiningDate'].toString().split('T').first
          : DateFormat('yyyy-MM-dd').format(DateTime.now()),
    );
    final addressCtrl = TextEditingController(text: existing?['address']?.toString() ?? '');
    final notesCtrl = TextEditingController(text: existing?['notes']?.toString() ?? '');

    final deptNames = _departments
        .whereType<Map>()
        .map((d) => (d['name'] ?? '').toString().trim())
        .where((s) => s.isNotEmpty)
        .toSet()
        .toList();
    final desigNames = _designations
        .whereType<Map>()
        .map((d) => (d['name'] ?? '').toString().trim())
        .where((s) => s.isNotEmpty)
        .toSet()
        .toList();

    final deptCtrl = TextEditingController(text: existing?['departmentName']?.toString() ?? '');
    final desigCtrl = TextEditingController(text: existing?['designationName']?.toString() ?? '');

    String category = (existing?['category']?.toString() ?? 'NON_TEACHING').toUpperCase();
    if (!['NON_TEACHING', 'SUPPORT', 'TRANSPORT', 'ADMIN'].contains(category)) {
      category = 'NON_TEACHING';
    }
    String gender = (existing?['gender']?.toString() ?? 'MALE').toUpperCase();
    if (!['MALE', 'FEMALE', 'OTHER'].contains(gender)) gender = 'MALE';
    String status = (existing?['status']?.toString() ?? 'ACTIVE').toUpperCase();
    if (!['ACTIVE', 'INACTIVE'].contains(status)) status = 'ACTIVE';

    bool saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            return SafeArea(
              bottom: true,
              child: Container(
                height: MediaQuery.of(ctx).size.height * 0.88,
                decoration: const BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                ),
                child: Column(
                  children: [
                    const SizedBox(height: 10),
                    Container(
                      width: 44,
                      height: 4,
                      decoration: BoxDecoration(color: HrColors.border, borderRadius: BorderRadius.circular(4)),
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(18, 12, 12, 8),
                      child: Row(
                        children: [
                          Text(
                            isEdit ? 'Edit Staff Member' : 'Add Non-Teaching Staff',
                            style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy),
                          ),
                          const Spacer(),
                          IconButton(
                            icon: const Icon(Icons.close_rounded),
                            onPressed: () => Navigator.of(ctx).pop(),
                          ),
                        ],
                      ),
                    ),
                    const Divider(height: 1),
                    Expanded(
                      child: SingleChildScrollView(
                        padding: EdgeInsets.fromLTRB(18, 16, 18, MediaQuery.of(ctx).viewInsets.bottom + 18),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            TextField(
                              controller: nameCtrl,
                              decoration: hrInputDecoration('Full Name *', icon: Icons.person_outline_rounded),
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: TextField(
                                    controller: codeCtrl,
                                    enabled: !isEdit,
                                    decoration: hrInputDecoration(
                                      'Employee Code',
                                      hint: 'Auto e.g. STF-001',
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: TextField(
                                    controller: phoneCtrl,
                                    keyboardType: TextInputType.phone,
                                    decoration: hrInputDecoration('Mobile Number', icon: Icons.phone_outlined),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              controller: emailCtrl,
                              keyboardType: TextInputType.emailAddress,
                              decoration: hrInputDecoration('Email Address', icon: Icons.email_outlined),
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: DropdownButtonFormField<String>(
                                    value: category,
                                    decoration: hrInputDecoration('Category'),
                                    items: const [
                                      DropdownMenuItem(value: 'NON_TEACHING', child: Text('Non-Teaching')),
                                      DropdownMenuItem(value: 'SUPPORT', child: Text('Support Staff')),
                                      DropdownMenuItem(value: 'TRANSPORT', child: Text('Transport')),
                                      DropdownMenuItem(value: 'ADMIN', child: Text('Admin / Office')),
                                    ],
                                    onChanged: (v) => setModalState(() => category = v ?? 'NON_TEACHING'),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: DropdownButtonFormField<String>(
                                    value: gender,
                                    decoration: hrInputDecoration('Gender'),
                                    items: const [
                                      DropdownMenuItem(value: 'MALE', child: Text('Male')),
                                      DropdownMenuItem(value: 'FEMALE', child: Text('Female')),
                                      DropdownMenuItem(value: 'OTHER', child: Text('Other')),
                                    ],
                                    onChanged: (v) => setModalState(() => gender = v ?? 'MALE'),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: TextField(
                                    controller: deptCtrl,
                                    decoration: hrInputDecoration('Department'),
                                  ),
                                ),
                                if (deptNames.isNotEmpty) ...[
                                  const SizedBox(width: 6),
                                  PopupMenuButton<String>(
                                    icon: const Icon(Icons.arrow_drop_down_circle_outlined, color: HrColors.indigo),
                                    onSelected: (v) => deptCtrl.text = v,
                                    itemBuilder: (_) => deptNames
                                        .map((n) => PopupMenuItem(value: n, child: Text(n)))
                                        .toList(),
                                  ),
                                ],
                              ],
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: TextField(
                                    controller: desigCtrl,
                                    decoration: hrInputDecoration('Designation / Role'),
                                  ),
                                ),
                                if (desigNames.isNotEmpty) ...[
                                  const SizedBox(width: 6),
                                  PopupMenuButton<String>(
                                    icon: const Icon(Icons.arrow_drop_down_circle_outlined, color: HrColors.indigo),
                                    onSelected: (v) => desigCtrl.text = v,
                                    itemBuilder: (_) => desigNames
                                        .map((n) => PopupMenuItem(value: n, child: Text(n)))
                                        .toList(),
                                  ),
                                ],
                              ],
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: TextField(
                                    controller: salaryCtrl,
                                    keyboardType: TextInputType.number,
                                    decoration: hrInputDecoration('Basic Salary (₹)', icon: Icons.currency_rupee),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: TextField(
                                    controller: joiningCtrl,
                                    readOnly: true,
                                    decoration: hrInputDecoration('Joining Date', icon: Icons.calendar_today_outlined),
                                    onTap: () async {
                                      final initial = DateTime.tryParse(joiningCtrl.text) ?? DateTime.now();
                                      final picked = await showDatePicker(
                                        context: ctx,
                                        initialDate: initial,
                                        firstDate: DateTime(1990),
                                        lastDate: DateTime(2040),
                                      );
                                      if (picked != null) {
                                        joiningCtrl.text = DateFormat('yyyy-MM-dd').format(picked);
                                      }
                                    },
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            DropdownButtonFormField<String>(
                              value: status,
                              decoration: hrInputDecoration('Employment Status'),
                              items: const [
                                DropdownMenuItem(value: 'ACTIVE', child: Text('Active')),
                                DropdownMenuItem(value: 'INACTIVE', child: Text('Inactive')),
                              ],
                              onChanged: (v) => setModalState(() => status = v ?? 'ACTIVE'),
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              controller: addressCtrl,
                              maxLines: 2,
                              decoration: hrInputDecoration('Address'),
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              controller: notesCtrl,
                              maxLines: 2,
                              decoration: hrInputDecoration('Remarks / Notes'),
                            ),
                          ],
                        ),
                      ),
                    ),
                    SafeArea(
                      top: false,
                      bottom: true,
                      child: Container(
                        padding: const EdgeInsets.fromLTRB(18, 10, 18, 14),
                        decoration: const BoxDecoration(
                          color: Colors.white,
                          border: Border(top: BorderSide(color: HrColors.border)),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(vertical: 14),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                ),
                                onPressed: saving ? null : () => Navigator.of(ctx).pop(),
                                child: const Text('Cancel'),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              flex: 2,
                              child: ElevatedButton.icon(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: HrColors.indigo,
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(vertical: 14),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                ),
                                onPressed: saving
                                    ? null
                                    : () async {
                                        if (nameCtrl.text.trim().isEmpty) {
                                          hrShowSnack(context, 'Full name is required', isError: true);
                                          return;
                                        }
                                        setModalState(() => saving = true);
                                        final payload = <String, dynamic>{
                                          'fullName': nameCtrl.text.trim(),
                                          'phone': phoneCtrl.text.trim(),
                                          'email': emailCtrl.text.trim(),
                                          'category': category,
                                          'departmentName': deptCtrl.text.trim(),
                                          'designationName': desigCtrl.text.trim(),
                                          'gender': gender,
                                          'joiningDate': joiningCtrl.text.trim(),
                                          'basicSalary': double.tryParse(salaryCtrl.text.trim()) ?? 0,
                                          'status': status,
                                          'address': addressCtrl.text.trim(),
                                          'notes': notesCtrl.text.trim(),
                                        };
                                        if (!isEdit && codeCtrl.text.trim().isNotEmpty) {
                                          payload['employeeCode'] = codeCtrl.text.trim().toUpperCase();
                                        }
                                        final res = isEdit
                                            ? await ApiService.updateHrStaff(existing['id'].toString(), payload)
                                            : await ApiService.createHrStaff(payload);
                                        if (!ctx.mounted) return;
                                        setModalState(() => saving = false);
                                        if (res['success'] == true) {
                                          Navigator.of(ctx).pop();
                                          hrShowSnack(
                                            context,
                                            isEdit ? 'Staff member updated' : 'Staff member added',
                                          );
                                          _loadData();
                                        } else {
                                          hrShowSnack(
                                            context,
                                            res['message']?.toString() ?? 'Failed to save staff',
                                            isError: true,
                                          );
                                        }
                                      },
                                icon: saving
                                    ? const SizedBox(
                                        width: 16,
                                        height: 16,
                                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                      )
                                    : const Icon(Icons.save_rounded, size: 18),
                                label: Text(
                                  saving ? 'Saving...' : (isEdit ? 'Update Staff' : 'Save Staff'),
                                  style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );

    nameCtrl.dispose();
    codeCtrl.dispose();
    phoneCtrl.dispose();
    emailCtrl.dispose();
    salaryCtrl.dispose();
    joiningCtrl.dispose();
    addressCtrl.dispose();
    notesCtrl.dispose();
    deptCtrl.dispose();
    desigCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final totalCount = _staff.length;
    final teachingCount = _staff.where((s) => s is Map && (s['category'] ?? '').toString().toUpperCase() == 'TEACHING').length;
    final nonTeachingCount = totalCount - teachingCount;
    final activeCount = _staff.where((s) => s is Map && (s['status'] ?? '').toString().toUpperCase() == 'ACTIVE').length;
    final filtered = _filteredStaff;

    return Scaffold(
      backgroundColor: HrColors.bg,
      appBar: HrAppBar(
        title: 'Staff Directory',
        subtitle: 'Teaching & Non-Teaching Roster',
        actions: [
          IconButton(
            tooltip: 'Add Teacher',
            icon: const Icon(Icons.school_outlined),
            onPressed: () async {
              await Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const AddTeacherScreen()),
              );
              _loadData();
            },
          ),
          IconButton(
            tooltip: 'Refresh',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: _loadData,
          ),
        ],
      ),
      floatingActionButton: SafeArea(
        bottom: true,
        child: FloatingActionButton.extended(
          backgroundColor: HrColors.indigo,
          foregroundColor: Colors.white,
          onPressed: () => _openNonTeachingModal(),
          icon: const Icon(Icons.person_add_alt_1_rounded),
          label: Text('Add Non-Teaching', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _loadData,
        color: HrColors.indigo,
        child: _isLoading
            ? const Center(child: CircularProgressIndicator(color: HrColors.indigo))
            : _error != null
                ? ListView(
                    children: [
                      const SizedBox(height: 60),
                      HrEmptyState(icon: Icons.error_outline, title: 'Unable to load directory', subtitle: _error!),
                    ],
                  )
                : ListView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: HrKpiTile(
                              label: 'All Staff',
                              value: '$totalCount',
                              subtitle: '$activeCount Active',
                              icon: Icons.groups_rounded,
                              color: HrColors.indigo,
                              isSelected: _selectedCategory == 'ALL',
                              onTap: () => setState(() => _selectedCategory = 'ALL'),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: HrKpiTile(
                              label: 'Teaching',
                              value: '$teachingCount',
                              subtitle: 'Faculty roster',
                              icon: Icons.school_rounded,
                              color: HrColors.emerald,
                              isSelected: _selectedCategory == 'TEACHING',
                              onTap: () => setState(() => _selectedCategory = 'TEACHING'),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: HrKpiTile(
                              label: 'Ops & Support',
                              value: '$nonTeachingCount',
                              subtitle: 'Non-teaching',
                              icon: Icons.badge_rounded,
                              color: HrColors.violet,
                              isSelected: _selectedCategory == 'NON_TEACHING_OPS',
                              onTap: () => setState(() => _selectedCategory = 'NON_TEACHING_OPS'),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      TextField(
                        onChanged: (v) => setState(() => _search = v),
                        decoration: InputDecoration(
                          hintText: 'Search name, code, phone, designation...',
                          prefixIcon: const Icon(Icons.search_rounded, color: HrColors.indigo),
                          filled: true,
                          fillColor: Colors.white,
                          contentPadding: const EdgeInsets.symmetric(vertical: 12, horizontal: 14),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(16),
                            borderSide: const BorderSide(color: HrColors.border),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(16),
                            borderSide: const BorderSide(color: HrColors.border),
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: HrColors.border),
                              ),
                              child: DropdownButtonHideUnderline(
                                child: DropdownButton<String>(
                                  value: _selectedCategory,
                                  isExpanded: true,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w600,
                                    color: HrColors.navy,
                                  ),
                                  items: const [
                                    DropdownMenuItem(value: 'ALL', child: Text('All Categories')),
                                    DropdownMenuItem(value: 'TEACHING', child: Text('Teaching')),
                                    DropdownMenuItem(value: 'NON_TEACHING_OPS', child: Text('Non-Teaching & Ops')),
                                    DropdownMenuItem(value: 'NON_TEACHING', child: Text('Non-Teaching Only')),
                                    DropdownMenuItem(value: 'SUPPORT', child: Text('Support')),
                                    DropdownMenuItem(value: 'TRANSPORT', child: Text('Transport')),
                                    DropdownMenuItem(value: 'ADMIN', child: Text('Admin')),
                                  ],
                                  onChanged: (v) => setState(() => _selectedCategory = v ?? 'ALL'),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: HrColors.border),
                              ),
                              child: DropdownButtonHideUnderline(
                                child: DropdownButton<String>(
                                  value: _departmentOptions.contains(_selectedDepartment)
                                      ? _selectedDepartment
                                      : 'ALL',
                                  isExpanded: true,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w600,
                                    color: HrColors.navy,
                                  ),
                                  items: _departmentOptions
                                      .map((d) => DropdownMenuItem(
                                            value: d,
                                            child: Text(d == 'ALL' ? 'All Departments' : d, overflow: TextOverflow.ellipsis),
                                          ))
                                      .toList(),
                                  onChanged: (v) => setState(() => _selectedDepartment = v ?? 'ALL'),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      if (filtered.isEmpty)
                        const HrEmptyState(
                          icon: Icons.people_outline_rounded,
                          title: 'No staff found',
                          subtitle: 'Try adjusting your search or category filters',
                        )
                      else
                        ...filtered.map((raw) {
                          final s = Map<String, dynamic>.from(raw as Map);
                          return _buildStaffCard(s);
                        }),
                    ],
                  ),
      ),
    );
  }

  Widget _buildStaffCard(Map<String, dynamic> s) {
    final isTeacher = (s['staffType'] ?? '').toString().toUpperCase() == 'TEACHER';
    final name = (s['fullName'] ?? 'Staff').toString();
    final code = (s['employeeCode'] ?? '').toString();
    final desig = (s['designationName'] ?? '').toString();
    final dept = (s['departmentName'] ?? '').toString();
    final cat = (s['category'] ?? 'STAFF').toString();
    final phone = (s['phone'] ?? '').toString();
    final email = (s['email'] ?? '').toString();
    final status = (s['status'] ?? 'ACTIVE').toString();
    final docsCount = s['docsCount'] ?? 0;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: HrColors.border),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.03), blurRadius: 10, offset: const Offset(0, 4)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              HrStaffAvatar(name: name, photoUrl: s['photoUrl']?.toString(), size: 48),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.outfit(
                              fontWeight: FontWeight.w700,
                              fontSize: 15.5,
                              color: HrColors.navy,
                            ),
                          ),
                        ),
                        HrStatusBadge(status),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      [code, desig, dept].where((e) => e.isNotEmpty).join(' • '),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              HrStatusBadge(cat),
              InkWell(
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => HrSetupScreen(
                        initialTab: 2,
                        filterStaffId: s['id']?.toString(),
                      ),
                    ),
                  );
                },
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                  decoration: BoxDecoration(
                    color: HrColors.sky.withOpacity(0.10),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: HrColors.sky.withOpacity(0.30)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.folder_shared_outlined, size: 13, color: HrColors.sky),
                      const SizedBox(width: 4),
                      Text(
                        'Docs: $docsCount',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          color: HrColors.sky,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (!isTeacher && s['basicSalary'] != null)
                HrStatusBadge(
                  'Basic: ${hrFormatCurrency(s['basicSalary'])}',
                  color: HrColors.teal,
                ),
            ],
          ),
          if (phone.isNotEmpty || email.isNotEmpty) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              decoration: BoxDecoration(
                color: HrColors.bg,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (phone.isNotEmpty)
                          Text(
                            phone,
                            style: GoogleFonts.plusJakartaSans(
                              fontWeight: FontWeight.w700,
                              fontSize: 12.5,
                              color: HrColors.navy,
                            ),
                          ),
                        if (email.isNotEmpty)
                          Text(
                            email,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(fontSize: 11, color: HrColors.slate),
                          ),
                      ],
                    ),
                  ),
                  if (phone.isNotEmpty) ...[
                    IconButton(
                      tooltip: 'Call',
                      visualDensity: VisualDensity.compact,
                      icon: const Icon(Icons.call_rounded, color: HrColors.indigo, size: 19),
                      onPressed: () => hrLaunchCall(context, phone),
                    ),
                    IconButton(
                      tooltip: 'WhatsApp',
                      visualDensity: VisualDensity.compact,
                      icon: const FaIcon(FontAwesomeIcons.whatsapp, color: HrColors.emerald, size: 19),
                      onPressed: () => hrLaunchWhatsApp(context, phone),
                    ),
                  ],
                ],
              ),
            ),
          ],
          const SizedBox(height: 10),
          Row(
            children: [
              if (isTeacher)
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: HrColors.indigo,
                      side: const BorderSide(color: HrColors.border),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => TeacherProfileScreen(
                            teacher: {
                              'id': s['id'],
                              'employeeId': s['employeeCode'],
                              'photoUrl': s['photoUrl'],
                              'designation': s['designationName'],
                              'qualification': s['qualification'],
                              'user': {
                                'name': s['fullName'],
                                'email': s['email'],
                                'phone': s['phone'],
                              },
                            },
                          ),
                        ),
                      );
                    },
                    icon: const Icon(Icons.person_outline_rounded, size: 17),
                    label: Text('Teacher Profile', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 12.5)),
                  ),
                )
              else ...[
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: HrColors.indigo,
                      side: const BorderSide(color: HrColors.border),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    onPressed: () => _openNonTeachingModal(existing: s),
                    icon: const Icon(Icons.edit_outlined, size: 16),
                    label: Text('Edit', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 12.5)),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton(
                  tooltip: 'Delete Staff',
                  onPressed: () => _deleteNonTeachingStaff(s),
                  icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
