const Zone = require("../modules/zone/zoneSchema");
const turf = require("@turf/turf");
const {
  tabarkaBizerteCoordinates,
  bizerteTunisCoordinates,
  tunisMonastirCoordinates,
  monastirGabesCoordinates,
  gabesZerzisCoordinates
} = require("../utils/polygonDataFixed");

// Liste de toutes les zones
const zonesData = [
  { name: "Tabarka-Bizerte", coordinates: tabarkaBizerteCoordinates },
  { name: "Bizerte-Tunis", coordinates: bizerteTunisCoordinates },
  { name: "Tunis-Monastir", coordinates: tunisMonastirCoordinates },
  { name: "Monastir-Gabès", coordinates: monastirGabesCoordinates },
  { name: "Gabès-Zarzis", coordinates: gabesZerzisCoordinates },
];

/**
 * Supprime les points consécutifs identiques et ferme le polygone
 */
function removeDuplicateVertices(rings) {
  return rings.map(ring => {
    const cleaned = [ring[0]];
    for (let i = 1; i < ring.length; i++) {
      const prev = cleaned[cleaned.length - 1];
      const curr = ring[i];
      if (prev[0] !== curr[0] || prev[1] !== curr[1]) {
        cleaned.push(curr);
      }
    }
    // Fermer le polygone si nécessaire
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      cleaned.push(first);
    }
    return cleaned;
  });
}

/**
 * Nettoie la géométrie pour garantir un objet unique valide pour MongoDB.
 * Utilise buffer(0) pour résoudre les intersections.
 */
function getValidGeometry(name, coordinates) {
  // 1. Nettoyage basique des points
  const cleanedCoords = removeDuplicateVertices(coordinates);
  let polygon = turf.polygon(cleanedCoords);

  // 2. Vérification des intersections (Kinks)
  const kinks = turf.kinks(polygon);
  
  if (kinks.features.length > 0) {
    console.warn(`Zone "${name}" : Auto-intersection détectée. Application du correctif Buffer(0)...`);
    
    // L'astuce magique : un buffer de 0 dissout les noeuds et corrige la topologie
    // Cela peut transformer un Polygon en MultiPolygon si la forme est un "8" parfait
    const fixed = turf.buffer(polygon, 0);
    
    return fixed.geometry; // Retourne { type: "Polygon" ou "MultiPolygon", coordinates: [...] }
  }

  return polygon.geometry;
}

/**
 * Initialise toutes les zones dans MongoDB (Version Zone Unique)
 */
async function initZones() {
  try {
    console.log("Initializing zones...");

    for (const zone of zonesData) {
      // 1. Vérification simple : est-ce que la zone existe déjà par son nom ?
      const exists = await Zone.findOne({ name: zone.name });
      
      if (exists) {
        console.log(`Zone "${zone.name}" already exists - Skipping`);
        continue;
      }

      // 2. Calculer la géométrie valide (Unique)
      const validGeometry = getValidGeometry(zone.name, zone.coordinates);

      // 3. Création de la zone unique
      // Attention : on utilise validGeometry.type car ça peut être devenu un MultiPolygon
      await Zone.create({
        name: zone.name,
        geometry: {
          type: validGeometry.type, // Peut être 'Polygon' ou 'MultiPolygon'
          coordinates: validGeometry.coordinates
        },
        source: "GEOJSON"
      });

      console.log(`Zone "${zone.name}" created successfully (Type: ${validGeometry.type})`);
    }
    
    console.log("All zones initialized successfully!");
  } catch (err) {
    console.error("Error initializing zones:", err);
  }
}

module.exports = initZones;