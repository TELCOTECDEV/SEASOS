const AbstractUserFactory = require("../ConcreteFactories"); // ou le bon chemin

class AdminFactory extends AbstractUserFactory {
  async createUser(userData) {
    
       return super.createUser({ ...userData, role: 'ADMIN' });
  }
    roleSpecificAction() {
    return "Action spécifique pour Administrateur";
  }
}
module.exports = AdminFactory;
