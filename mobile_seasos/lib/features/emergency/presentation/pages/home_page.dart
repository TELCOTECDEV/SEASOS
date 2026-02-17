import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:geolocator/geolocator.dart';
import 'package:vibration/vibration.dart';
import 'package:audioplayers/audioplayers.dart';
import 'dart:convert';
import 'package:mobile_seasos/core/utils/dialog.dart';
import '../controller/emergency_controller.dart';
import 'package:mobile_seasos/features/emergency/presentation/pages/emergency_optional_details_page.dart';
import 'package:mobile_seasos/features/boat/presentation/pages/registration_form_page.dart';
import 'package:mobile_seasos/features/boat/presentation/pages/sea_access_requests_page.dart';
import 'package:mobile_seasos/services/language_service.dart';
import 'package:mobile_seasos/features/boat/presentation/controller/boat_controller.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:mobile_seasos/features/auth/presentation/controller/auth_controller.dart';
import 'package:mobile_seasos/features/boat/data/models/owner_boat_item.dart';
import 'package:mobile_seasos/features/boat/data/services/sea_access_service.dart';
import 'package:mobile_seasos/features/emergency/data/services/owner_position_request_service.dart';

class HomePage extends StatefulWidget {
  final EmergencyController controller;
  final BoatController controllerBoat;

  const HomePage({
    super.key,
    required this.controller,
    required this.controllerBoat,
  });

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  bool _isProcessing = false;
  bool _loadingBoatContext = false;
  bool _requestingSeaAccess = false;
  DateTime? _lastEmergencyCall;
  static const Duration _callCooldown = Duration(seconds: 15);
  final SeaAccessService _seaAccessService = SeaAccessService();
  final OwnerPositionRequestService _ownerPositionRequestService =
      OwnerPositionRequestService();
  List<OwnerBoatItem> _myBoats = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await _loadBoatsContext();
      await _startOwnerPositionRequestListener();
    });
  }

  @override
  void dispose() {
    _ownerPositionRequestService.stop();
    super.dispose();
  }

  Future<void> _loadBoatsContext() async {
    final auth = context.read<AuthController>();
    final token = auth.token;
    if (token == null || token.isEmpty) return;

    setState(() => _loadingBoatContext = true);
    try {
      final boats = await _seaAccessService.getMyBoats(token);
      if (!mounted) return;
      setState(() {
        _myBoats = boats;
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Erreur chargement sortie: $e')));
    } finally {
      if (mounted) setState(() => _loadingBoatContext = false);
    }
  }

  Future<void> _startOwnerPositionRequestListener() async {
    final auth = context.read<AuthController>();
    final token = auth.token;
    final role = auth.user?.role.toUpperCase();
    if (token == null || token.isEmpty || role != 'OWNER') return;

    await _ownerPositionRequestService.start(
      token: token,
      resolver: _resolveOwnerPositionPayload,
      onBoatStatusChanged: _handleBoatStatusChanged,
    );
  }

  Future<void> _handleBoatStatusChanged(OwnerBoatStatusEvent event) async {
    if (!mounted) return;

    final statusLabel = event.isActive ? 'active' : 'desactive';
    final boatRef =
        (event.boatName != null && event.boatName!.trim().isNotEmpty)
        ? event.boatName!.trim()
        : (event.serialNumber ?? 'bateau');
    final note = (event.note ?? '').trim();

    final message = note.isNotEmpty
        ? 'Statut du bateau "$boatRef": $statusLabel. Action: $note'
        : 'Statut du bateau "$boatRef" mis a jour: $statusLabel.';

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: event.isActive ? Colors.green : Colors.orange,
        action: SnackBarAction(
          label: 'Voir',
          textColor: Colors.white,
          onPressed: () {
            _openBoatSituationPage();
          },
        ),
      ),
    );

    await _loadBoatsContext();
  }

  Future<OwnerPositionPayload?> _resolveOwnerPositionPayload(
    String? note,
  ) async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      debugPrint('[HomePage] Owner position request skipped: GPS disabled');
      return null;
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }

    if (permission == LocationPermission.denied ||
        permission == LocationPermission.deniedForever) {
      debugPrint(
        '[HomePage] Owner position request skipped: permission denied',
      );
      return null;
    }

    Position position;
    try {
      position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
        ),
      ).timeout(const Duration(seconds: 12));
    } catch (_) {
      final last = await Geolocator.getLastKnownPosition();
      if (last == null) {
        debugPrint('[HomePage] Owner position request skipped: no position');
        return null;
      }
      position = last;
    }

    final safeAccuracy = position.accuracy.isFinite ? position.accuracy : null;
    final safeSpeed = position.speed.isFinite && position.speed >= 0
        ? position.speed
        : null;

    if (note != null && note.trim().isNotEmpty) {
      debugPrint('[HomePage] Owner position request note: ${note.trim()}');
    }

    return OwnerPositionPayload(
      latitude: position.latitude,
      longitude: position.longitude,
      accuracy: safeAccuracy,
      speed: safeSpeed,
      source: 'mobile_seasos',
    );
  }

  /// Verifier les permissions GPS
  Future<bool> _checkGpsPermission() async {
    final lang = context.read<LanguageService>();

    bool serviceEnabled = await Geolocator.isLocationServiceEnabled();

    if (!serviceEnabled) {
      if (!mounted) return false;
      await showAlert(
        context,
        lang.get('gps_desactive'),
        lang.get('veuillez_activer_gps'),
      );

      await Future.delayed(const Duration(milliseconds: 800));
      if (!mounted) return false;
      serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) return false;
    }

    LocationPermission permission = await Geolocator.checkPermission();

    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }

    if (permission == LocationPermission.denied ||
        permission == LocationPermission.deniedForever) {
      if (!mounted) return false;
      await showAlert(
        context,
        lang.get('permission_refusee'),
        lang.get('localisation_obligatoire'),
      );
      return false;
    }

    return true;
  }

  void _playEmergencyFeedback() async {
    try {
      if (await Vibration.hasVibrator()) {
        Vibration.vibrate(duration: 500, amplitude: 120);
      }

      try {
        final player = AudioPlayer();
        await player.play(AssetSource('sound/alert.mp3'));
      } catch (e) {
        debugPrint('Erreur audio: $e');
      }
    } catch (e) {
      debugPrint('Erreur vibration: $e');
    }
  }

  String? _normalizeUserPhone(String? rawPhone) {
    final digits = (rawPhone ?? '').replaceAll(RegExp(r'\D'), '');
    if (digits.length >= 8) {
      return digits.substring(digits.length - 8);
    }
    return null;
  }

  String _extractEmergencyId(String value) {
    final trimmed = value.trim();
    if (!trimmed.startsWith('{')) return trimmed;

    try {
      final parsed = jsonDecode(trimmed);
      if (parsed is Map<String, dynamic>) {
        final id = parsed['_id'] ?? parsed['id'] ?? parsed['urgenceId'];
        if (id != null) return id.toString();
      }
    } catch (_) {
      // Keep raw value when server doesn't return JSON.
    }
    return trimmed;
  }

  Future<bool> _confirmEmergencyCreation({required String phone}) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: const Text('Confirmation'),
        content: Text(
          'Voulez-vous envoyer maintenant une alerte d urgence maritime ?\n\nContact: +216 $phone',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            child: const Text(
              'Confirmer',
              style: TextStyle(color: Colors.white),
            ),
          ),
        ],
      ),
    );

    return confirmed == true;
  }

  /// ðŸš¨ ALERTE D'URGENCE
  Future<void> handleHelp() async {
    if (_isProcessing) return;
    final auth = context.read<AuthController>();
    final emergencyController = context.read<EmergencyController>();
    final userPhone = _normalizeUserPhone(auth.user?.phone);
    if (userPhone == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Numero de telephone utilisateur introuvable.'),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    final confirmed = await _confirmEmergencyCreation(phone: userPhone);
    if (!mounted) return;
    if (!confirmed) return;

    setState(() => _isProcessing = true);

    try {
      final gpsOk = await _checkGpsPermission();
      if (!mounted) return;
      if (!gpsOk) return;

      _playEmergencyFeedback();

      final rawId = await widget.controller.trigger(
        phone: userPhone,
        type: 'OTHER',
      );
      final urgencyId = _extractEmergencyId(rawId);

      if (!mounted) return;
      await Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => EmergencyOptionalDetailsPage(
            urgencyId: urgencyId,
            controller: emergencyController,
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Echec envoi urgence: $e'),
          backgroundColor: Colors.red,
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isProcessing = false);
      }
    }
  }

  /// ðŸ“ž CONFIRMATION APPEL 193
  Future<void> _confirmCall193() async {
    final lang = context.read<LanguageService>();

    final confirmed = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        contentPadding: const EdgeInsets.all(24),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(
                color: Colors.red.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.phone, color: Colors.red, size: 32),
            ),
            const SizedBox(height: 16),
            Text(
              '194',
              style: const TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.bold,
                color: Colors.black87,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              lang.get('urgence_maritime_service'),
              style: TextStyle(fontSize: 14, color: Colors.grey[600]),
            ),
            const SizedBox(height: 20),
            Text(
              lang.get('confirmation_appel_193'),
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 15,
                height: 1.5,
                color: Colors.black87,
              ),
            ),
          ],
        ),
        actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(
              lang.get('annuler'),
              style: TextStyle(
                fontSize: 15,
                color: Colors.grey[600],
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(8),
              ),
            ),
            onPressed: () => Navigator.pop(context, true),
            child: Text(
              lang.get('appeler'),
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w600,
                fontSize: 15,
              ),
            ),
          ),
        ],
      ),
    );

    if (!mounted) return;
    if (confirmed == true) {
      await _secureCall193();
    }
  }

  /// ðŸ“ž APPEL 193
  Future<void> _secureCall193() async {
    final lang = context.read<LanguageService>();

    if (_isProcessing) return;

    if (_lastEmergencyCall != null) {
      final diff = DateTime.now().difference(_lastEmergencyCall!);
      if (diff < _callCooldown) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(lang.get('appel_deja_effectue')),
            backgroundColor: Colors.orange,
            duration: const Duration(seconds: 2),
          ),
        );
        return;
      }
    }

    setState(() => _isProcessing = true);

    try {
      _playEmergencyFeedback();

      final Uri phoneUri = Uri(scheme: 'tel', path: '194');

      if (await canLaunchUrl(phoneUri)) {
        _lastEmergencyCall = DateTime.now();
        debugPrint('ðŸ“ž AUDIT | CALL_194  | ${DateTime.now()}');

        await launchUrl(phoneUri, mode: LaunchMode.externalApplication);
      } else {
        throw Exception('Dialer indisponible');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('${lang.get('erreur_appel')} : $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isProcessing = false);
      }
    }
  }

  /// ðŸš¤ VERS ENREGISTREMENT BATEAU
  Future<void> moveToForm() async {
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => RegistrationFormPage(controller: widget.controllerBoat),
      ),
    );
  }

  List<OwnerBoatItem> get _approvedBoats => _myBoats
      .where((b) => b.seaAccessStatus.toUpperCase() == 'APPROVED')
      .toList();
  List<OwnerBoatItem> get _inactiveBoats =>
      _myBoats.where((b) => !b.isActive).toList();
  List<OwnerBoatItem> get _rejectedBoats => _myBoats
      .where((b) => b.seaAccessStatus.toUpperCase() == 'REJECTED')
      .toList();
  int get _boatsToFixCount => _inactiveBoats.length + _rejectedBoats.length;

  Future<void> _openBoatSituationPage() async {
    await Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const SeaAccessRequestsPage()),
    );
    if (!mounted) return;
    await _loadBoatsContext();
  }

  Future<void> _openGeneratePermitDialog() async {
    final auth = context.read<AuthController>();
    final token = auth.token;
    if (token == null || token.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Session invalide, reconnectez-vous.')),
      );
      return;
    }

    if (_approvedBoats.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Aucun bateau avec acces approuve.')),
      );
      return;
    }

    String selectedBoatId = _approvedBoats.first.id;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          title: const Text('Generer autorisation PDF'),
          content: DropdownButtonFormField<String>(
            initialValue: selectedBoatId,
            decoration: const InputDecoration(labelText: 'Bateau approuve'),
            items: _approvedBoats
                .map(
                  (b) => DropdownMenuItem(
                    value: b.id,
                    child: Text('${b.name} (${b.serialNumber})'),
                  ),
                )
                .toList(),
            onChanged: (value) {
              if (value == null) return;
              setDialogState(() => selectedBoatId = value);
            },
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Annuler'),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Generer'),
            ),
          ],
        ),
      ),
    );

    if (confirmed != true) return;
    setState(() => _requestingSeaAccess = true);
    try {
      await _seaAccessService.generateSeaAccessPermitPdf(
        token: token,
        boatId: selectedBoatId,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('PDF d autorisation genere avec succes.')),
      );
      await _loadBoatsContext();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Echec generation PDF: $e')));
    } finally {
      if (mounted) setState(() => _requestingSeaAccess = false);
    }
  }

  Widget _buildBoatSituationSummary(LanguageService lang) {
    final activeCount = _myBoats.where((b) => b.isActive).length;
    final pendingCount = _myBoats
        .where((b) => b.seaAccessStatus.toUpperCase() == 'PENDING')
        .length;
    final rejectedCount = _rejectedBoats.length;
    final totalCount = _myBoats.length;

    final statusColor = _boatsToFixCount > 0
        ? const Color(0xFFFFB74D)
        : const Color(0xFF7ED957);
    final statusLabel = _boatsToFixCount > 0
        ? lang.pick(
            fr: 'Situation a regler: $_boatsToFixCount bateau(x)',
            ar: 'وضعية تحتاج معالجة: $_boatsToFixCount قارب',
          )
        : lang.pick(
            fr: 'Situation stable: aucun blocage critique',
            ar: 'الوضعية مستقرة: لا توجد عوائق',
          );

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withValues(alpha: 0.28)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            statusLabel,
            style: TextStyle(
              color: statusColor,
              fontWeight: FontWeight.w700,
              fontSize: 13,
            ),
          ),
          const SizedBox(height: 6),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _buildBoatMetric(
                label: lang.pick(fr: 'Total', ar: 'المجموع'),
                value: totalCount,
              ),
              _buildBoatMetric(
                label: lang.pick(fr: 'Actifs', ar: 'نشط'),
                value: activeCount,
              ),
              _buildBoatMetric(
                label: lang.pick(fr: 'En attente', ar: 'قيد الانتظار'),
                value: pendingCount,
              ),
              _buildBoatMetric(
                label: lang.pick(fr: 'Rejetes', ar: 'مرفوض'),
                value: rejectedCount,
              ),
            ],
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final lang = context.watch<LanguageService>();
    final auth = context.watch<AuthController>();
    final user = auth.user;
    final userName = (user?.fullname ?? '').trim();
    final welcomeLabel = lang.pick(fr: 'Bienvenue', ar: 'مرحبا');
    final subtitle = lang.pick(
      fr: 'Centre de commande personnel',
      ar: 'مركز القيادة الشخصي',
    );

    return Scaffold(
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
          SafeArea(
            child: RefreshIndicator(
              color: const Color(0xFF1C3D5A),
              onRefresh: _loadBoatsContext,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 28),
                physics: const BouncingScrollPhysics(
                  parent: AlwaysScrollableScrollPhysics(),
                ),
                children: [
                  _buildTopBar(context, lang, subtitle),
                  const SizedBox(height: 14),
                  Hero(
                    tag: 'seasos_logo',
                    child: Image.asset(
                      'assets/logo.png',
                      height: 72,
                      width: 72,
                    ),
                  ),
                  const SizedBox(height: 12),
                  _buildWelcomeCard(
                    welcomeLabel: welcomeLabel,
                    userName: userName.isEmpty
                        ? lang.pick(fr: 'Utilisateur', ar: 'المستخدم')
                        : userName,
                    cin: user?.identityNumber,
                    phone: _normalizeUserPhone(user?.phone),
                  ),
                  const SizedBox(height: 12),
                  _buildBoatSituationSummary(lang),
                  const SizedBox(height: 18),
                  _buildSectionTitle(
                    lang.pick(fr: 'Actions urgentes', ar: 'إجراءات عاجلة'),
                  ),
                  const SizedBox(height: 10),
                  _buildActionTile(
                    icon: Icons.warning_amber_rounded,
                    title: lang.get('alerte_urgence'),
                    subtitle: lang.pick(
                      fr: 'Creation immediate de l urgence',
                      ar: 'إنشاء حالة طوارئ فورية',
                    ),
                    color: const Color(0xFFD32F2F),
                    onTap: _isProcessing ? null : () => handleHelp(),
                    busy: _isProcessing,
                  ),
                  const SizedBox(height: 10),
                  _build193Button(context, lang),
                  const SizedBox(height: 18),
                  _buildSectionTitle(
                    lang.pick(fr: 'Gestion bateau', ar: 'إدارة القارب'),
                  ),
                  const SizedBox(height: 10),
                  _buildActionTile(
                    icon: Icons.directions_boat_filled,
                    title: lang.pick(
                      fr: 'Mes bateaux et situation',
                      ar: 'قواربي والوضعية',
                    ),
                    subtitle: lang.pick(
                      fr: 'Voir blocages, corrections et acces mer',
                      ar: 'عرض التعطيلات والتوضيحات والخروج للبحر',
                    ),
                    color: const Color(0xFFFF9800),
                    onTap: _requestingSeaAccess || _loadingBoatContext
                        ? null
                        : _openBoatSituationPage,
                  ),
                  const SizedBox(height: 10),
                  if (_approvedBoats.isNotEmpty) ...[
                    _buildActionTile(
                      icon: Icons.picture_as_pdf,
                      title: lang.get('generate_permit_pdf'),
                      subtitle: lang.pick(
                        fr: 'Exporter la derniere autorisation en PDF',
                        ar: 'تصدير آخر ترخيص بصيغة PDF',
                      ),
                      color: const Color(0xFF00897B),
                      onTap: _requestingSeaAccess || _loadingBoatContext
                          ? null
                          : () => _openGeneratePermitDialog(),
                      busy: _requestingSeaAccess,
                    ),
                    const SizedBox(height: 10),
                  ],
                  _buildActionTile(
                    icon: Icons.add_circle_outline,
                    title: lang.get('register_boat_cta'),
                    subtitle: lang.pick(
                      fr: 'Ajouter ou corriger les informations d un bateau',
                      ar: 'إضافة أو تعديل بيانات القارب',
                    ),
                    color: const Color(0xFF0288D1),
                    onTap: () => moveToForm(),
                  ),
                  const SizedBox(height: 18),
                  _buildFooterInfo(lang),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildWelcomeCard({
    required String welcomeLabel,
    required String userName,
    String? cin,
    String? phone,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.25),
          width: 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '$welcomeLabel,',
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.85),
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            userName,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 20,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (cin != null && cin.trim().isNotEmpty)
                _buildIdentityChip(
                  icon: Icons.badge_outlined,
                  text: 'CIN: $cin',
                ),
              if (phone != null && phone.trim().isNotEmpty)
                _buildIdentityChip(
                  icon: Icons.phone_outlined,
                  text: '+216 $phone',
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildIdentityChip({required IconData icon, required String text}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(30),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: Colors.white),
          const SizedBox(width: 6),
          Text(
            text,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Text(
        title,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 15,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.2,
        ),
      ),
    );
  }

  Widget _buildTopBar(
    BuildContext context,
    LanguageService lang,
    String subtitle,
  ) {
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'SeaSOS',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.5,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.80),
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
        IconButton(
          tooltip: lang.pick(fr: 'Rafraichir', ar: 'تحديث'),
          onPressed: _loadingBoatContext ? null : _loadBoatsContext,
          icon: _loadingBoatContext
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: Colors.white,
                  ),
                )
              : const Icon(Icons.refresh, color: Colors.white),
        ),
        IconButton(
          tooltip: lang.pick(fr: 'Deconnexion', ar: 'تسجيل الخروج'),
          onPressed: () {
            _ownerPositionRequestService.stop();
            context.read<AuthController>().logout();
          },
          icon: const Icon(Icons.logout, color: Colors.white),
        ),
      ],
    );
  }

  Widget _buildActionTile({
    required IconData icon,
    required String title,
    required String subtitle,
    required Color color,
    required VoidCallback? onTap,
    bool busy = false,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: AnimatedOpacity(
          duration: const Duration(milliseconds: 200),
          opacity: onTap == null ? 0.55 : 1,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              color: Colors.white.withValues(alpha: 0.11),
              border: Border.all(color: Colors.white.withValues(alpha: 0.26)),
            ),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.18),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(icon, color: color),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                          fontSize: 14,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.78),
                          fontSize: 12,
                          height: 1.25,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                busy
                    ? SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: color,
                        ),
                      )
                    : Icon(Icons.chevron_right, color: color, size: 24),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildBoatMetric({required String label, required int value}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        '$label: $value',
        style: TextStyle(
          color: Colors.white.withValues(alpha: 0.90),
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  Widget _buildFooterInfo(LanguageService lang) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.20),
          width: 1,
        ),
      ),
      child: Row(
        children: [
          const Icon(Icons.shield_outlined, color: Colors.white, size: 22),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'SeaSOS v1.0',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  lang.get('systeme_alerte'),
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.72),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _build193Button(BuildContext context, LanguageService lang) {
    return _buildActionTile(
      icon: Icons.call,
      title: '194',
      subtitle: lang.get('appel_urgence'),
      color: const Color(0xFFC62828),
      onTap: _isProcessing ? null : () => _confirmCall193(),
      busy: _isProcessing,
    );
  }
}
