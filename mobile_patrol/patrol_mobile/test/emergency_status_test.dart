import "package:flutter_test/flutter_test.dart";
import "package:patrol_mobile/models/emergency_status.dart";

void main() {
  group("Emergency status mapping", () {
    test("maps backend SEMI_VALIDATED to completed state", () {
      expect(
        emergencyStatusFromString("SEMI_VALIDATED"),
        EmergencyStatus.completed,
      );
    });

    test("maps completed state to SEMI_VALIDATED payload", () {
      expect(
        emergencyStatusToString(EmergencyStatus.completed),
        "SEMI_VALIDATED",
      );
    });
  });
}
