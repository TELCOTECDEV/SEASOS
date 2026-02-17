const fs = require('fs');
const path = require('path');

// Charge ton fichier polygonData.js
const polygons = require('./polygonData');

// Fonction pour inverser [lat, lon] -> [lon, lat]
function invertCoordinates(coords) {
    return coords.map(ring => ring.map(([lat, lon]) => [lon, lat]));
}

// Fermer les polygones si le dernier point n'est pas égal au premier
function closePolygon(coords) {
    return coords.map(ring => {
        const first = ring[0];
        const last = ring[ring.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
            ring.push(first);
        }
        return ring;
    });
}

// Fonction pour traiter toutes les zones
function fixAllPolygons(polygons) {
    const fixed = {};
    for (const key of Object.keys(polygons)) {
        let coords = polygons[key];
        coords = invertCoordinates(coords);
        coords = closePolygon(coords);
        fixed[key] = coords;
    }
    return fixed;
}

// Traiter toutes les zones
const fixedPolygons = fixAllPolygons(polygons);

// Créer le nouveau fichier polygonDataFixed.js
let output = '';
for (const key of Object.keys(fixedPolygons)) {
    output += `exports.${key} = ${JSON.stringify(fixedPolygons[key], null, 4)};\n\n`;
}

// Sauvegarder le fichier
fs.writeFileSync(path.join(__dirname, 'polygonDataFixed.js'), output);

console.log('polygonDataFixed.js créé avec succès !');
