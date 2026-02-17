class Env {
  // Remplace cette URL par celle de ton backend MERN.
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://overheavy-weirdly-cherelle.ngrok-free.dev/api',
  );

  static const String patrolBoatId = String.fromEnvironment(
    'PATROL_BOAT_ID',
    defaultValue: '',
  );
}
