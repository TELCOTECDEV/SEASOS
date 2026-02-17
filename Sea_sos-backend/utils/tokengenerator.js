const jwt = require('jsonwebtoken');

// This function generates a new unique token
function tokenForUser(user)
{
    const token = jwt.sign({ sub: user._id, role: user.role }, process.env.JWT_SECRET,{ expiresIn: '100h' });    
    return token;
}

function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = {tokenForUser,verifyToken};

