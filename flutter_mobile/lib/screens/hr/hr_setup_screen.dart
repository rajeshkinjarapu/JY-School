import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import '../../services/api_service.dart';
import 'hr_ui_helpers.dart';

class HrSetupScreen extends StatefulWidget {
  final int initialTab;
  final String? filterStaffId;

  const HrSetupScreen({
    super.key,
    this.initialTab = 0,
    this.filterStaffId,
  });

  @override
  State<HrSetupScreen> createState() => _HrSetupScreenState();
}

class _HrSetupScreenState extends State<HrSetupScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  bool _isLoading = true;

  List<dynamic> _departments = [];
  List<dynamic> _designations = [];
  List<dynamic> _staff = [];
  List<dynamic> _documents = [];
  String _selectedDocStaffId = 'ALL';

  @override
  void initState() {
    super.initState();
    _tabController = TabController(
      length: 3,
      vsync: this,
      initialIndex: widget.initialTab.clamp(0, 2),
    );
    _tabController.addListener(() {
      if (mounted) setState(() {});
    });
    if (widget.filterStaffId != null && widget.filterStaffId!.isNotEmpty) {
      _selectedDocStaffId = widget.filterStaffId!;
    }
    _loadAll();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadAll() async {
    if (mounted) setState(() => _isLoading = true);
    final results = await Future.wait([
      ApiService.getHrDepartments(),
      ApiService.getHrDesignations(),
      ApiService.getHrStaff(),
      ApiService.getHrDocuments(
        staffId: _selectedDocStaffId == 'ALL' ? null : _selectedDocStaffId,
      ),
    ]);
    if (!mounted) return;
    setState(() {
      _departments = results[0]['success'] == true && results[0]['data'] is List
          ? List<dynamic>.from(results[0]['data'])
          : [];
      _designations = results[1]['success'] == true && results[1]['data'] is List
          ? List<dynamic>.from(results[1]['data'])
          : [];
      _staff = results[2]['success'] == true && results[2]['data'] is List
          ? List<dynamic>.from(results[2]['data'])
          : [];
      _documents = results[3]['success'] == true && results[3]['data'] is List
          ? List<dynamic>.from(results[3]['data'])
          : [];
      _isLoading = false;
    });
  }

  Future<void> _loadDocumentsOnly() async {
    final res = await ApiService.getHrDocuments(
      staffId: _selectedDocStaffId == 'ALL' ? null : _selectedDocStaffId,
    );
    if (!mounted) return;
    setState(() {
      _documents = res['success'] == true && res['data'] is List
          ? List<dynamic>.from(res['data'])
          : [];
    });
  }

  Future<void> _openDepartmentModal({Map<String, dynamic>? existing}) async {
    final isEdit = existing != null;
    final nameCtrl = TextEditingController(text: existing?['name']?.toString() ?? '');
    final codeCtrl = TextEditingController(text: existing?['code']?.toString() ?? '');
    final headCtrl = TextEditingController(text: existing?['headName']?.toString() ?? '');
    final descCtrl = TextEditingController(text: existing?['description']?.toString() ?? '');
    bool saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          bottom: true,
          child: Container(
            padding: EdgeInsets.fromLTRB(18, 16, 18, MediaQuery.of(ctx).viewInsets.bottom + 18),
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    isEdit ? 'Edit Department' : 'Create Department',
                    style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy),
                  ),
                  const SizedBox(height: 14),
                  TextField(controller: nameCtrl, decoration: hrInputDecoration('Department Name *')),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: codeCtrl, decoration: hrInputDecoration('Code (e.g. SCI)'))),
                      const SizedBox(width: 10),
                      Expanded(child: TextField(controller: headCtrl, decoration: hrInputDecoration('HOD Name'))),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: descCtrl, maxLines: 2, decoration: hrInputDecoration('Description')),
                  const SizedBox(height: 16),
                  ElevatedButton.icon(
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
                              hrShowSnack(context, 'Department name is required', isError: true);
                              return;
                            }
                            setModalState(() => saving = true);
                            final payload = {
                              'name': nameCtrl.text.trim(),
                              'code': codeCtrl.text.trim().toUpperCase(),
                              'headName': headCtrl.text.trim(),
                              'description': descCtrl.text.trim(),
                            };
                            final res = isEdit
                                ? await ApiService.updateHrDepartment(existing['id'].toString(), payload)
                                : await ApiService.createHrDepartment(payload);
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, isEdit ? 'Department updated' : 'Department created');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                            }
                          },
                    icon: const Icon(Icons.save_rounded, size: 18),
                    label: Text(saving ? 'Saving...' : 'Save Department', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    nameCtrl.dispose();
    codeCtrl.dispose();
    headCtrl.dispose();
    descCtrl.dispose();
  }

  Future<void> _openDesignationModal() async {
    final nameCtrl = TextEditingController();
    final levelCtrl = TextEditingController(text: '5');
    String category = 'TEACHING';
    bool saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          bottom: true,
          child: Container(
            padding: EdgeInsets.fromLTRB(18, 16, 18, MediaQuery.of(ctx).viewInsets.bottom + 18),
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Add Designation',
                    style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy),
                  ),
                  const SizedBox(height: 14),
                  TextField(controller: nameCtrl, decoration: hrInputDecoration('Designation Name *', hint: 'e.g. Senior PGT Mathematics')),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        flex: 2,
                        child: DropdownButtonFormField<String>(
                          value: category,
                          decoration: hrInputDecoration('Category'),
                          items: const [
                            DropdownMenuItem(value: 'TEACHING', child: Text('Teaching')),
                            DropdownMenuItem(value: 'ADMIN', child: Text('Admin')),
                            DropdownMenuItem(value: 'NON_TEACHING', child: Text('Non-Teaching')),
                            DropdownMenuItem(value: 'SUPPORT', child: Text('Support')),
                            DropdownMenuItem(value: 'TRANSPORT', child: Text('Transport')),
                          ],
                          onChanged: (v) => setModalState(() => category = v ?? 'TEACHING'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: TextField(
                          controller: levelCtrl,
                          keyboardType: TextInputType.number,
                          decoration: hrInputDecoration('Order'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  ElevatedButton.icon(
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
                              hrShowSnack(context, 'Designation name is required', isError: true);
                              return;
                            }
                            setModalState(() => saving = true);
                            final res = await ApiService.createHrDesignation({
                              'name': nameCtrl.text.trim(),
                              'category': category,
                              'levelOrder': int.tryParse(levelCtrl.text.trim()) ?? 5,
                            });
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Designation created');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                            }
                          },
                    icon: const Icon(Icons.add_task_rounded, size: 18),
                    label: Text(saving ? 'Saving...' : 'Save Designation', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    nameCtrl.dispose();
    levelCtrl.dispose();
  }

  Future<void> _openDocumentModal() async {
    Map<String, dynamic>? selectedStaff;
    if (_selectedDocStaffId != 'ALL') {
      for (final s in _staff) {
        if (s is Map && s['id']?.toString() == _selectedDocStaffId) {
          selectedStaff = Map<String, dynamic>.from(s);
          break;
        }
      }
    }
    String docType = 'AADHAAR';
    final docNumCtrl = TextEditingController();
    final docTitleCtrl = TextEditingController();
    final fileUrlCtrl = TextEditingController();
    final remarksCtrl = TextEditingController();
    bool uploading = false;
    bool saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          bottom: true,
          child: Container(
            height: MediaQuery.of(ctx).size.height * 0.82,
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
            ),
            child: Column(
              children: [
                const SizedBox(height: 10),
                Container(width: 44, height: 4, decoration: BoxDecoration(color: HrColors.border, borderRadius: BorderRadius.circular(4))),
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 12, 12, 8),
                  child: Row(
                    children: [
                      Text('Upload Staff Document', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                      const Spacer(),
                      IconButton(icon: const Icon(Icons.close_rounded), onPressed: () => Navigator.of(ctx).pop()),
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
                        InkWell(
                          onTap: () async {
                            final picked = await showHrStaffPickerSheet(ctx, staffList: _staff);
                            if (picked != null) {
                              setModalState(() => selectedStaff = picked);
                            }
                          },
                          borderRadius: BorderRadius.circular(14),
                          child: Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: HrColors.bg,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: HrColors.border),
                            ),
                            child: Row(
                              children: [
                                const Icon(Icons.person_search_rounded, color: HrColors.indigo),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    selectedStaff == null
                                        ? 'Select Staff Member *'
                                        : '${selectedStaff!['fullName']} (${selectedStaff!['employeeCode'] ?? ''})',
                                    style: GoogleFonts.plusJakartaSans(
                                      fontWeight: FontWeight.w600,
                                      color: selectedStaff == null ? HrColors.slate : HrColors.navy,
                                    ),
                                  ),
                                ),
                                const Icon(Icons.keyboard_arrow_down_rounded, color: HrColors.slate),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        DropdownButtonFormField<String>(
                          value: docType,
                          decoration: hrInputDecoration('Document Type'),
                          items: const [
                            DropdownMenuItem(value: 'AADHAAR', child: Text('Aadhaar Card')),
                            DropdownMenuItem(value: 'PAN', child: Text('PAN Card')),
                            DropdownMenuItem(value: 'DEGREE', child: Text('Degree / Qualification')),
                            DropdownMenuItem(value: 'APPOINTMENT', child: Text('Appointment Letter')),
                            DropdownMenuItem(value: 'EXPERIENCE', child: Text('Experience Letter')),
                            DropdownMenuItem(value: 'RESUME', child: Text('Resume / CV')),
                            DropdownMenuItem(value: 'OTHER', child: Text('Other Document')),
                          ],
                          onChanged: (v) => setModalState(() => docType = v ?? 'AADHAAR'),
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(child: TextField(controller: docTitleCtrl, decoration: hrInputDecoration('Document Title'))),
                            const SizedBox(width: 10),
                            Expanded(child: TextField(controller: docNumCtrl, decoration: hrInputDecoration('Doc Number / ID'))),
                          ],
                        ),
                        const SizedBox(height: 12),
                        OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 13),
                            foregroundColor: HrColors.indigo,
                            side: const BorderSide(color: HrColors.indigo),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          onPressed: uploading
                              ? null
                              : () async {
                                  final picker = ImagePicker();
                                  final picked = await picker.pickImage(source: ImageSource.gallery, imageQuality: 85);
                                  if (picked == null) return;
                                  setModalState(() => uploading = true);
                                  final bytes = await picked.readAsBytes();
                                  final upRes = await ApiService.uploadDocument(bytes, picked.name);
                                  if (!ctx.mounted) return;
                                  setModalState(() => uploading = false);
                                  if (upRes['success'] == true && upRes['url'] != null) {
                                    fileUrlCtrl.text = upRes['url'].toString();
                                    hrShowSnack(context, 'File uploaded! Ready to save.');
                                  } else {
                                    hrShowSnack(context, upRes['message']?.toString() ?? 'Upload failed', isError: true);
                                  }
                                },
                          icon: uploading
                              ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                              : const Icon(Icons.cloud_upload_outlined),
                          label: Text(
                            uploading ? 'Uploading Document...' : 'Pick Image from Gallery & Upload',
                            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: fileUrlCtrl,
                          decoration: hrInputDecoration('Document URL *', hint: 'Auto-filled on upload or paste link'),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: remarksCtrl,
                          maxLines: 2,
                          decoration: hrInputDecoration('Remarks (Optional)'),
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
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: HrColors.indigo,
                        foregroundColor: Colors.white,
                        minimumSize: const Size.fromHeight(48),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      onPressed: saving
                          ? null
                          : () async {
                              if (selectedStaff == null || fileUrlCtrl.text.trim().isEmpty) {
                                hrShowSnack(context, 'Please select staff and upload/enter document URL', isError: true);
                                return;
                              }
                              setModalState(() => saving = true);
                              final res = await ApiService.createHrDocument({
                                'staffType': selectedStaff!['staffType'] ?? 'TEACHER',
                                'staffId': selectedStaff!['id'].toString(),
                                'staffName': selectedStaff!['fullName'].toString(),
                                'docType': docType,
                                'docTitle': docTitleCtrl.text.trim().isEmpty ? docType : docTitleCtrl.text.trim(),
                                'docNumber': docNumCtrl.text.trim(),
                                'fileUrl': fileUrlCtrl.text.trim(),
                                'remarks': remarksCtrl.text.trim(),
                              });
                              if (!ctx.mounted) return;
                              setModalState(() => saving = false);
                              if (res['success'] == true) {
                                Navigator.of(ctx).pop();
                                hrShowSnack(context, 'Document saved to vault');
                                _loadDocumentsOnly();
                              } else {
                                hrShowSnack(context, res['message']?.toString() ?? 'Failed to save', isError: true);
                              }
                            },
                      icon: const Icon(Icons.save_rounded, size: 18),
                      label: Text(saving ? 'Saving...' : 'Save Document', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    docNumCtrl.dispose();
    docTitleCtrl.dispose();
    fileUrlCtrl.dispose();
    remarksCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HrColors.bg,
      appBar: HrAppBar(
        title: 'Depts & Docs Vault',
        subtitle: 'Organization Setup & Compliance',
        actions: [
          IconButton(icon: const Icon(Icons.refresh_rounded), onPressed: _loadAll),
        ],
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: Colors.white,
          indicatorWeight: 3,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          labelStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 12.5),
          tabs: [
            Tab(text: 'Depts (${_departments.length})'),
            Tab(text: 'Roles (${_designations.length})'),
            Tab(text: 'Docs (${_documents.length})'),
          ],
        ),
      ),
      floatingActionButton: SafeArea(
        bottom: true,
        child: FloatingActionButton.extended(
          backgroundColor: HrColors.indigo,
          foregroundColor: Colors.white,
          onPressed: () {
            if (_tabController.index == 0) {
              _openDepartmentModal();
            } else if (_tabController.index == 1) {
              _openDesignationModal();
            } else {
              _openDocumentModal();
            }
          },
          icon: const Icon(Icons.add_rounded),
          label: Text(
            _tabController.index == 0
                ? 'New Dept'
                : _tabController.index == 1
                    ? 'New Role'
                    : 'Upload Doc',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
          ),
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: HrColors.indigo))
          : TabBarView(
              controller: _tabController,
              children: [
                _buildDepartmentsTab(),
                _buildDesignationsTab(),
                _buildDocumentsTab(),
              ],
            ),
    );
  }

  Widget _buildDepartmentsTab() {
    if (_departments.isEmpty) {
      return const HrEmptyState(
        icon: Icons.apartment_rounded,
        title: 'No departments created',
        subtitle: 'Tap "New Dept" below to add departments like Science, Humanities, Admin, etc.',
      );
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        itemCount: _departments.length,
        itemBuilder: (_, i) {
          final d = Map<String, dynamic>.from(_departments[i] as Map);
          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: HrColors.border),
            ),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: HrColors.indigo.withOpacity(0.10),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.apartment_rounded, color: HrColors.indigo),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              (d['name'] ?? '').toString(),
                              style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15.5, color: HrColors.navy),
                            ),
                          ),
                          if ((d['code'] ?? '').toString().isNotEmpty)
                            HrStatusBadge(d['code'].toString(), color: HrColors.indigo),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        [
                          if ((d['headName'] ?? '').toString().isNotEmpty) 'HOD: ${d['headName']}',
                          if ((d['description'] ?? '').toString().isNotEmpty) d['description'].toString(),
                        ].join(' • '),
                        style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.edit_outlined, size: 20, color: HrColors.indigo),
                  onPressed: () => _openDepartmentModal(existing: d),
                ),
                IconButton(
                  icon: const Icon(Icons.delete_outline_rounded, size: 20, color: HrColors.rose),
                  onPressed: () async {
                    final ok = await hrConfirmDelete(
                      context,
                      title: 'Delete Department?',
                      message: 'Delete "${d['name']}"? Existing staff department text remains safe.',
                    );
                    if (!ok) return;
                    final res = await ApiService.deleteHrDepartment(d['id'].toString());
                    if (!mounted) return;
                    if (res['success'] == true) {
                      hrShowSnack(context, 'Department deleted');
                      _loadAll();
                    } else {
                      hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                    }
                  },
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildDesignationsTab() {
    if (_designations.isEmpty) {
      return const HrEmptyState(
        icon: Icons.work_outline_rounded,
        title: 'No designations created',
        subtitle: 'Tap "New Role" to define job titles like PGT, TGT, Accountant, Driver, etc.',
      );
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        itemCount: _designations.length,
        itemBuilder: (_, i) {
          final d = Map<String, dynamic>.from(_designations[i] as Map);
          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: HrColors.border),
            ),
            child: Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: HrColors.violet.withOpacity(0.10),
                    borderRadius: BorderRadius.circular(11),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    '#${d['levelOrder'] ?? 1}',
                    style: GoogleFonts.outfit(fontWeight: FontWeight.w800, color: HrColors.violet),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        (d['name'] ?? '').toString(),
                        style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy),
                      ),
                      const SizedBox(height: 4),
                      HrStatusBadge((d['category'] ?? 'TEACHING').toString()),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                  onPressed: () async {
                    final ok = await hrConfirmDelete(
                      context,
                      title: 'Delete Designation?',
                      message: 'Delete "${d['name']}"?',
                    );
                    if (!ok) return;
                    final res = await ApiService.deleteHrDesignation(d['id'].toString());
                    if (!mounted) return;
                    if (res['success'] == true) {
                      hrShowSnack(context, 'Designation deleted');
                      _loadAll();
                    } else {
                      hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                    }
                  },
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildDocumentsTab() {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: HrColors.border),
            ),
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                value: _selectedDocStaffId == 'ALL' ||
                        _staff.any((s) => s is Map && s['id']?.toString() == _selectedDocStaffId)
                    ? _selectedDocStaffId
                    : 'ALL',
                isExpanded: true,
                style: GoogleFonts.plusJakartaSans(fontSize: 13, fontWeight: FontWeight.w600, color: HrColors.navy),
                items: [
                  const DropdownMenuItem(value: 'ALL', child: Text('All Staff Documents')),
                  ..._staff.whereType<Map>().map(
                        (s) => DropdownMenuItem(
                          value: s['id'].toString(),
                          child: Text('${s['fullName']} (${s['employeeCode'] ?? ''})', overflow: TextOverflow.ellipsis),
                        ),
                      ),
                ],
                onChanged: (v) {
                  setState(() => _selectedDocStaffId = v ?? 'ALL');
                  _loadDocumentsOnly();
                },
              ),
            ),
          ),
        ),
        Expanded(
          child: _documents.isEmpty
              ? const HrEmptyState(
                  icon: Icons.folder_open_rounded,
                  title: 'No documents uploaded',
                  subtitle: 'Tap "Upload Doc" to store Aadhaar, PAN, Degree, or Appointment letters.',
                )
              : RefreshIndicator(
                  onRefresh: _loadDocumentsOnly,
                  child: ListView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
                    itemCount: _documents.length,
                    itemBuilder: (_, i) {
                      final doc = Map<String, dynamic>.from(_documents[i] as Map);
                      final verified = doc['isVerified'] == true;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: HrColors.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    (doc['staffName'] ?? 'Staff').toString(),
                                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy),
                                  ),
                                ),
                                InkWell(
                                  onTap: () async {
                                    final res = await ApiService.verifyHrDocument(doc['id'].toString(), !verified);
                                    if (!mounted) return;
                                    if (res['success'] == true) {
                                      hrShowSnack(context, !verified ? 'Document verified' : 'Verification removed');
                                      _loadDocumentsOnly();
                                    } else {
                                      hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                                    }
                                  },
                                  borderRadius: BorderRadius.circular(20),
                                  child: HrStatusBadge(
                                    verified ? 'VERIFIED ✓' : 'VERIFY NOW',
                                    color: verified ? HrColors.emerald : HrColors.amber,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Wrap(
                              spacing: 8,
                              runSpacing: 6,
                              children: [
                                HrStatusBadge((doc['docType'] ?? 'OTHER').toString(), color: HrColors.indigo),
                                if ((doc['docNumber'] ?? '').toString().isNotEmpty)
                                  Text(
                                    'No: ${doc['docNumber']}',
                                    style: GoogleFonts.plusJakartaSans(fontSize: 12, fontWeight: FontWeight.w600, color: HrColors.slate),
                                  ),
                                Text(
                                  hrShortDate(doc['uploadedAt']),
                                  style: GoogleFonts.plusJakartaSans(fontSize: 11.5, color: HrColors.slate),
                                ),
                              ],
                            ),
                            if ((doc['remarks'] ?? '').toString().isNotEmpty) ...[
                              const SizedBox(height: 6),
                              Text(
                                doc['remarks'].toString(),
                                style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate),
                              ),
                            ],
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                Expanded(
                                  child: OutlinedButton.icon(
                                    onPressed: () => hrLaunchUrl(context, doc['fileUrl']?.toString()),
                                    icon: const Icon(Icons.open_in_new_rounded, size: 16),
                                    label: Text('View Document', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 12)),
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: HrColors.indigo,
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                IconButton(
                                  icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                                  onPressed: () async {
                                    final ok = await hrConfirmDelete(
                                      context,
                                      title: 'Delete Document?',
                                      message: 'Delete ${doc['docType']} for ${doc['staffName']}?',
                                    );
                                    if (!ok) return;
                                    final res = await ApiService.deleteHrDocument(doc['id'].toString());
                                    if (!mounted) return;
                                    if (res['success'] == true) {
                                      hrShowSnack(context, 'Document deleted');
                                      _loadDocumentsOnly();
                                    } else {
                                      hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                                    }
                                  },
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
}
