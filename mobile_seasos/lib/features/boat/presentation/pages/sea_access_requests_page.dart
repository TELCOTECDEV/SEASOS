import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:mobile_seasos/features/auth/presentation/controller/auth_controller.dart';
import 'package:mobile_seasos/features/boat/data/models/owner_boat_item.dart';
import 'package:mobile_seasos/features/boat/data/services/sea_access_service.dart';

class SeaAccessRequestsPage extends StatefulWidget {
  const SeaAccessRequestsPage({super.key});

  @override
  State<SeaAccessRequestsPage> createState() => _SeaAccessRequestsPageState();
}

class _SeaAccessRequestsPageState extends State<SeaAccessRequestsPage> {
  final SeaAccessService _service = SeaAccessService();
  final _formKey = GlobalKey<FormState>();
  final _passengersCtrl = TextEditingController();
  final _daysCtrl = TextEditingController();
  final _noteCtrl = TextEditingController();

  static const List<String> _tunisianPorts = [
    'Port de Bizerte',
    'Port de Tunis - La Goulette',
    'Port de Kélibia',
    'Port de Sousse',
    'Port de Monastir',
    'Port de Mahdia',
    'Port de Sfax',
    'Port de Gabès',
    'Port de Zarzis',
    'Port de Djerba - Houmt Souk',
  ];
  static const List<String> _boatTypes = [
    'sailboat',
    'motorboat',
    'yacht',
    'fishing boat',
    'other',
  ];

  bool _loading = false;
  bool _submitting = false;
  List<OwnerBoatItem> _boats = [];
  String? _selectedBoatId;
  String _selectedPort = _tunisianPorts.first;
  DateTime? _departureTime;

  List<OwnerBoatItem> get _approved => _boats
      .where((b) => b.seaAccessStatus.toUpperCase() == 'APPROVED')
      .toList();
  List<OwnerBoatItem> get _pending => _boats
      .where((b) => b.seaAccessStatus.toUpperCase() == 'PENDING')
      .toList();
  List<OwnerBoatItem> get _rejected => _boats
      .where((b) => b.seaAccessStatus.toUpperCase() == 'REJECTED')
      .toList();
  List<OwnerBoatItem> get _inactive =>
      _boats.where((b) => b.isActive == false).toList();
  List<OwnerBoatItem> get _requestable =>
      _boats.where((b) => b.canRequestSeaAccess).toList();

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = context.read<AuthController>();
    final token = auth.token;
    if (token == null || token.isEmpty) return;

    setState(() => _loading = true);
    try {
      final boats = await _service.getMyBoats(token);
      if (!mounted) return;
      setState(() {
        _boats = boats;
        final preferred = _requestable.isNotEmpty
            ? _requestable.first
            : (boats.isNotEmpty ? boats.first : null);
        _selectedBoatId = preferred?.id;
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Erreur chargement demandes: $e')));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _pickDepartureDateTime() async {
    final now = DateTime.now();
    final date = await showDatePicker(
      context: context,
      initialDate: now,
      firstDate: now.subtract(const Duration(days: 1)),
      lastDate: now.add(const Duration(days: 365)),
    );
    if (date == null) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(now),
    );
    if (time == null) return;
    setState(() {
      _departureTime = DateTime(
        date.year,
        date.month,
        date.day,
        time.hour,
        time.minute,
      );
    });
  }

  Future<void> _submitRequest() async {
    final auth = context.read<AuthController>();
    final token = auth.token;
    if (token == null || token.isEmpty) return;
    if (_selectedBoatId == null) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Selectionnez un bateau.')));
      return;
    }
    final selectedBoat = _boats.cast<OwnerBoatItem?>().firstWhere(
      (b) => b?.id == _selectedBoatId,
      orElse: () => null,
    );
    if (selectedBoat == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Bateau introuvable. Rafraichissez la page.'),
        ),
      );
      return;
    }
    if (!selectedBoat.canRequestSeaAccess) {
      final reason =
          selectedBoat.requestBlockReason ??
          (!selectedBoat.isActive
              ? 'Bateau non actif. Validation admin requise.'
              : 'Demande deja en attente pour ce bateau.');
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(reason)));
      return;
    }
    if (!_formKey.currentState!.validate()) return;

    setState(() => _submitting = true);
    try {
      await _service.requestSeaAccess(
        token: token,
        boatId: _selectedBoatId!,
        departurePort: _selectedPort,
        departureTime: _departureTime!,
        passengerCount: int.parse(_passengersCtrl.text.trim()),
        estimatedDaysAtSea: int.parse(_daysCtrl.text.trim()),
        note: _noteCtrl.text.trim(),
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Demande envoyee a la police maritime.')),
      );
      _passengersCtrl.clear();
      _daysCtrl.clear();
      _noteCtrl.clear();
      _departureTime = null;
      await _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Echec demande: $e')));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _generatePdf(String boatId) async {
    final auth = context.read<AuthController>();
    final token = auth.token;
    if (token == null || token.isEmpty) return;

    setState(() => _submitting = true);
    try {
      await _service.generateSeaAccessPermitPdf(token: token, boatId: boatId);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('PDF d autorisation genere.')),
      );
      await _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Echec generation PDF: $e')));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _openCorrectionDialog(OwnerBoatItem boat) async {
    final auth = context.read<AuthController>();
    final token = auth.token;
    if (token == null || token.isEmpty) return;

    final noteCtrl = TextEditingController();
    final nameCtrl = TextEditingController(text: boat.name);
    final phoneCtrl = TextEditingController(text: boat.ownerPhone ?? '');
    String? selectedType = _boatTypes.contains(boat.type) ? boat.type : null;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              title: const Text('Demande de clarification'),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Bateau: ${boat.name} (${boat.serialNumber})',
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: noteCtrl,
                      maxLines: 3,
                      decoration: const InputDecoration(
                        labelText: 'Note de clarification (obligatoire)',
                        hintText: 'Expliquez les corrections a effectuer',
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: nameCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Nom bateau corrige (optionnel)',
                      ),
                    ),
                    const SizedBox(height: 10),
                    DropdownButtonFormField<String>(
                      value: selectedType,
                      decoration: const InputDecoration(
                        labelText: 'Type corrige (optionnel)',
                      ),
                      items: _boatTypes
                          .map(
                            (type) => DropdownMenuItem(
                              value: type,
                              child: Text(type),
                            ),
                          )
                          .toList(),
                      onChanged: (value) {
                        setDialogState(() => selectedType = value);
                      },
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: phoneCtrl,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(
                        labelText: 'Telephone corrige (optionnel)',
                      ),
                    ),
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(dialogContext, false),
                  child: const Text('Annuler'),
                ),
                ElevatedButton(
                  onPressed: () {
                    if (noteCtrl.text.trim().isEmpty) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'La note de clarification est obligatoire.',
                          ),
                        ),
                      );
                      return;
                    }
                    Navigator.pop(dialogContext, true);
                  },
                  child: const Text('Envoyer'),
                ),
              ],
            );
          },
        );
      },
    );

    if (confirmed != true) return;

    setState(() => _submitting = true);
    try {
      await _service.requestBoatCorrection(
        token: token,
        boatId: boat.id,
        note: noteCtrl.text.trim(),
        correctedName: nameCtrl.text.trim(),
        correctedType: selectedType,
        correctedOwnerPhone: phoneCtrl.text.trim(),
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Demande envoyee. En attente de revue admin.'),
        ),
      );
      await _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Echec demande clarification: $e')),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
      noteCtrl.dispose();
      nameCtrl.dispose();
      phoneCtrl.dispose();
    }
  }

  @override
  void dispose() {
    _passengersCtrl.dispose();
    _daysCtrl.dispose();
    _noteCtrl.dispose();
    super.dispose();
  }

  InputDecoration _inputDecoration(String label, {String? hint}) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      filled: true,
      fillColor: Colors.white.withOpacity(0.08),
      labelStyle: const TextStyle(color: Colors.white),
      hintStyle: TextStyle(color: Colors.white.withOpacity(0.7)),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: BorderSide(color: Colors.white.withOpacity(0.35)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: Colors.white, width: 1.2),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: Colors.redAccent),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: Colors.redAccent),
      ),
    );
  }

  Widget _glassCard({required Widget child, EdgeInsetsGeometry? padding}) {
    return Container(
      padding: padding ?? const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.10),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withOpacity(0.22)),
      ),
      child: child,
    );
  }

  Widget _statusSection(
    String title,
    Color color,
    List<OwnerBoatItem> boats, {
    bool allowPdf = false,
    bool allowCorrection = false,
  }) {
    if (boats.isEmpty) return const SizedBox.shrink();
    return _glassCard(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.assignment_turned_in, color: color),
              const SizedBox(width: 8),
              Text(
                title,
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: color,
                  fontSize: 15,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          ...boats.map(
            (b) => Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.08),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: color.withOpacity(0.55)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${b.name} (${b.serialNumber})',
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Statut bateau: ${b.isActive ? "ACTIF" : "INACTIF"}',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.9),
                      fontSize: 12,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Clarification owner: ${b.ownerCorrectionStatus}',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.9),
                      fontSize: 12,
                    ),
                  ),
                  if ((b.adminDeactivationNote ?? '').trim().isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text(
                      'Motif admin: ${b.adminDeactivationNote}',
                      style: const TextStyle(color: Colors.amberAccent),
                    ),
                  ],
                  if ((b.ownerCorrectionNote ?? '').trim().isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text(
                      'Votre note: ${b.ownerCorrectionNote}',
                      style: const TextStyle(color: Colors.lightBlueAccent),
                    ),
                  ],
                  const SizedBox(height: 6),
                  Text(
                    'Port: ${b.seaAccessDeparturePort ?? "N/A"}',
                    style: const TextStyle(color: Colors.white),
                  ),
                  Text(
                    'Depart: ${b.seaAccessDepartureTime?.toLocal().toString() ?? "N/A"}',
                    style: const TextStyle(color: Colors.white),
                  ),
                  Text(
                    'Personnes: ${b.seaAccessPassengerCount ?? "N/A"}',
                    style: const TextStyle(color: Colors.white),
                  ),
                  Text(
                    'Jours: ${b.seaAccessEstimatedDays ?? "N/A"}',
                    style: const TextStyle(color: Colors.white),
                  ),
                  if (allowPdf) ...[
                    const SizedBox(height: 8),
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.teal.shade600,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: _submitting ? null : () => _generatePdf(b.id),
                      icon: const Icon(Icons.picture_as_pdf),
                      label: const Text('Generer PDF'),
                    ),
                  ],
                  if (allowCorrection) ...[
                    const SizedBox(height: 8),
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.orange.shade700,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: _submitting
                          ? null
                          : () => _openCorrectionDialog(b),
                      icon: const Icon(Icons.edit_note),
                      label: const Text('Demander clarification'),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Demandes acces mer',
          style: TextStyle(color: Colors.black87, fontWeight: FontWeight.w700),
        ),
        iconTheme: const IconThemeData(color: Colors.black87),
        backgroundColor: Colors.white,
        elevation: 1,
      ),
      body: Stack(
        children: [
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: isDark
                      ? const [Color(0xFF0D1B2A), Color(0xFF1B263B)]
                      : const [Color(0xFF56CCF2), Color(0xFF1C3D5A)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
            ),
          ),
          _loading
              ? const Center(child: CircularProgressIndicator())
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      _glassCard(
                        child: Form(
                          key: _formKey,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Nouvelle demande',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  color: Colors.white,
                                  fontSize: 16,
                                ),
                              ),
                              const SizedBox(height: 10),
                              DropdownButtonFormField<String>(
                                dropdownColor: const Color(0xFF1C3D5A),
                                style: const TextStyle(color: Colors.white),
                                value: _selectedBoatId,
                                decoration: _inputDecoration('Bateau'),
                                items: _boats
                                    .map(
                                      (b) => DropdownMenuItem(
                                        enabled: b.canRequestSeaAccess,
                                        value: b.id,
                                        child: Text(
                                          '${b.name} (${b.serialNumber})'
                                          '${b.canRequestSeaAccess ? "" : " - BLOQUE"}',
                                        ),
                                      ),
                                    )
                                    .toList(),
                                onChanged: (v) =>
                                    setState(() => _selectedBoatId = v),
                              ),
                              if (_selectedBoatId != null)
                                Padding(
                                  padding: const EdgeInsets.only(top: 8.0),
                                  child: Builder(
                                    builder: (_) {
                                      final selected = _boats
                                          .cast<OwnerBoatItem?>()
                                          .firstWhere(
                                            (b) => b?.id == _selectedBoatId,
                                            orElse: () => null,
                                          );
                                      if (selected == null ||
                                          selected.canRequestSeaAccess) {
                                        return const SizedBox.shrink();
                                      }
                                      return Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            selected.requestBlockReason ??
                                                'Demande non autorisee pour ce bateau actuellement.',
                                            style: const TextStyle(
                                              color: Colors.amberAccent,
                                              fontSize: 12,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                          const SizedBox(height: 8),
                                          OutlinedButton.icon(
                                            style: OutlinedButton.styleFrom(
                                              foregroundColor:
                                                  Colors.orangeAccent,
                                              side: const BorderSide(
                                                color: Colors.orangeAccent,
                                              ),
                                            ),
                                            onPressed: _submitting
                                                ? null
                                                : () => _openCorrectionDialog(
                                                    selected,
                                                  ),
                                            icon: const Icon(Icons.edit_note),
                                            label: const Text(
                                              'Demander clarification',
                                            ),
                                          ),
                                        ],
                                      );
                                    },
                                  ),
                                ),
                              const SizedBox(height: 10),
                              DropdownButtonFormField<String>(
                                dropdownColor: const Color(0xFF1C3D5A),
                                style: const TextStyle(color: Colors.white),
                                value: _selectedPort,
                                decoration: _inputDecoration('Port de depart'),
                                items: _tunisianPorts
                                    .map(
                                      (p) => DropdownMenuItem(
                                        value: p,
                                        child: Text(p),
                                      ),
                                    )
                                    .toList(),
                                onChanged: (v) {
                                  if (v != null)
                                    setState(() => _selectedPort = v);
                                },
                              ),
                              const SizedBox(height: 10),
                              TextFormField(
                                readOnly: true,
                                style: const TextStyle(color: Colors.white),
                                decoration: _inputDecoration(
                                  'Heure de depart',
                                  hint: _departureTime == null
                                      ? 'Choisir date et heure'
                                      : _departureTime!.toLocal().toString(),
                                ),
                                validator: (_) => _departureTime == null
                                    ? 'Heure requise'
                                    : null,
                                onTap: _pickDepartureDateTime,
                              ),
                              const SizedBox(height: 10),
                              TextFormField(
                                controller: _passengersCtrl,
                                style: const TextStyle(color: Colors.white),
                                keyboardType: TextInputType.number,
                                decoration: _inputDecoration(
                                  'Nombre de personnes',
                                ),
                                validator: (v) {
                                  final n = int.tryParse((v ?? '').trim());
                                  if (n == null || n < 0)
                                    return 'Valeur invalide';
                                  return null;
                                },
                              ),
                              const SizedBox(height: 10),
                              TextFormField(
                                controller: _daysCtrl,
                                style: const TextStyle(color: Colors.white),
                                keyboardType: TextInputType.number,
                                decoration: _inputDecoration(
                                  'Nombre de jours estime',
                                ),
                                validator: (v) {
                                  final n = int.tryParse((v ?? '').trim());
                                  if (n == null || n <= 0)
                                    return 'Valeur invalide';
                                  return null;
                                },
                              ),
                              const SizedBox(height: 10),
                              TextField(
                                controller: _noteCtrl,
                                style: const TextStyle(color: Colors.white),
                                maxLines: 2,
                                decoration: _inputDecoration(
                                  'Note (optionnel)',
                                ),
                              ),
                              const SizedBox(height: 12),
                              SizedBox(
                                width: double.infinity,
                                child: ElevatedButton(
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: Colors.indigo,
                                    foregroundColor: Colors.white,
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 12,
                                    ),
                                  ),
                                  onPressed: _submitting
                                      ? null
                                      : _submitRequest,
                                  child: Text(
                                    _submitting
                                        ? 'Envoi...'
                                        : 'Envoyer la demande',
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      _statusSection(
                        'Demandes en cours',
                        Colors.amber.shade300,
                        _pending,
                      ),
                      const SizedBox(height: 12),
                      _statusSection(
                        'Bateaux inactifs (action requise)',
                        Colors.orangeAccent,
                        _inactive,
                        allowCorrection: true,
                      ),
                      const SizedBox(height: 12),
                      _statusSection(
                        'Demandes approuvees',
                        Colors.lightGreenAccent,
                        _approved,
                        allowPdf: true,
                      ),
                      const SizedBox(height: 12),
                      _statusSection(
                        'Demandes rejetees',
                        Colors.redAccent.shade100,
                        _rejected,
                      ),
                    ],
                  ),
                ),
        ],
      ),
    );
  }
}
