// factories/ConcreteFactories.js
const AbstractUserFactory = require("../ConcreteFactories"); // ou le bon chemin

class SupervisorFactory extends AbstractUserFactory {
  async createUser(userData)
   {
    return super.createUser({ ...userData, role: 'SUPERVISOR' });
   }
    roleSpecificAction() 
    {
    return "Action spécifique pour Agent";
    }
}

module.exports = SupervisorFactory ;