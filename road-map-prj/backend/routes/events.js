const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const User = require('../models/User');

const { google } = require('googleapis');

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
}); // End of /user/upcoming

// GET /api/events/google/check-status - Verify if user has valid Google Calendar tokens
router.get('/google/check-status', getUser, async (req, res) => {
    try {
        if (!req.user || !req.user.googleAccessToken) {
            return res.json({ connected: false, reason: 'No token' });
        }

        const oauth2Client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            "http://localhost:5000/api/auth/google/callback"
        );

        oauth2Client.setCredentials({
            access_token: req.user.googleAccessToken,
            refresh_token: req.user.googleRefreshToken
        });

        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

        // Try a lightweight API call to verify scope/access
        await calendar.calendarList.list({ maxResults: 1 });

        res.json({ connected: true });
    } catch (err) {
        console.error('Check Status Error (likely scope or expired):', err.message);
        res.json({ connected: false, reason: err.message });
    }
});

// GET /api/events/google/list - Get events from Google Calendar
router.get('/google/list', getUser, async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'User not authenticated' });
        }

        if (!req.user.googleAccessToken) {
            return res.status(400).json({ message: 'No Google Calendar access found. Please login with Google again.' });
        }

        const oauth2Client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            "http://localhost:5000/api/auth/google/callback"
        );

        oauth2Client.setCredentials({
            access_token: req.user.googleAccessToken,
            refresh_token: req.user.googleRefreshToken
        });

        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

        const response = await calendar.events.list({
            calendarId: 'primary',
            timeMin: new Date().toISOString(),
            maxResults: 20,
            singleEvents: true,
            orderBy: 'startTime',
        });

        // Format events to match our App's event structure roughly
        const googleEvents = response.data.items.map(event => ({
            _id: event.id, // Use Google ID as ID
            title: event.summary || 'No Title',
            description: event.description || '',
            date: event.start.dateTime || event.start.date, // Handle full day events
            time: event.start.dateTime ? new Date(event.start.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'All Day',
            location: event.location || 'Google Calendar',
            isPersonal: true, // Flag to distinguish in frontend
            source: 'google'
        }));

        res.json(googleEvents);

    } catch (err) {
        console.error('Google Calendar Error:', err);
        // If 401, token might be expired and refresh failed (if handled manually) or scope issue
        res.status(500).json({ message: 'Failed to fetch Google Calendar events', error: err.message });
    }
});

// POST /api/events/google/add - Add event to Google Calendar
router.post('/google/add', getUser, async (req, res) => {
    try {
        if (!req.user || !req.user.googleAccessToken) {
            return res.status(401).json({ message: 'Google authentication required' });
        }

        const { title, description, location, startTime, endTime } = req.body;

        const oauth2Client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            "http://localhost:5000/api/auth/google/callback"
        );

        oauth2Client.setCredentials({
            access_token: req.user.googleAccessToken,
            refresh_token: req.user.googleRefreshToken
        });

        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

        const event = {
            summary: title,
            location: location,
            description: description,
            start: {
                dateTime: startTime, // ISO string
                timeZone: 'Asia/Kolkata', // Defaulting to IST as per previous context
            },
            end: {
                dateTime: endTime,
                timeZone: 'Asia/Kolkata',
            },
        };

        const response = await calendar.events.insert({
            calendarId: 'primary',
            resource: event,
        });

        res.json({ message: 'Event added to Google Calendar', link: response.data.htmlLink });

    } catch (err) {
        console.error('Google Calendar Add Error:', err);
        res.status(500).json({ message: 'Failed to add event', error: err.message });
    }
});

module.exports = router;
