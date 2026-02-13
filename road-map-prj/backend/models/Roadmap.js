const mongoose = require('mongoose');

// 1. Pack Schema (The "Columns" in comparison view)
const PackSchema = new mongoose.Schema({
    type: { type: String, required: true }, // "Self-Paced", "Bootcamp", "Senior Track"
    isRecommended: { type: Boolean, default: false },

    // Comparison Metrics
    duration: { type: String }, // "6 Months"
    level: { type: String }, // "Beginner", "Full", etc.
    depth: { type: String }, // "Foundation", "Job-Ready", "Mastery"

    // Tags & Badges
    careerTags: [{ type: String }], // ["Frontend", "Junior Dev"]
    industryDemand: { type: String }, // "High", "Moderate"
    mentorSupport: { type: String }, // "Community", "Weekly 1-on-1"

    // Content - RELATIONAL LINK
    modules: [{
        module: { type: mongoose.Schema.Types.ObjectId, ref: 'Module' },
        status: { type: String, default: 'locked' }, // 'locked', 'in-progress', 'completed' (User specific context could go here or UserProgress model)
    }]
});

// 2. Roadmap Schema (Root)
const RoadmapSchema = new mongoose.Schema({
    title: { type: String, required: true }, // "Full Stack Developer"
    description: { type: String },

    // New Flag
    isLaunch: { type: Boolean, default: false },
    enrolledCount: { type: Number, default: 0 },

    // Linked Events (IDs referencing Events collection if we had one, or just strings for now)
    events: [{ type: String }],

    // Master Registry of Modules (The "Total Curriculum")
    modules: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Module' }],

    // The variations of this roadmap
    packs: [PackSchema],

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Roadmap', RoadmapSchema);
