// src/services/boatService.js
import axios from 'axios';
//import localStorage from './localStorage';
import { success, errorAlert } from "./alerts";

const api = axios.create({
  baseURL: "http://localhost:5000/api/boats",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});
 
export const createBoat = async (boat) =>  { 
  const json ={  
      serialNumber: boat.serialNumber,
      name: boat.name,
      owner: boat.owner,
      passengerNumber: boat.passengerNumber,
      departurePort: boat.departurePort,
      destination: boat.destination,
      departureDay: boat.departureDay
    };    
  try {
       let response ;
      console.log("Creating boat from service with data:", json);
      response = await api.post('/create',json);
      success(response.data.message || "✅ Success");
      return response.data;   
      }catch (err) {
    // Ici on capture les erreurs de validation (400)
    if (err.response?.status === 400) {
      const message = err.response.data?.message || "Erreur de validation";
      const fields = err.response.data?.fields || [];
      errorAlert(message);
      return { error: true, message, fields };
    } else {
      const message = err.response?.data?.message || err.message || "Erreur inconnue";
      errorAlert(message);
      return { error: true, message };
    }
  }
      }
  
export const updateBoat = (id, boat) => api.put(`/${id}`, boat).then(res => res.data);
export const deleteBoat = (id) => api.delete(`/${id}`).then(res => res.data);
export const countBoats = () => api.get(`/stats/count`).then(res => res.data);
export const getAllBoats = async (page = 0, size = 5) => {
  const response = await fetch(`/api/boats?page=${page}&size=${size}`);
  const data = await response.json();
  return data; // garde tout l’objet (boats, totalPages, currentPage)
};

/**
 * ✅ Récupérer les bateaux non disponibles
 * GET /api/boats/status/unavailable
 * @returns { success: true, count: number, boats: [] }
 */
export const getUnavailableBoats = async () => {
  try {
    console.log('🔴 Récupération des bateaux non disponibles');

    const response = await api.get('/status/unavailable');

    console.log('✅ Bateaux non disponibles:', response.data);
    return response.data.boats || [];
  } catch (error) {
    console.error('❌ Erreur getUnavailableBoats:', error.message);
    throw new Error(
      error.response?.data?.message || 'Erreur serveur'
    );
  }
};


/**
 * ✅ Rechercher des bateaux selon des filtres
 * GET /api/boats/search/query?name=...&ownerName=...&ownerCin=...&type=...&serialNumber=...&page=0&size=5
 * @param {Object} filters - { name, ownerName, ownerCin, type, serialNumber }
 * @param {number} page - Numéro de page
 * @param {number} size - Nombre de bateaux par page
 * @returns { boats: [], totalPages: number, currentPage: number, totalItems: number }
 */
export const searchBoats = async (filters = {}, page = 0, size = 5) => {
  try {
    console.log('🔎 Recherche de bateaux avec filtres:', filters);

    const params = {
      page,
      size,
      // Mapper les filtres selon votre backend
      name: filters.name || undefined,
      ownerName: filters.ownerName || undefined,
      ownerCin: filters.ownerCin || undefined,
      type: filters.type || undefined,
      serialNumber: filters.serialNumber || undefined,
    };

    // Supprimer les valeurs undefined
    Object.keys(params).forEach(
      (key) => params[key] === undefined && delete params[key]
    );

    const response = await api.get('/search/query', {
      params,
    });

    console.log('✅ Résultats de recherche:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Erreur searchBoats:', error.message);
    throw new Error(error.response?.data?.message || 'Erreur serveur');
  }
};

/**
 * ✅ Récupérer les détails d'un bateau spécifique
 * GET /api/boats/:id
 * @param {string} boatId - ID du bateau
 * @returns { success: true, boat: {} }
 */
export const getBoatById = async (boatId) => {
  try {
    console.log(`🚤 Récupération du bateau: ${boatId}`);

    const response = await api.get(`/${boatId}`);

    console.log('✅ Bateau récupéré:', response.data);
    return response.data.boat || response.data;
  } catch (error) {
    console.error('❌ Erreur getBoatById:', error.message);
    throw new Error(error.response?.data?.error || 'Bateau non trouvé');
  }
};

/**
 * ✅ Récupérer un bateau par numéro de série
 * GET /api/boats/serial/:serialNumber
 * @param {string} serialNumber - Numéro de série
 * @returns { success: true, boat: {} }
 */
export const getBoatBySerialNumber = async (serialNumber) => {
  try {
    console.log(`🔍 Recherche par numéro de série: ${serialNumber}`);

    const response = await api.get(`/serial/${serialNumber}`);

    console.log('✅ Bateau trouvé:', response.data);
    return response.data.boat || response.data;
  } catch (error) {
    console.error('❌ Erreur getBoatBySerialNumber:', error.message);
    throw new Error(
      error.response?.data?.error || 'Bateau non trouvé'
    );
  }
};

/**
 * ✅ Activer un bateau
 * PATCH /api/boats/:id/activate
 * @param {string} boatId - ID du bateau
 * @returns { success: true, boat: {} }
 */
export const setBoatActive = async (boatId, note = "") => {
  try {
    console.log(`✅ Activation du bateau: ${boatId}`);

    const response = await api.patch(`/${boatId}/activate`, {
      idBateau: boatId,
      note,
    });

    console.log('✅ Bateau activé:', response.data);
    return response.data.boat || response.data;
  } catch (error) {
    console.error('❌ Erreur setBoatActive:', error.message);
    throw new Error(error.response?.data?.message || 'Erreur activation');
  }
};

/**
 * ✅ Désactiver un bateau
 * PATCH /api/boats/:id/deactivate
 * @param {string} boatId - ID du bateau
 * @returns { success: true, boat: {} }
 */
export const setBoatInactive = async (boatId, note) => {
  try {
    console.log(`❌ Désactivation du bateau: ${boatId}`);

    const response = await api.patch(`/${boatId}/deactivate`, {
      idBateau: boatId,
      note,
    });

    console.log('✅ Bateau désactivé:', response.data);
    return response.data.boat || response.data;
  } catch (error) {
    console.error('❌ Erreur setBoatInactive:', error.message);
    throw new Error(
      error.response?.data?.message || 'Erreur désactivation'
    );
  }
};

/**
 * ✅ Récupérer les fichiers d'un bateau
 * GET /api/boats/:id/files
 * @param {string} boatId - ID du bateau
 * @returns { success: true, uploadedFiles: [] }
 */
export const visualisePdfFiles = async (boatId) => {
  try {
    console.log(`📄 Récupération des fichiers du bateau: ${boatId}`);

    const response = await api.get(`/${boatId}/files`);

    console.log('✅ Fichiers récupérés:', response.data);
    return response.data.uploadedFiles || [];
  } catch (error) {
    console.error('❌ Erreur visualisePdfFiles:', error.message);
    throw new Error(
      error.response?.data?.message || 'Aucun fichier disponible'
    );
  }
};
/**
 * Gérer les erreurs API de manière uniforme
 * @param {Error} error - Erreur axios
 * @returns {string} Message d'erreur
 */
export const handleApiError = (error) => {
  if (error.response) {
    return (
      error.response.data?.message ||
      error.response.data?.error ||
      `Erreur ${error.response.status}: ${error.response.statusText}`
    );
  } else if (error.request) {
    return 'Pas de réponse du serveur. Vérifiez votre connexion.';
  } else {
    return error.message || 'Une erreur s\'est produite';
  }
};


