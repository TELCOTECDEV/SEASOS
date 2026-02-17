/**
 * Data Transfer Object for User
 * @typedef {Object} UserDTO
 * @property {string} id - Unique identifier for the user
 * @property {string} name - Name of the user
 * @property {string} email - Email of the user
 * @property {string} role - Role of the user (ADMIN, AGENT, INSPECTOR)
 * @property {Date} createdAt - Creation timestamp of the user
 * @property {Date} updatedAt - Last update timestamp of the user
 *    
 */
class UserDTO {
    constructor(id, name, email, role, createdAt, updatedAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;   
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }
}


/** * Transforms a user model instance into a userDTO.
 * @param {Object} UserModel - The user model instance.
 * @returns {UserDTO} The transformed userDTO.
 */
function toUserDTO(UserModel) {
    return {
        id: UserModel.id,
        name: UserModel.name,
        email: UserModel.email,
        role: UserModel.role,
        createdAt: UserModel.createdAt,
        updatedAt: UserModel.updatedAt
    };
}
