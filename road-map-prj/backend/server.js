const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const session = require('express-session');
const passport = require('./config/passport');

const app = express();
const PORT = process.env.PORT || 5000;

const path = require('path');

// Middleware
app.use(cors({
    origin: 'http://localhost:5173', // Vite default port
    credentials: true // Enable cookies if needed
}));
app.use(express.json());

// Session Middleware
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // Set to true if using HTTPS
}));

// Passport Middleware
app.use(passport.initialize());
app.use(passport.session());

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB Connection
// Hardcoding connection string as requested to ensure it works immediately without environment setup issues
const MONGO_URI = "mongodb+srv://Tharunkumar:MTK%4012b28@freshgoods.7azz85x.mongodb.net/LobboraDB?appName=FreshGoods";

mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB Connected Successfully'))
    .catch(err => console.error('MongoDB Connection Error:', err));

// Routes
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/roadmaps', require('./routes/roadmaps'));
app.use('/api/modules', require('./routes/modules'));
app.use('/api/user', require('./routes/user')); // Keep for backward compatibility
app.use('/api/users', require('./routes/user')); // Add new route for profile management
app.use('/api/posts', require('./routes/posts'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/daily-quiz', require('./routes/dailyQuiz'));
app.use('/api/path-quiz', require('./routes/pathQuiz')); // New path quiz endpoint
app.use('/api/events', require('./routes/events'));
app.use('/api/upload', require('./routes/upload'));

app.get('/', (req, res) => {
    res.send('Lobbora Learning OS Backend is Running');
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
