/**
 * @typedef {Object} boatDTO
 * @property {number} id
 * @property {string} name
 * @property {string} type
 * @property {number} length
 * @property {number} capacity
 * @property {number} ownerId
 */
/**
 * Transforms a boat model instance into a boatDTO.
 * @param {Object} boatModel - The boat model instance.
 * @returns {boatDTO} The transformed boatDTO.
 */
function toBoatDTO(boatModel) {
    return {
        id: boatModel.id,
        name: boatModel.name,
        type: boatModel.type,
        length: boatModel.length,
        capacity: boatModel.capacity,
        ownerId: boatModel.ownerId
    };
}   