const mongoose = require('mongoose');
const createAdminService = require('../helpers/create_admin');
const initZones = require('../helpers/initZones');
const createEmergenciesForTest = require('../helpers/create_emergencies_for_test');

async function resetDatabase() {
  console.log('🗑️ Réinitialisation de la base de données...');

  // Supprimer toutes les collections si elles existent
  const collections = Object.keys(mongoose.connection.collections);
  for (const collectionName of collections) {
    try {
      await mongoose.connection.collections[collectionName].drop();
      console.log(`Collection ${collectionName} supprimée`);
    } catch (err) {
      if (err.message === 'ns not found') continue;
      if (err.message.includes('a background operation is currently running')) continue;
      console.error('Erreur suppression collection', collectionName, err);
    }
  }

  await initZones(); // créer les zones
  await createAdminService(); // créer admin
  await createEmergenciesForTest(); // créer urgences pour test

  console.log('✅ Base de données réinitialisée avec succès !');
}

module.exports = resetDatabase;

