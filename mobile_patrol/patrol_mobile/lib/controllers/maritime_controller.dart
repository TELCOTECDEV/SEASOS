import 'dart:async';

import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';

import '../core/background/patrol_background_worker.dart';
import '../core/network/api_exception.dart';
import '../models/emergency_alert.dart';
import '../models/emergency_status.dart';
import '../models/inspector.dart';
import '../services/auth_service.dart';
import '../services/emergency_service.dart';

class MaritimeController extends ChangeNotifier {
  MaritimeController({
    AuthService? authService,
    EmergencyService? emergencyService,
  })  : _authService = authService ?? AuthService(),
        _emergencyService = emergencyService ?? EmergencyService() {
    unawaited(initializeSession());
  }

  final AuthService _authService;
  final EmergencyService _emergencyService;

  Inspector? _authenticatedInspector;
  EmergencyAlert? _activeEmergency;
  LatLng _currentVesselPosition = const LatLng(36.8188, 10.3050);
  final List<LatLng> _vesselTrack = [];
  bool _isTrackingActive = false;
  bool _isBusy = false;
  String? _errorMessage;
  StreamSubscription<Position>? _positionSubscription;
  Timer? _emergencyPollingTimer;
  DateTime? _lastEmergencySyncAt;

  Inspector? get inspector => _authenticatedInspector;
  EmergencyAlert? get emergency => _activeEmergency;
  LatLng get vesselPosition => _currentVesselPosition;
  List<LatLng> get vesselTrack => List.unmodifiable(_vesselTrack);
  bool get hasActiveEmergency => _activeEmergency != null;
  bool get isTracking => _isTrackingActive;
  bool get isBusy => _isBusy;
  String? get errorMessage => _errorMessage;

  bool get isNearEmergency {
    if (_activeEmergency == null) return false;
    final distance = Geolocator.distanceBetween(
      _currentVesselPosition.latitude,
      _currentVesselPosition.longitude,
      _activeEmergency!.location.latitude,
      _activeEmergency!.location.longitude,
    );
    return distance <= 200;
  }

  Future<void> initializeSession() async {
    try {
      _authenticatedInspector = await _authService.getCurrentInspector();
      if (_authenticatedInspector != null) {
        await _fetchActiveEmergency();
        _startEmergencyPolling();
        await _startLiveTracking();
        await PatrolBackgroundWorker.start();
      }
    } catch (_) {
      // Ignore init failure and continue on login screen.
    }
    notifyListeners();
  }

  Future<bool> authenticate(String email, String password) async {
    _setBusy(true);
    _clearError();
    try {
      _authenticatedInspector = await _authService.login(
        email: email.trim(),
        password: password.trim(),
      );
      await _fetchActiveEmergency();
      _startEmergencyPolling();
      await _startLiveTracking();
      await PatrolBackgroundWorker.start();
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      notifyListeners();
      return false;
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      notifyListeners();
      return false;
    } finally {
      _setBusy(false);
    }
  }

  void onEmergencyReceived(EmergencyAlert alert) {
    _activeEmergency = alert;
    _vesselTrack
      ..clear()
      ..add(_currentVesselPosition);
    notifyListeners();
  }

  Future<void> refreshEmergency() async {
    _clearError();
    await _fetchActiveEmergency();
    notifyListeners();
  }

  Future<void> respondToEmergency(bool accept) async {
    if (_activeEmergency == null) return;
    _setBusy(true);
    _clearError();
    try {
      if (accept) {
        _activeEmergency = await _emergencyService.updateEmergencyStatus(
          emergencyId: _activeEmergency!.id,
          status: EmergencyStatus.confirmed,
        );
      } else {
        await _emergencyService.declineAssignedEmergency(_activeEmergency!.id);
        _activeEmergency = null;
      }
    } on ApiException catch (e) {
      _errorMessage = e.message;
    } catch (_) {
      _errorMessage = 'Erreur reseau pendant la reponse a l\'urgence.';
    } finally {
      _setBusy(false);
      notifyListeners();
    }
  }

  Future<bool> finalizeMission(
    String reportNote, {
    List<String> mediaPaths = const [],
  }) async {
    if (_activeEmergency == null) return false;
    final cleanNote = reportNote.trim();
    if (cleanNote.isEmpty) {
      _errorMessage = 'La note de validation est obligatoire.';
      notifyListeners();
      return false;
    }

    _setBusy(true);
    _clearError();
    try {
      await _emergencyService.submitValidationReport(
        emergencyId: _activeEmergency!.id,
        reportNote: cleanNote,
        mediaPaths: mediaPaths,
      );
      _activeEmergency = null;
      _vesselTrack.clear();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      return false;
    } catch (_) {
      _errorMessage = 'Impossible d\'envoyer le rapport.';
      return false;
    } finally {
      _setBusy(false);
      notifyListeners();
    }
  }

  Future<void> logout() async {
    await _positionSubscription?.cancel();
    _positionSubscription = null;
    _isTrackingActive = false;
    _emergencyPollingTimer?.cancel();
    _emergencyPollingTimer = null;
    _authenticatedInspector = null;
    _activeEmergency = null;
    _vesselTrack.clear();
    _clearError();
    await _authService.logout();
    await PatrolBackgroundWorker.stop();
    notifyListeners();
  }

  Future<void> _fetchActiveEmergency() async {
    try {
      final fetched = await _emergencyService.getAssignedEmergency();
      if (fetched == null ||
          fetched.assignedInspectorId == null ||
          fetched.assignedAt == null) {
        _activeEmergency = null;
      } else {
        _activeEmergency = fetched;
      }
      if (_activeEmergency != null && _vesselTrack.isEmpty) {
        _vesselTrack.add(_currentVesselPosition);
      }
    } on ApiException catch (e) {
      _errorMessage =
          'Urgence active indisponible (${e.statusCode}): ${e.message}';
    } catch (_) {
      _errorMessage = 'Impossible de recuperer l\'urgence active.';
    }
  }

  Future<void> _syncActiveEmergencyIfDue({bool force = false}) async {
    final now = DateTime.now();
    if (!force && _lastEmergencySyncAt != null) {
      final elapsed = now.difference(_lastEmergencySyncAt!);
      if (elapsed < const Duration(seconds: 15)) {
        return;
      }
    }
    _lastEmergencySyncAt = now;
    await _fetchActiveEmergency();
  }

  void _startEmergencyPolling() {
    _emergencyPollingTimer?.cancel();

    Future<void> syncActiveEmergency() async {
      if (_authenticatedInspector == null) return;
      final previousId = _activeEmergency?.id;
      final previousError = _errorMessage;
      await _syncActiveEmergencyIfDue(force: true);
      if (previousId != _activeEmergency?.id ||
          previousError != _errorMessage) {
        notifyListeners();
      }
    }

    unawaited(syncActiveEmergency());
    _emergencyPollingTimer = Timer.periodic(const Duration(seconds: 10), (_) {
      unawaited(syncActiveEmergency());
    });
  }

  Future<void> _startLiveTracking() async {
    if (_isTrackingActive) return;

    final permissionOk = await _ensureLocationPermission();
    if (!permissionOk) {
      _errorMessage = 'Permission GPS refusee.';
      notifyListeners();
      return;
    }

    _isTrackingActive = true;
    _positionSubscription = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.bestForNavigation,
        distanceFilter: 5,
      ),
    ).listen((position) async {
      final newPosition = LatLng(position.latitude, position.longitude);
      if (newPosition == _currentVesselPosition) return;

      _currentVesselPosition = newPosition;
      if (_activeEmergency != null) {
        _vesselTrack.add(newPosition);
      }

      try {
        await _emergencyService.sendPosition(
          latitude: position.latitude,
          longitude: position.longitude,
          accuracy: position.accuracy,
          speed: position.speed,
          deviceTime: position.timestamp.toUtc(),
        );
        await _syncActiveEmergencyIfDue();
      } catch (_) {
        // Keep local tracking even if position upload fails temporarily.
      }
      notifyListeners();
    }, onError: (_) {
      _errorMessage = 'Erreur du service GPS.';
      _isTrackingActive = false;
      notifyListeners();
    });
  }

  Future<bool> _ensureLocationPermission() async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) return false;

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    return permission == LocationPermission.always ||
        permission == LocationPermission.whileInUse;
  }

  void _setBusy(bool value) {
    _isBusy = value;
    notifyListeners();
  }

  void _clearError() {
    _errorMessage = null;
  }

  @override
  void dispose() {
    _emergencyPollingTimer?.cancel();
    _positionSubscription?.cancel();
    super.dispose();
  }
}
