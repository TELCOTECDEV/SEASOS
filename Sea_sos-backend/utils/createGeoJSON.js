const fs = require('fs');
const path = require('path');

// Charge le fichier corrigé
const polygons = require('./polygonDataFixed');

// Crée une structure GeoJSON FeatureCollection
const featureCollection = {
    type: "FeatureCollection",
    features: []
};

for (const key of Object.keys(polygons)) {
    featureCollection.features.push({
        type: "Feature",
        properties: { name: key },
        geometry: {
            type: "Polygon",
            coordinates: polygons[key]
        }
    });
}

// Sauvegarder le fichier GeoJSON
fs.writeFileSync(
    path.join(__dirname, 'polygonDataFixed.json'),
    JSON.stringify(featureCollection, null, 4)
);

console.log('polygonDataFixed.json créé avec succès !');
