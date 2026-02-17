const Trip = require('./tripSchema');
const Boat = require('../boat/boatSchema');

function isOwnerRole(user) {
  return String(user?.role || '').toUpperCase() === 'OWNER';
}

exports.startTrip = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { boatId, departurePort, passengerCount, estimatedDaysAtSea, notes } = req.body || {};

    if (!boatId || !departurePort || passengerCount === undefined || estimatedDaysAtSea === undefined) {
      return res.status(400).json({ message: 'boatId, departurePort, passengerCount et estimatedDaysAtSea sont requis' });
    }

    const boat = await Boat.findById(boatId);
    if (!boat) return res.status(404).json({ message: 'Bateau non trouve' });

    if (isOwnerRole(user) && String(boat.ownerUser) !== String(user._id)) {
      return res.status(403).json({ message: 'Ce bateau ne vous appartient pas' });
    }

    if (!boat.isActive) {
      return res.status(400).json({ message: 'Bateau non active par admin' });
    }

    const activeBoatTrip = await Trip.findOne({ boat: boat._id, status: 'ACTIVE' });
    if (activeBoatTrip) {
      return res.status(409).json({ message: 'Une sortie active existe deja pour ce bateau' });
    }

    const trip = await Trip.create({
      boat: boat._id,
      ownerUser: user._id,
      departurePort: String(departurePort).trim(),
      passengerCount: Number(passengerCount),
      estimatedDaysAtSea: Number(estimatedDaysAtSea),
      notes: notes ? String(notes).trim() : null,
      status: 'ACTIVE',
      startedAt: new Date(),
    });

    const populated = await Trip.findById(trip._id).populate('boat').populate('ownerUser', '-password');
    return res.status(201).json({ message: 'Sortie demarree', trip: populated });
  } catch (error) {
    console.error('[Trip][startTrip] Error:', error.message);
    return res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

exports.getMyActiveTrip = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const boatId = req.query.boatId;
    const query = { ownerUser: user._id, status: 'ACTIVE' };
    if (boatId) query.boat = boatId;

    const trip = await Trip.findOne(query)
      .sort({ startedAt: -1 })
      .populate('boat')
      .populate('ownerUser', '-password');

    return res.status(200).json({ trip });
  } catch (error) {
    console.error('[Trip][getMyActiveTrip] Error:', error.message);
    return res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

exports.endTrip = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const { id } = req.params;
    const trip = await Trip.findById(id);
    if (!trip) return res.status(404).json({ message: 'Sortie non trouvee' });

    const isAdmin = ['ADMIN', 'AGENT'].includes(String(user.role || '').toUpperCase());
    if (!isAdmin && String(trip.ownerUser) !== String(user._id)) {
      return res.status(403).json({ message: 'Acces refuse' });
    }

    if (trip.status === 'CLOSED') {
      return res.status(400).json({ message: 'Sortie deja cloturee' });
    }

    trip.status = 'CLOSED';
    trip.endedAt = new Date();
    await trip.save();

    const populated = await Trip.findById(trip._id).populate('boat').populate('ownerUser', '-password');
    return res.status(200).json({ message: 'Sortie terminee', trip: populated });
  } catch (error) {
    console.error('[Trip][endTrip] Error:', error.message);
    return res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};
