// factories/AbstractUserFactory.js
const User = require('../models/Users/user');

class AbstractUserFactory {
async createUser(userData) {
  if (!userData.password) throw new Error("Password is required");
  console.log(userData);
   const user = new User({
    email: userData.email,
    password: userData.password,
    role: userData.role,    
    fullname: userData.fullname,
    gender: userData.gender,
    phone: userData.phone,
    address: userData.address
  });

  return user.save(); 
}

  roleSpecificAction() {
    throw new Error("Method not implemented");
  }
}

module.exports = AbstractUserFactory;
