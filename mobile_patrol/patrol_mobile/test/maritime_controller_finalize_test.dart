import "package:flutter_test/flutter_test.dart";
import "package:latlong2/latlong.dart";

import "package:patrol_mobile/controllers/maritime_controller.dart";
import "package:patrol_mobile/models/emergency_alert.dart";
import "package:patrol_mobile/models/emergency_status.dart";
import "package:patrol_mobile/services/auth_service.dart";
import "package:patrol_mobile/services/emergency_service.dart";
import "package:patrol_mobile/models/inspector.dart";

class FakeAuthService extends AuthService {
  @override
  Future<Inspector?> getCurrentInspector() async => null;

  @override
  Future<Inspector> login(
      {required String email, required String password}) async {
    return Inspector(
      id: "ins-1",
      displayName: "Inspector",
      vesselName: "Patrol",
      email: email,
      role: "INSPECTOR",
    );
  }

  @override
  Future<void> logout() async {}
}

class FakeEmergencyService extends EmergencyService {
  String? lastNote;
  List<String> lastMedia = [];
  bool throwOnSubmit = false;

  @override
  Future<EmergencyAlert?> getAssignedEmergency() async => null;

  @override
  Future<EmergencyAlert> updateEmergencyStatus({
    required String emergencyId,
    required EmergencyStatus status,
    String? reportNote,
  }) async {
    return EmergencyAlert(
      id: emergencyId,
      title: "Test",
      description: reportNote ?? "",
      location: const LatLng(36.8, 10.17),
      receivedAt: DateTime.now().toUtc(),
      status: status,
    );
  }

  @override
  Future<void> declineAssignedEmergency(String emergencyId) async {}

  @override
  Future<void> sendPosition({
    required double latitude,
    required double longitude,
    required double accuracy,
    double? speed,
    DateTime? deviceTime,
  }) async {}

  @override
  Future<EmergencyAlert> submitValidationReport({
    required String emergencyId,
    required String reportNote,
    List<String> mediaPaths = const [],
  }) async {
    if (throwOnSubmit) {
      throw Exception("submit failed");
    }
    lastNote = reportNote;
    lastMedia = List<String>.from(mediaPaths);
    return EmergencyAlert(
      id: emergencyId,
      title: "Urgence",
      description: reportNote,
      location: const LatLng(36.8, 10.17),
      receivedAt: DateTime.now().toUtc(),
      status: EmergencyStatus.completed,
    );
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group("MaritimeController finalize mission", () {
    test("returns false when note is empty", () async {
      final emergencyService = FakeEmergencyService();
      final controller = MaritimeController(
        authService: FakeAuthService(),
        emergencyService: emergencyService,
      );

      controller.onEmergencyReceived(
        EmergencyAlert(
          id: "urg-1",
          title: "Urgence",
          description: "desc",
          location: const LatLng(36.8, 10.17),
          receivedAt: DateTime.now().toUtc(),
          status: EmergencyStatus.confirmed,
        ),
      );

      final ok = await controller.finalizeMission("   ");

      expect(ok, isFalse);
      expect(controller.errorMessage, isNotNull);
      expect(controller.emergency, isNotNull);
    });

    test("submits note and media then clears active emergency", () async {
      final emergencyService = FakeEmergencyService();
      final controller = MaritimeController(
        authService: FakeAuthService(),
        emergencyService: emergencyService,
      );

      controller.onEmergencyReceived(
        EmergencyAlert(
          id: "urg-2",
          title: "Urgence",
          description: "desc",
          location: const LatLng(36.8, 10.17),
          receivedAt: DateTime.now().toUtc(),
          status: EmergencyStatus.confirmed,
        ),
      );

      final ok = await controller.finalizeMission(
        "Rapport mission terminee",
        mediaPaths: const ["/tmp/photo.jpg", "/tmp/video.mp4"],
      );

      expect(ok, isTrue);
      expect(emergencyService.lastNote, "Rapport mission terminee");
      expect(emergencyService.lastMedia, hasLength(2));
      expect(controller.emergency, isNull);
      expect(controller.vesselTrack, isEmpty);
    });
  });
}
