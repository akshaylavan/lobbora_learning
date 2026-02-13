const express = require('express');
const router = express.Router();
const User = require('../models/User');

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

        res.json({
            success: true,
            user: {
                username: user.username,
                role: user.role,
                name: user.name
            }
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
            // Special case: Admin login page allowing student login
            // If they try to login as admin but are a student, fail.
            // If they try to login as student but are an admin? Typically admin can do anything, but for strict UI flow:
            if (role === 'admin' && user.role !== 'admin') {
                return res.status(403).json({ success: false, message: 'Access Denied: Not an Admin' });
            }
        }

        res.json({
            success: true,
            user: {
                username: user.username,
                role: user.role,
                name: user.name
            }
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
