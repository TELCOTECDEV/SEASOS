/**
 * Data Transfer Object for Urgence
 * @typedef {Object} urgenceDTO
 * @property {number} id - Unique identifier for the urgence
 * @property {string} description - Description of the urgence
 * @property {string} status - Current status of the urgence
 * @property {Date} createdAt - Creation timestamp of the urgence
 * @property {Date} updatedAt - Last update timestamp of the urgence
 */
/** * Transforms an urgence model instance into an urgenceDTO.      
 */
function toUrgenceDTO(urgenceModel) {
    return {
        id: urgenceModel.id,
        description: urgenceModel.description,
        status: urgenceModel.status,
        createdAt: urgenceModel.createdAt,
        updatedAt: urgenceModel.updatedAt
    };
}   