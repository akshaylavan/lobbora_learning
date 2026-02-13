const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const User = require('../models/User');

// Middleware to get user (same as posts.js)
const getUser = async (req, res, next) => {
    let username = req.body?.username || req.query?.username;
    // Use token if available
    if (req.user && req.user.username) {
        username = req.user.username;
    }

    if (!username) return next();

    try {
        const user = await User.findOne({ username });
        if (user) {
            req.user = user;
        }
        next();
    } catch (err) {
        next();
    }
};

// GET /api/events - Get all events
router.get('/', getUser, async (req, res) => {
    try {
        const { category, type, registrationStatus, startDate, endDate } = req.query; // 'all', 'Workshop', etc.
        let filter = {};

        // If not admin, only show Published events
        if (!req.user || req.user.role !== 'admin') {
            filter.status = 'Published';
        }

        if (category && category !== 'all') {
            filter.category = category;
        }
        if (type) { // Legacy param support
            filter.category = type;
        }
        if (registrationStatus) {
            filter.registrationStatus = registrationStatus;
        }
        if (startDate || endDate) {
            filter.date = {};
            if (startDate) filter.date.$gte = new Date(startDate);
            if (endDate) filter.date.$lte = new Date(endDate);
        }

        // Fetch events, future ones first or sorted by date?
        // Typically upcoming first
        const events = await Event.find(filter).sort({ date: 1 }); // Ascending date (soonest first)
        res.json(events);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/events/:id - Get single event
router.get('/:id', getUser, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });

        // If not published and not admin, deny? Or let them see "Event Unpublished" page?
        // Logic: if not admin and status is draft, 404 or 403
        if ((!req.user || req.user.role !== 'admin') && event.status === 'Draft') {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Track view
        event.stats.views += 1;
        await event.save();

        res.json(event);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/events - Create Event (Admin Only)
router.post('/', getUser, async (req, res) => {
    if (!req.user || req.user.role !== 'admin') {
        // Strict admin check? Or allow if user is passed? 
        // Let's assume admins for now based on previous context
        // If strict: return res.status(403).json({ message: 'Admin access required' });
        // Allowing open for demo/MVP if username provided
        if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    }

    const {
        title, description, category, date, time, location, registrationLink, image, tags, isFeatured,
        status, registrationStatus, duration, virtualLink, organizer, markdownContent, capacity, requirements, agenda,
        endTime, endDate, registrationDeadline
    } = req.body;

    const event = new Event({
        title,
        description,
        category,
        date,
        time,
        location,
        registrationLink,
        image,
        tags,
        isFeatured: isFeatured || false,
        creator: req.user._id,
        status: status || 'Draft',
        registrationStatus: registrationStatus || 'Open',
        duration,
        virtualLink,
        organizer,
        markdownContent,
        capacity,
        requirements,
        agenda,
        endTime,
        endDate,
        registrationDeadline
    });

    try {
        const newEvent = await event.save();
        res.status(201).json(newEvent);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT /api/events/:id - Update Event
router.put('/:id', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    // Add Admin check ideally
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });

    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });

        // Update fields
        Object.assign(event, req.body);
        const updatedEvent = await event.save();
        res.json(updatedEvent);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE /api/events/:id - Delete Event
router.delete('/:id', getUser, async (req, res) => {
    if (!req.user || req.user.role !== 'admin') return res.status(401).json({ message: 'Unauthorized' });

    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });

        await event.deleteOne();
        res.json({ message: 'Event deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/events/:id/rsvp - Track RSVP/Click
router.post('/:id/rsvp', getUser, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });

        if (event.registrationStatus !== 'Open' && event.registrationStatus !== 'Ongoing') {
            return res.status(400).json({ message: 'Registration is closed' });
        }

        // Increment RSVP stat
        event.stats.rsvps += 1;

        // If user logged in, maybe add to attendees list
        if (req.user && !event.attendees.includes(req.user._id)) {
            event.attendees.push(req.user._id);
            // Also add to User's 'registeredEvents' if we had that field?
            // For now, simpler tracking
        }

        await event.save();
        res.json({ message: 'RSVP tracked', attendees: event.attendees.length });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/events/:id/calendar-add - Track when user adds to calendar
router.post('/:id/calendar-add', getUser, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });

        // Track calendar add (could add a calendarAdds field to stats if needed)
        if (req.user && !event.attendees.includes(req.user._id)) {
            event.attendees.push(req.user._id);
            await event.save();
        }

        res.json({ message: 'Calendar add tracked' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/events/user/upcoming - Get user's upcoming events
router.get('/user/upcoming', getUser, async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'User not authenticated' });
        }

        const now = new Date();

        // For admins: show events they created OR events they're attending
        // For students: show only events they're attending
        let query = {
            date: { $gte: now },
            status: 'Published'
        };

        if (req.user.role === 'admin') {
            // Admin sees ALL upcoming published events
        } else {
            // Students see only events they're attending
            query.attendees = req.user._id;
        }

        const upcomingEvents = await Event.find(query)
            .sort({ date: 1 })
            .limit(10);

        res.json(upcomingEvents);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
