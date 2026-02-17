const AbstractUserFactory = require("../ConcreteFactories");

class InspectorFactory extends AbstractUserFactory {
  async createUser(userData) {
    return super.createUser({ ...userData, role: "INSPECTOR" });
  }

  roleSpecificAction() {
    return "Action specifique pour Inspecteur";
  }
}

module.exports = InspectorFactory;
