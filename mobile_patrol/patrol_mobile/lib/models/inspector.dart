/// Modele representant un inspecteur.
class Inspector {
  final String id;
  final String displayName;
  final String vesselName;
  final String email;
  final String role;

  Inspector({
    required this.id,
    required this.displayName,
    required this.vesselName,
    required this.email,
    required this.role,
  });

  factory Inspector.fromJson(Map<String, dynamic> json) {
    final id = (json['id'] ?? json['_id'] ?? '').toString();
    final fullname = (json['fullname'] ?? json['username'] ?? '').toString();
    final email = (json['email'] ?? '').toString();
    final role = (json['role'] ?? '').toString();
    return Inspector(
      id: id,
      displayName: fullname.isNotEmpty ? fullname : email,
      vesselName: (json['vesselName'] ?? json['patrolName'] ?? role).toString(),
      email: email,
      role: role,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'fullname': displayName,
      'vesselName': vesselName,
      'email': email,
      'role': role,
    };
  }
}
