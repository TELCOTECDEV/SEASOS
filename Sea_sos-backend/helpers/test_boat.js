const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const axios = require('axios');

// ============================================
// 📝 DONNÉES DE TEST
// ============================================

const boatData = {
  serialNumber: 'TEST12345',
  name: 'Mon Bateau Test',
  type: 'motorboat',
  ownerName: 'John Doe',
  ownerCin: '12345678',
  ownerPhone: '98765432',
  status: 'available',
  isActive: true,
  specifications: {
    length: 12.5,
    width: 4.0,
    draft: 1.5,
    weight: 5000,
    maxPassengers: 6,
    yearBuilt: 2020,
    engineType: 'diesel',
    enginePower: 150,
  },
};

// ============================================
// 📤 FONCTION POUR ENVOYER LA REQUÊTE
// ============================================

async function testBoatCreation() {
  try {
    console.log('═══════════════════════════════════════════');
    console.log('🧪 TEST CRÉATION BATEAU');
    console.log('═══════════════════════════════════════════\n');

    // ✅ Créer un FormData
    const form = new FormData();

    // ✅ Ajouter les champs texte
    console.log('📝 Ajout des données:');
    form.append('serialNumber', boatData.serialNumber);
    console.log(`   ✅ serialNumber: ${boatData.serialNumber}`);

    form.append('name', boatData.name);
    console.log(`   ✅ name: ${boatData.name}`);

    form.append('type', boatData.type);
    console.log(`   ✅ type: ${boatData.type}`);

    form.append('ownerName', boatData.ownerName);
    console.log(`   ✅ ownerName: ${boatData.ownerName}`);

    form.append('ownerCin', boatData.ownerCin);
    console.log(`   ✅ ownerCin: ${boatData.ownerCin}`);

    form.append('ownerPhone', boatData.ownerPhone);
    console.log(`   ✅ ownerPhone: ${boatData.ownerPhone}`);

    form.append('status', boatData.status);
    console.log(`   ✅ status: ${boatData.status}`);

    form.append('isActive', boatData.isActive);
    console.log(`   ✅ isActive: ${boatData.isActive}`);

    // ✅ Ajouter les spécifications en JSON
    form.append('specifications', JSON.stringify(boatData.specifications));
    console.log(`   ✅ specifications: JSON`);

    // ✅ Créer un fichier de test (PDF vide)
    console.log('\n📄 Création fichier PDF de test...');
    const pdfPath = path.join(__dirname, 'test-file.pdf');
    
    // Créer un petit PDF valide
    const pdfContent = Buffer.from(
      '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/Resources<<>>>>endobj xref 0 4 0000000000 65535 f 0000000009 00000 n 0000000058 00000 n 0000000115 00000 n trailer<</Size 4/Root 1 0 R>>startxref 190 %%EOF'
    );
    
    fs.writeFileSync(pdfPath, pdfContent);
    console.log(`✅ Fichier créé: ${pdfPath}`);

    // ✅ Ajouter le fichier au form
    const fileStream = fs.createReadStream(pdfPath);
    form.append('files', fileStream, 'carte_grise.pdf');
    console.log('✅ Fichier ajouté au form\n');

    // ✅ Envoyer la requête
    console.log('🚀 Envoi de la requête...');
    console.log(`URL: http://localhost:5000/api/boats/create\n`);

    const response = await axios.post(
      'http://localhost:5000/api/boats/create',
      form,
      {
        headers: form.getHeaders(),
        timeout: 30000,
      }
    );

    console.log('✅ SUCCÈS!\n');
    console.log('Réponse du serveur:');
    console.log(JSON.stringify(response.data, null, 2));

    // ✅ Nettoyer
    fs.unlinkSync(pdfPath);
    console.log('\n✅ Fichier de test supprimé');
  } catch (error) {
    console.error('❌ ERREUR!\n');

    if (error.response) {
      console.log('📊 Statut:', error.response.status);
      console.log('Réponse du serveur:');
      console.log(JSON.stringify(error.response.data, null, 2));
    } else if (error.request) {
      console.error('❌ Pas de réponse du serveur');
      console.error('Vérifiez que le serveur est en cours d\'exécution');
    } else {
      console.error('Erreur:', error.message);
    }

    process.exit(1);
  }
}

// ✅ Exécuter le test
testBoatCreation();

module.exports = testBoatCreation;