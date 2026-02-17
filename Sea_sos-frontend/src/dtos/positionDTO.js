/**
 * Data Transfer Object for Position
 * @typedef {Object} positionDTO
 * @property {number} id - Unique identifier for the position
 * @property {number} latitude - Latitude coordinate
 * @property {number} longitude - Longitude coordinate
 * @property {Date} timestamp - Timestamp of the position record    
 */
/** * Transforms a position model instance into a positionDTO.
 * @param {Object} positionModel - The position model instance.
 * @returns {positionDTO} The transformed positionDTO.  
 */
function toPositionDTO(positionModel) {
    return {
        id: positionModel.id,
        latitude: positionModel.latitude,
        longitude: positionModel.longitude,
        timestamp: positionModel.timestamp
    };
}