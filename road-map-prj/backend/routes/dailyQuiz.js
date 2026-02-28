const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Roadmap = require('../models/Roadmap');
const Module = require('../models/Module');
const mongoose = require('mongoose');
require('dotenv').config();

// --- Middleware (Reused from user.js - could be centralized) ---
const getUser = async (req, res, next) => {
    const username = req.query.username || req.body.username;
    if (!username) return res.status(400).json({ message: 'Username required' });

    try {
        const user = await User.findOne({ username })
            .populate('enrollments.roadmap')
            .populate('enrollments.moduleProgress.module');

        if (!user) return res.status(404).json({ message: 'User not found' });
        req.user = user;
        next();
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Fallback Questions if API fails
const FALLBACK_QUESTIONS = [
    {
        question: "Which of the following is a JavaScript data type?",
        options: ["String", "Div", "H1", "Table"],
        correctAnswer: "String",
        topic: "JavaScript Basics"
    },
    {
        question: "What does HTML stand for?",
        options: ["Hyper Text Markup Language", "High Tech Modern Language", "Hyper Transfer Mark Language", "Home Tool Markup Language"],
        correctAnswer: "Hyper Text Markup Language",
        topic: "Web Development"
    },
    {
        question: "In React, what is used to manage state in a functional component?",
        options: ["useState", "this.state", "setState", "state()"],
        correctAnswer: "useState",
        topic: "React"
    },
    {
        question: "Which method is used to add an element to the end of an array in JavaScript?",
        options: ["push()", "pop()", "shift()", "unshift()"],
        correctAnswer: "push()",
        topic: "JavaScript"
    }
];

// --- Helper: Generate Quiz with Gemini ---
async function generateQuizFromGemini(topic) {
    const API_KEY = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

    const prompt = `Generate 1 multiple choice quiz question about "${topic}". 
    The question should be suitable for a student learning this topic.
    Return ONLY a raw JSON object (no markdown formatting, no backticks) with the following structure:
    {
        "question": "The question text?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctAnswer": "The exact text of the correct option"
    }`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        if (!response.ok) {
            throw new Error(`Gemini API returned ${response.status}`);
        }

        const data = await response.json();

        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error("No candidates returned from Gemini");
        }

        let text = data.candidates[0].content.parts[0].text;
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        const quiz = JSON.parse(text);
        return quiz;

    } catch (error) {
        console.error("Quiz Generation Failed (Using Fallback):", error.message);
        // Return a random fallback question
        const random = FALLBACK_QUESTIONS[Math.floor(Math.random() * FALLBACK_QUESTIONS.length)];
        return {
            question: random.question,
            options: random.options,
            correctAnswer: random.correctAnswer,
            topic: topic
        };
    }
}

// --- Routes ---

// @route   GET /api/daily-quiz
// @desc    Get user's daily quiz status and question (generate if needed)
router.get('/', getUser, async (req, res) => {
    try {
        // 1. Check if quiz already generated for today
        const now = new Date();
        const lastGenerated = req.user.dailyQuiz?.generatedDate ? new Date(req.user.dailyQuiz.generatedDate) : null;

        const isSameDay = lastGenerated &&
            now.getDate() === lastGenerated.getDate() &&
            now.getMonth() === lastGenerated.getMonth() &&
            now.getFullYear() === lastGenerated.getFullYear();

        if (isSameDay) {
            // Return existing quiz (hide answer if not solved)
            const quiz = req.user.dailyQuiz;
            return res.json({
                streak: req.user.streak,
                quiz: {
                    ...quiz.toObject(),
                    correctAnswer: quiz.solved ? quiz.correctAnswer : undefined
                }
            });
        }

        // 2. Generate New Quiz
        let currentTopic = "General Computer Science";
        const enrollment = req.user.enrollments.find(e => e.enrollmentStatus === 'active');

        if (enrollment) {
            const activeModuleConf = enrollment.moduleProgress.find(mp => mp.status === 'in-progress' || mp.status === 'unlocked');
            if (activeModuleConf && activeModuleConf.module && activeModuleConf.module.title) {
                currentTopic = activeModuleConf.module.title;
            } else if (enrollment.roadmap) {
                currentTopic = enrollment.roadmap.title || "Software Engineering";
            }
        }

        console.log(`Generating quiz for topic: ${currentTopic}`);
        const generatedQuiz = await generateQuizFromGemini(currentTopic);

        if (!generatedQuiz) {
            return res.status(500).json({ message: "Failed to generate quiz. Please try again later." });
        }

        // 3. Streak Check (Reset if missed yesterday)
        if (req.user.streak.lastQuizDate) {
            const lastQuizDate = new Date(req.user.streak.lastQuizDate);
            const yesterday = new Date(now);
            yesterday.setDate(now.getDate() - 1);

            const wasYesterday = yesterday.getDate() === lastQuizDate.getDate() &&
                yesterday.getMonth() === lastQuizDate.getMonth() &&
                yesterday.getFullYear() === lastQuizDate.getFullYear();

            if (!wasYesterday) {
                req.user.streak.current = 0;
            }
        }

        // Save to User
        req.user.dailyQuiz = {
            question: generatedQuiz.question,
            options: generatedQuiz.options,
            correctAnswer: generatedQuiz.correctAnswer,
            topic: currentTopic,
            generatedDate: now,
            solved: false
        };

        await req.user.save();

        res.json({
            streak: req.user.streak,
            quiz: {
                question: req.user.dailyQuiz.question,
                options: req.user.dailyQuiz.options,
                topic: req.user.dailyQuiz.topic,
                generatedDate: req.user.dailyQuiz.generatedDate,
                solved: false
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/daily-quiz/submit
// @desc    Submit answer for daily quiz
router.post('/submit', getUser, async (req, res) => {
    const { answer } = req.body;

    if (!req.user.dailyQuiz || !req.user.dailyQuiz.generatedDate) {
        return res.status(400).json({ message: "No active quiz found." });
    }

    if (req.user.dailyQuiz.solved) {
        return res.status(400).json({ message: "Quiz already solved today." });
    }

    const isCorrect = answer === req.user.dailyQuiz.correctAnswer;

    if (isCorrect) {
        req.user.dailyQuiz.solved = true;

        // --- STREAK LOGIC ---
        const now = new Date();

        // 1. Get current streak values safely
        let currentStreak = 0;
        let maxStreak = 0;

        // Handle migration from Number -> Object
        if (typeof req.user.streak === 'number') {
            currentStreak = req.user.streak;
            maxStreak = req.user.streak;
        } else if (req.user.streak && typeof req.user.streak === 'object') {
            currentStreak = req.user.streak.current || 0;
            maxStreak = req.user.streak.max || 0;
        }

        // 2. Increment
        currentStreak += 1;
        if (currentStreak > maxStreak) {
            maxStreak = currentStreak;
        }

        // 3. Force Mongoose to Accept New Object Structure
        const newStreakData = {
            current: currentStreak,
            max: maxStreak,
            lastQuizDate: now
        };

        // Completely replace the property to avoid type conflict errors
        req.user.streak = undefined; // clear first
        req.user.streak = newStreakData;

        // Tell Mongoose this field definitely changed, regardless of schema
        req.user.markModified('streak');

        await req.user.save();

        return res.json({
            correct: true,
            streak: newStreakData,
            message: "Correct! Streak updated."
        });
    } else {
        return res.json({
            correct: false,
            message: "Incorrect. Try again!"
        });
    }
});

module.exports = router;
