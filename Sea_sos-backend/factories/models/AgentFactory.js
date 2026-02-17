// factories/ConcreteFactories.js
const AbstractUserFactory = require("../ConcreteFactories"); // ou le bon chemin

class AgentFactory extends AbstractUserFactory {
  async createUser(userData) {
    return super.createUser({ ...userData, role: 'AGENT' });

  }

    roleSpecificAction() {
    return "Action spécifique pour Agent";
  }

}

module.exports = AgentFactory ;