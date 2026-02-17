const patrolSchema = new mongoose.Schema({
  name: String,
  code: String,
  isActive: { type: Boolean, default: true },
});
module.exports = mongoose.model('Patrol', patrolSchema);