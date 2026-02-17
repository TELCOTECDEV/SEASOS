/// Statuts du cycle de vie d'une urgence maritime.
enum EmergencyStatus {
  idle, // Aucune urgence
  assigned, // Assignee par l'admin, en attente de confirmation
  confirmed, // Confirmee par l'inspecteur
  rescuing, // En intervention sur zone
  reporting, // Intervention terminee, en attente du rapport
  completed // Mission archivee
}

EmergencyStatus emergencyStatusFromString(String value) {
  switch (value.trim().toLowerCase()) {
    case 'new':
    case 'assigned':
      return EmergencyStatus.assigned;
    case 'in_progress':
    case 'confirmed':
    case 'rescuing':
    case 'reporting':
      return EmergencyStatus.confirmed;
    case 'completed':
      return EmergencyStatus.completed;
    case 'semi_validated':
      return EmergencyStatus.completed;
    default:
      return EmergencyStatus.idle;
  }
}

String emergencyStatusToString(EmergencyStatus status) {
  switch (status) {
    case EmergencyStatus.idle:
      return 'NEW';
    case EmergencyStatus.assigned:
      return 'NEW';
    case EmergencyStatus.confirmed:
    case EmergencyStatus.rescuing:
    case EmergencyStatus.reporting:
      return 'IN_PROGRESS';
    case EmergencyStatus.completed:
      return 'SEMI_VALIDATED';
  }
}
