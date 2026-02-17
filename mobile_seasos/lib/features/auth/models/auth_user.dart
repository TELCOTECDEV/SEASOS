class AuthUser {
  final String id;
  final String fullname;
  final String email;
  final String? phone;
  final String? identityNumber;
  final String? identityType;
  final String role;
  final String verificationStatus;

  const AuthUser({
    required this.id,
    required this.fullname,
    required this.email,
    this.phone,
    this.identityNumber,
    this.identityType,
    required this.role,
    required this.verificationStatus,
  });

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    return AuthUser(
      id: (json['id'] ?? '').toString(),
      fullname: (json['fullname'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      phone: json['phone']?.toString(),
      identityNumber: json['identityNumber']?.toString(),
      identityType: json['identityType']?.toString(),
      role: (json['role'] ?? '').toString(),
      verificationStatus: (json['verificationStatus'] ?? 'APPROVED').toString(),
    );
  }
}
