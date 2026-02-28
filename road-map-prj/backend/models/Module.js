const mongoose = require('mongoose');

// 1. Lesson Schema (Leaf Node - embedded in Module)
const LessonSchema = new mongoose.Schema({
    title: { type: String, required: true },
    youtubeLink: { type: String }, // Optional video link
    duration: { type: String }, // e.g. "10:05"
    completed: { type: Boolean, default: false } // Default state
});

const ModuleSchema = new mongoose.Schema({
    // Core Identity
    id: { type: String, required: true, unique: true }, // logical ID: "html", "react-hooks"
    title: { type: String, required: true },
    shortTitle: { type: String },
    description: { type: String },

    // Metadata
    icon: { type: String }, // Material icon name
    color: { type: String }, // tailwind color name e.g. "blue"

    // Stats
    totalLessons: { type: Number, default: 0 },
    estimatedTime: { type: String }, // "5 Hours"
    level: { type: String }, // "Beginner"

    // Educational Content
    whyLearn: { type: String },
    curriculum: [LessonSchema], // Nested Lessons
    project: { type: String },
    interviewQuestions: [{ type: String }],

    discordRoles: [{
        roleName: { type: String, required: true },
        link: { type: String, required: true }
    }],

    syntaxReferences: [{
        title: { type: String, required: true },
        link: { type: String, required: true },
        icon: { type: String }
    }],

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Module', ModuleSchema);
