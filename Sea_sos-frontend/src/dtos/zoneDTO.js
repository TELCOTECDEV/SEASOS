/**
 * Data Transfer Object for Zone
 * @typedef {Object} zoneDTO
 * @property {number} id - Unique identifier for the zone
 * @property {string} name - Name of the zone
 * @property {number} area - Area of the zone in square kilometers
 */
/** * Transforms a zone model instance into a zoneDTO.
 * @param {Object} zoneModel - The zone model instance.
 * @returns {zoneDTO} The transformed zoneDTO.
 */
function toZoneDTO(zoneModel) {
    return {
        id: zoneModel.id,
        name: zoneModel.name,
        area: zoneModel.area
    };
}