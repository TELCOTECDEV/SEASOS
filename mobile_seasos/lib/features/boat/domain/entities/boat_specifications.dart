
class BoatSpecifications {
  final double? length; // Longueur en mètres
  final double? width; // Largeur en mètres
  final double? draft; // Tirant d'eau en mètres
  final double? weight; // Poids en kg
  final int? maxPassengers; // Nombre max de passagers
  final int? yearBuilt; // Année de construction
  final String? engineType; // diesel, petrol, electric, hybrid, wind, other
  final double? enginePower; // Puissance en kW

  BoatSpecifications({
    this.length,
    this.width,
    this.draft,
    this.weight,
    this.maxPassengers,
    this.yearBuilt,
    this.engineType,
    this.enginePower,
  });

  /// Convertir en Map pour l'API
Map<String, dynamic> toMap() {
  final map = <String, dynamic>{};
  if (length != null) map['length'] = length;
  if (width != null) map['width'] = width;
  if (draft != null) map['draft'] = draft;
  if (weight != null) map['weight'] = weight;
  if (maxPassengers != null) map['maxPassengers'] = maxPassengers;
  if (yearBuilt != null) map['yearBuilt'] = yearBuilt;
  if (engineType != null) map['engineType'] = engineType;
  if (enginePower != null) map['enginePower'] = enginePower;
  return map;
}


  /// Vérifier si les spécifications sont vides
  bool get isEmpty => toMap().isEmpty;
}
