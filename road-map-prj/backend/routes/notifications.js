const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const User = require('../models/User');

// Middleware to get user (reused logic or imported if centralized)
// Assuming we can copy the logic or expecting auth middleware.
// For consistency with posts.js, I'll add the simple getUser middleware here too
// if not globally available. Ideally should be imported.
// I'll assume req.user is set or I'll add the helper.

const getUser = async (req, res, next) => {
    let username = req.query.username || req.body.username;
    if (req.user && req.user.username) username = req.user.username;

    if (!username) return res.status(401).json({ message: 'Unauthorized' });
    try {
        const user = await User.findOne({ username });
        if (!user) return res.status(404).json({ message: 'User not found' });
        req.user = user;
        next();
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// GET /api/notifications - Get user's notifications
router.get('/', getUser, async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user._id })
            .populate('sender', 'username profileImage')
            .populate('post', 'title') // populate post title for context
            .sort({ createdAt: -1 })
            .limit(20);

        const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });

        res.json({ notifications, unreadCount });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/notifications/:id/read - Mark as read
router.put('/:id/read', getUser, async (req, res) => {
    try {
        const notification = await Notification.findById(req.params.id);
        if (!notification) return res.status(404).json({ message: 'Notification not found' });

        if (!notification.recipient.equals(req.user._id)) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        notification.isRead = true;
        await notification.save();
        res.json(notification);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/notifications/read-all - Mark all as read
router.put('/read-all', getUser, async (req, res) => {
    try {
        await Notification.updateMany(
            { recipient: req.user._id, isRead: false },
            { $set: { isRead: true } }
        );
        res.json({ message: 'All marked as read' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
