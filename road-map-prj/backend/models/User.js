const mongoose = require('mongoose');

// 1. Module Progress Sub-Schema
// Tracks progress for a single module WITHIN a specific enrollment
const ModuleProgressSchema = new mongoose.Schema({
    module: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Module',
        required: true
    },
    status: {
        type: String,
        enum: ['locked', 'unlocked', 'in-progress', 'completed'],
        default: 'locked'
    },
    // Array of completed Lesson IDs (strings or ObjectIds depending on Lesson definition)
    completedLessons: [{
        type: String
    }],
    lastAccessed: {
        type: Date,
        default: Date.now
    }
}, { _id: false }); // No separate _id needed for this subdoc usually, but safe to keep or remove. Keeping false to save space if not needed.

// 2. Enrollment Schema
// Represents a user's journey through ONE roadmap track
const EnrollmentSchema = new mongoose.Schema({
    roadmap: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Roadmap',
        required: true
    },
    activeTrack: {
        type: mongoose.Schema.Types.ObjectId,
        // Refers to a Pack ID inside the Roadmap (Subdocument ID), not a separate collection
        required: true
    },
    enrollmentStatus: {
        type: String,
        enum: ['active', 'completed', 'paused', 'quiz-pending'],
        default: 'active'
    },
    enrolledAt: {
        type: Date,
        default: Date.now
    },
    completedAt: {
        type: Date
    },

    // Progress Aggregates (Stored)
    totalModules: { type: Number, default: 0 },
    totalLessons: { type: Number, default: 0 },
    completedLessons: { type: Number, default: 0 }, // Total count of lessons done across all modules
    progressPercentage: { type: Number, default: 0 }, // 0-100

    // Final Quiz Data
    finalQuiz: {
        generatedDate: Date,
        questions: [{
            question: String,
            options: [String],
            correctAnswer: String,
            userAnswer: String
        }],
        score: { type: Number, default: 0 },
        passed: { type: Boolean, default: false },
        submitted: { type: Boolean, default: false }
    },

    // Detailed Progress per Module
    moduleProgress: [ModuleProgressSchema]
});

const UserSchema = new mongoose.Schema({
    // Identity
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String }, // Password is optional for Google Auth users
    googleId: { type: String, unique: true, sparse: true }, // For Google OAuth
    googleAccessToken: { type: String }, // Store access token for Google API calls
    googleRefreshToken: { type: String }, // Store refresh token for offline access
    role: { type: String, enum: ['admin', 'student'], default: 'student' },
    name: { type: String, default: 'New User' },
    email: { type: String, default: '' },

    // Enrollments (The core learning data)
    enrollments: [EnrollmentSchema],

    // Gamification & Global Stats
    xp: { type: Number, default: 0 },
    streak: {
        current: { type: Number, default: 0 },
        max: { type: Number, default: 0 },
        lastQuizDate: { type: Date, default: null } // Date when they submitted a quiz
    },
    dailyQuiz: {
        question: { type: String },
        options: [{ type: String }],
        correctAnswer: { type: String },
        topic: { type: String },
        generatedDate: { type: Date, default: null },
        solved: { type: Boolean, default: false }
    },
    dailyLearning: {
        minutesToday: { type: Number, default: 0 },
        lastReset: { type: Date, default: Date.now }
    },

    // Global Resume Pointer
    lastPlayed: {
        roadmapId: { type: mongoose.Schema.Types.ObjectId, ref: 'Roadmap' },
        moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module' },
        lessonId: String,
        lessonTitle: String,
        moduleTitle: String,
        thumbnail: String,
        progress: Number, // Module progress at that time
        timestamp: { type: Date, default: Date.now }
    },

    // Profile Metadata
    profile: {
        avatar: { type: String, default: '' },
        headline: { type: String, default: '' },
        bio: { type: String, default: '' },
        location: { type: String, default: '' },
        socialLinks: {
            github: String,
            linkedin: String,
            website: String,
            twitter: String
        },
        learningStyle: [{ type: String }]
    },

    // System Preferences
    preferences: {
        theme: { type: String, default: 'system' },
        notifications: { type: Boolean, default: true },
        publicProfile: { type: Boolean, default: true }
    },

    // Legacy/Misc
    subscriptions: {
        plan: { type: String, enum: ['free', 'pro', 'enterprise'], default: 'free' }
    },
    todos: [{
        text: String,
        completed: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now }
    }],
    bookmarkedNews: [{
        url: { type: String, required: true }, // Using URL as unique ID
        title: String,
        description: String,
        image: String,
        source: {
            name: String,
            url: String
        },
        publishedAt: Date,
        savedAt: { type: Date, default: Date.now }
    }],
    savedPosts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post'
    }],
    lessonNotes: {
        type: Map,
        of: String,
        default: {}
    },

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
