const express = require('express');
const router = express.Router();
const User = require('../models/User');
const passport = require('passport');

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', async (req, res) => {
    const { username, password, name, email } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Please provide username and password' });
    }

    try {
        // Check if user exists
        let user = await User.findOne({ username });
        if (user) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }

        // Create new user (Role is student by default for signup)
        user = new User({
            username,
            password,
            name: name || username,
            email: email || '',
            role: 'student'
        });

        await user.save();

        req.login(user, (err) => {
            if (err) {
                return res.status(500).json({ success: false, message: 'Session setup failed' });
            }
            res.json({
                success: true,
                user: {
                    username: user.username,
                    role: user.role,
                    name: user.name
                }
            });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token (mock token/session)
// @access  Public
router.post('/login', async (req, res) => {
    const { username, password, role } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Please provide username and password' });
    }

    try {
        const user = await User.findOne({ username });

        if (!user) {
            return res.status(400).json({ success: false, message: 'Invalid Credentials' });
        }

        // Simple password check (plaintext)
        if (user.password !== password) {
            return res.status(400).json({ success: false, message: 'Invalid Credentials' });
        }

        // Role check if specified
        if (role && user.role !== role) {
            // If they try to login as admin but are a student, fail.
            if (role === 'admin' && user.role !== 'admin') {
                return res.status(403).json({ success: false, message: 'Access Denied: Not an Admin' });
            }
            // If they try to login as student but are an admin, fail.
            if (role === 'student' && user.role === 'admin') {
                return res.status(403).json({ success: false, message: 'Access Denied: Please use Admin Login portal' });
            }
        }

        req.login(user, (err) => {
            if (err) {
                return res.status(500).json({ success: false, message: 'Session setup failed' });
            }
            res.json({
                success: true,
                user: {
                    username: user.username,
                    role: user.role,
                    name: user.name
                }
            });
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/auth/google
// @desc    Redirect to Google OAuth
// @access  Public
router.get('/google', passport.authenticate('google', {
    scope: ['profile', 'email'], // Basic login only to avoid corporate policy blockers
    accessType: 'offline',
    prompt: 'consent'
}));

// @route   GET /api/auth/google/authorize-calendar
// @desc    Request specifically for Calendar access (step-up auth)
// @access  Public (or Private if we want to force login first, but passport handles it)
router.get('/google/authorize-calendar', passport.authenticate('google', {
    scope: ['profile', 'email', 'https://www.googleapis.com/auth/calendar'],
    accessType: 'offline', // Requests a refresh token
    prompt: 'consent' // Forces consent screen to ensure we get refresh token
}));

// @route   GET /api/auth/google/callback
// @desc    Handle Google OAuth callback
// @access  Public
router.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/login' }),
    (req, res) => {
        // Successful authentication, redirect to frontend dashboard/home
        res.redirect('http://localhost:5173/?login=success');
    }
);

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', (req, res) => {
    if (req.isAuthenticated() || req.user) {
        res.json({
            success: true,
            user: {
                username: req.user.username,
                role: req.user.role,
                name: req.user.name,
                name: req.user.name,
                avatar: req.user.profile ? req.user.profile.avatar : '',
                isGoogleLinked: !!req.user.googleId
            }
        });
    } else {
        res.status(401).json({ success: false, message: 'Not authenticated' });
    }
});

// @route   GET /api/auth/logout
router.get('/logout', (req, res, next) => {
    req.logout((err) => {
        if (err) { return next(err); }
        res.json({ success: true, message: 'Logged out successfully' });
    });
});

module.exports = router;
