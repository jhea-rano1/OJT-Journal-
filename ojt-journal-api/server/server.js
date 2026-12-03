require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const session = require('express-session');

const { initializeDatabase } = require('./database');
const errorHandler = require('./middleware/errorHandler');
const requireAuth = require('./middleware/authMiddleware');

const authRoutes = require('./routes/authRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const profileRoutes = require('./routes/profileRoutes');
const companyRoutes = require('./routes/companyRoutes');
const supervisorRoutes = require('./routes/supervisorRoutes');
const journalRoutes = require('./routes/journalRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const weeklyReportRoutes = require('./routes/weeklyReportRoutes');
const reflectionRoutes = require('./routes/reflectionRoutes');
const photoRoutes = require('./routes/photoRoutes');
const evaluationRoutes = require('./routes/evaluationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes = require('./routes/reportRoutes');
const completionRoutes = require('./routes/completionRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const workflowRoutes = require('./routes/workflowRoutes');
const correctionRoutes = require('./routes/correctionRoutes');
const auditRoutes = require('./routes/auditRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const SESSION_SECRET =
  process.env.SESSION_SECRET || 'ojt-journal-local-development-secret-change-me';

app.disable('x-powered-by');
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(
  session({
    name: 'ojt.sid',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.SESSION_COOKIE_SECURE === 'true',
      maxAge: null,
    },
  })
);

app.use('/api/auth', authRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'OJT Journal API is running.' });
});

app.use('/api', requireAuth);
app.use('/uploads', requireAuth, uploadRoutes);

app.use('/api/profile', profileRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/supervisors', supervisorRoutes);
app.use('/api/journals', journalRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/weekly-reports', weeklyReportRoutes);
app.use('/api/reflections', reflectionRoutes);
app.use('/api/photos', photoRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/completion', completionRoutes);
app.use('/api/certificate', certificateRoutes);
app.use('/api/workflow', workflowRoutes);
app.use('/api/corrections', correctionRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API route not found.' });
});

const clientBuild = path.join(__dirname, '..', '..', 'ojt-journal-app', 'build');
if (fs.existsSync(clientBuild)) {
  app.use(express.static(clientBuild));
  app.get(/^\/(?!api|uploads).*/, (req, res) => {
    res.sendFile(path.join(clientBuild, 'index.html'));
  });
}

app.use(errorHandler);

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`OJT Journal API running on http://localhost:${PORT}`);
      console.log(`Database file: ${path.join(__dirname, 'database', 'ojt.db')}`);
    });
  })
  .catch((error) => {
    console.error('Failed to initialize the SQLite3 database.', error);
    process.exit(1);
  });
