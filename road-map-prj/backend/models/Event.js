const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    markdownContent: { // Rich text content for the full page
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['Published', 'Draft'],
        default: 'Draft'
    },
    registrationStatus: {
        type: String,
        enum: ['Open', 'Ongoing', 'Closed'],
        default: 'Open'
    },
    category: {
        type: String,
        enum: ['Workshop', 'Hackathon', 'Podcast', 'Webinar', 'Meetup', 'Conference', 'Other'],
        default: 'Workshop'
    },
    date: {
        type: Date,
        required: true
    },
    time: {
        type: String, // e.g., "10:00 AM - 12:00 PM"
        required: true
    },
    endTime: {
        type: String,
        default: ''
    },
    endDate: {
        type: Date
    },
    registrationDeadline: {
        type: Date
    },
    duration: {
        type: String, // e.g. "2 hours"
        default: ''
    },
    location: {
        type: String, // Physical location
        default: 'Online'
    },
    virtualLink: { // Zoom/Meet link
        type: String,
        default: ''
    },
    organizer: {
        type: String,
        default: 'Community Team'
    },
    capacity: {
        type: Number,
        default: 0 // 0 = unlimited
    },
    requirements: [String], // "Laptop", "Basic JS knowledge"
    agenda: [{
        time: String,
        activity: String
    }],
    registrationLink: {
        type: String,
        required: true
    },
    image: {
        type: String,
        default: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=2070'
    },
    tags: [String], // e.g., ['Featured', 'Beginner']
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    isFeatured: {
        type: Boolean,
        default: false
    },
    stats: {
        views: { type: Number, default: 0 },
        rsvps: { type: Number, default: 0 } // Tracks clicks on "RSVP/Register"
    },
    attendees: [{ // Optional: if internal RSVP is needed later
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }]
}, {
    timestamps: true
});

module.exports = mongoose.model('Event', EventSchema);
