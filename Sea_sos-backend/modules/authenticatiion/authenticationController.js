const AuthService = require('./authenticationService');
const fileService = require('../../services/fileService');

function formatOwnerForClient(owner, req) {
  const raw = owner && typeof owner.toObject === 'function' ? owner.toObject() : owner;
  if (!raw) return raw;
  return {
    ...raw,
    kycDocuments: fileService.formatFilesForClient(raw.kycDocuments || [], req),
  };
}

class AuthController {
  async registerOwner(req, res) {
    try {
      const result = await AuthService.registerOwnerApplication(req.body, req.files || {});
      return res.status(201).json({
        message: 'Demande d inscription proprietaire enregistree. En attente de validation admin.',
        ...result,
      });
    } catch (err) {
      console.error('[RegisterOwner] Error:', err.message);
      return res.status(400).json({ message: err.message });
    }
  }

  async getPendingOwners(req, res) {
    try {
      const owners = await AuthService.getPendingOwnerApplications();
      return res.status(200).json({ data: owners.map((owner) => formatOwnerForClient(owner, req)) });
    } catch (err) {
      console.error('[PendingOwners] Error:', err.message);
      return res.status(500).json({ message: 'Erreur serveur' });
    }
  }

  async reviewOwner(req, res) {
    try {
      const result = await AuthService.reviewOwnerApplication({
        userId: req.params.userId,
        decision: req.body?.decision,
        note: req.body?.note,
      });

      if (result?.deleted) {
        return res.status(200).json({
          message: 'Demande rejetee et donnees proprietaire supprimees',
          user: null,
          cleanup: result.cleanup || null,
        });
      }

      return res.status(200).json({
        message: 'Statut de verification mis a jour',
        user: formatOwnerForClient(result, req),
      });
    } catch (err) {
      console.error('[ReviewOwner] Error:', err.message);
      return res.status(400).json({ message: err.message });
    }
  }

  async login(req, res) {
    try {
      const { email, password } = req.body;
      const { user, token } = await AuthService.login(email, password);

      res.cookie('token', token, {
        httpOnly: true,
        secure: true,
        maxAge: 24 * 60 * 60 * 1000,
      });

      res.status(200).json({
        message: `User with role ${user.role} logged in successfully`,
        token,
        user: {
          id: user._id,
          fullname: user.fullname,
          email: user.email,
          phone: user.phone != null ? String(user.phone) : null,
          identityNumber: user.identityNumber || null,
          identityType: user.identityType || null,
          role: user.role,
          verificationStatus: user.verificationStatus,
        },
        role: user.role,
        fullname: user.fullname,
      });
    } catch (err) {
      console.error('[Login] Error:', err.message);
      if (err.status === 403 || err.message.includes('forbidden') || err.message.includes('validation')) {
        return res.status(403).json({ message: err.message });
      }
      res.status(401).json({ message: err.message });
    }
  }

  logout = (req, res) => {
    res.cookie('token', '', {
      httpOnly: true,
      secure: true,
      expires: new Date(0),
    });

    res.status(200).json({ message: 'Deconnexion reussie' });
  };
}

module.exports = new AuthController();
