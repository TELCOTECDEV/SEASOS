// middleware/authMiddleware.js
const User = require("../models/Users/user");
const jwt = require("jsonwebtoken");

async function authenticate(req, res, next) {
  const cookieToken = req.cookies?.token;
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  const bearerToken =
    typeof authHeader === "string" && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;
  const token = cookieToken || bearerToken;

  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);    
    // On cherche l'utilisateur via le 'sub' défini dans tokenForUser
    const user = await User.findById(decoded.sub);
    
    // Si le token est valide MAIS que l'utilisateur n'est plus en base
    if (!user) {
      res.clearCookie("token", {
        httpOnly: true,
        secure: true,
        sameSite: 'strict' // ou 'lax' selon votre config
      });
      return res.status(401).json({ message: "User not found - Token cleared" });
    }
    if (user.isActive === false) {
      res.clearCookie("token", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
      });
      return res.status(403).json({
        message: "Compte desactive. Veuillez contacter l administration.",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    // Token expiré ou invalide
    res.clearCookie("token"); // On nettoie aussi ici
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Middleware pour autoriser certains rôles
function authorize(roles = []) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'User not authenticated' });
    const userRole = req.user.role.toUpperCase();
    console.log("Role de l'utilisateur:", userRole);
    if (roles.length && !roles.includes(userRole)) {
      console.log("Accès refusé pour rôle:", userRole);
      return res.status(403).json({ message: 'Access forbidden: insufficient permissions' });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
