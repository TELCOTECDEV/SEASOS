const path = require('path');
const fileService = require('./services/fileService'); 
require('dotenv').config({ path: path.resolve(__dirname, './.env') });
const createError = require('http-errors');
const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const compression = require('compression');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const usersRouter = require('./routes/user.routes');
const urgenceRouter = require('./routes/urgence.routes');
const authRouter = require('./routes/authentication.routes');
const resetPassword = require('./routes/resetPassword.routes');
const boatRouter = require('./routes/boat.routes');
const notificationRouter = require('./routes/notification.routes');
const mobilePatrolRouter = require('./routes/mobilePatrol.routes');
const socketRouter = require('./routes/socket.routes');
const tripRouter = require('./routes/trip.routes');
const { initSocketServer } = require('./real_time/socket.server');
const dashboardRoutes = require("./modules/dashboard/dashboard.route");
const zoneRoutes = require("./routes/zone.routes");
const nodemailer = require('nodemailer');
const { isOriginAllowed } = require("./utils/corsPolicy");
require('./jobs/notifications.job');
require('./jobs/urgences-dedup.job');
const app = express();
app.disable('x-powered-by');
// --- Middleware ---
app.use(cors({
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  credentials: true
}));
app.use(compression({ threshold: 1024 }));
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    maxAge: '1d',
  }),
);
if (process.env.NODE_ENV !== 'production') {
  app.use(logger('dev'));
} else {
  app.use(
    logger('combined', {
      skip: (_req, res) => res.statusCode < 400,
    }),
  );
}
// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// --- Routes ---
app.use('/api/urgences', urgenceRouter);
app.use('/api/users', usersRouter);
app.use('/api/auth', authRouter);
app.use('/api/resetpwd', resetPassword);
app.use('/api/boats', boatRouter);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/zones", zoneRoutes);
app.use('/api/notifications',notificationRouter);
app.use('/api/mobile', mobilePatrolRouter);
app.use('/api/socket', socketRouter);
app.use('/api/trips', tripRouter);
// --- Créer le serveur HTTP ---
const server = http.createServer(app);

// --- Initialisation Socket.io ---
initSocketServer(server);

// Configuration du transporteur Nodemailer
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});
//configurer les cron

// Route pour le formulaire de contact
app.post('/api/contact', (req, res) => {
    const { name, email, phone, subject, message } = req.body;

    // Design du mail en HTML
    const mailHTML = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 10px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #0056b3, #00a8e8); padding: 20px; text-align: center; color: white;">
                <h1 style="margin: 0;">Telcotec Support</h1>
                <p style="margin: 5px 0 0;">Nouveau ticket de support reçu</p>
            </div>
            <div style="padding: 20px;">
                <h3 style="color: #0056b3; border-bottom: 2px solid #eee; padding-bottom: 10px;">Détails du client</h3>
                <p><strong>Nom :</strong> ${name}</p>
                <p><strong>Email :</strong> ${email}</p>
                <p><strong>Téléphone :</strong> ${phone || 'Non renseigné'}</p>
                <p><strong>Sujet :</strong> <span style="background: #f4f4f4; padding: 5px 10px; border-radius: 5px;">${subject}</span></p>
                
                <h3 style="color: #0056b3; border-bottom: 2px solid #eee; padding-bottom: 10px; margin-top: 30px;">Description du problème</h3>
                <div style="background: #f9f9f9; padding: 15px; border-radius: 5px; border-left: 4px solid #0056b3;">
                    ${message}
                </div>
            </div>
            <div style="background: #f4f4f4; padding: 15px; text-align: center; font-size: 12px; color: #777;">
                Ceci est un message automatique envoyé depuis le formulaire de contact Telcotec.
            </div>
        </div>
    `;

    const mailOptions = {
        from: `"${name}" <${process.env.EMAIL_USER}>`, // L'expéditeur affiché
        to: process.env.RECEIVER_EMAIL,              // Votre adresse de support
        replyTo: email,                              // Permet de répondre directement au client
        subject: `[Support Telcotec] - ${subject}`,
        html: mailHTML
    };

    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.log(error);
            return res.status(500).json({ success: false, message: "Erreur lors de l'envoi de l'email." });
        }
        console.log('Email envoyé: ' + info.response);
        res.status(200).json({ success: true, message: "Email envoyé avec succès !" });
    });
});


// --- Lancer le serveur ---
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);     

});
// --- Database connection ---
mongoose.set('strictQuery', true);

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(async () => {
  console.log('Connected to the database!');
  const shouldResetDb = String(process.env.RESET_DB_ON_START || '').toLowerCase() === 'false';
  if (shouldResetDb) {
    const resetDatabase = require('./utils/reset_db');
    await resetDatabase();
  } else {
    console.log('RESET_DB_ON_START disabled: preserving existing data.');
  }
})
.catch((err) => {
  console.log('Cannot connect to the database!', err);
  process.exit();
});

// --- Catch 404 ---
app.use(function (req, res, next) {
    next(createError(404));
});

// --- Error handler ---
app.use(function (err, req, res, next) {
    res.status(err.status || 500).send({ error: err.message || err });
});

module.exports = app;
