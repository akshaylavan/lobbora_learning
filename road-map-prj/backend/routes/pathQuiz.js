const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Roadmap = require('../models/Roadmap');
const Module = require('../models/Module');
require('dotenv').config();

// Middleware to get user & populate data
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

// --- Helper: Generate Quiz with Gemini ---
async function generatePathQuiz(topic, level, lessonTitles) {
    // The previous Gemini API Key was disabled by Google due to being leaked.
    // Ensure you add GEMINI_API_KEY=your_new_key_here to your backend/.env file!
    const API_KEY = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

    const prompt = `Generate exactly 30 multiple choice quiz questions about "${topic}" at a "${level}" level.
    The quiz should cover the following topics/lessons: ${lessonTitles.join(', ')}.
    Return ONLY a raw JSON array of objects (no markdown formatting, no backticks).
    Example format:
    [
        {
            "question": "The question text?",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correctAnswer": "The exact text of the correct option"
        },
        ... (29 more)
    ]`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        if (!response.ok) throw new Error(`Gemini API returned ${response.status}`);

        const data = await response.json();
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error("No candidates returned from Gemini");
        }

        let text = data.candidates[0].content.parts[0].text;
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        const quizQuestions = JSON.parse(text);
        if (!Array.isArray(quizQuestions)) {
            throw new Error("Gemini did not return an array");
        }

        // Ensure returning at most 30, at least 25 or whatever was generated
        return quizQuestions.slice(0, 30);
    } catch (error) {
        console.error("Path Quiz Generation Failed:", error.message);
        // Fallback or retry? For now, primitive fallback with 1 question
        return [
            {
                question: "What is a key concept of " + topic + "?",
                options: ["Option A", "Option B", "Option C", "Option D"],
                correctAnswer: "Option A"
            }
        ];
    }
}

// @route   GET /api/path-quiz/:enrollmentId
// @desc    Get or generate the final quiz for a completed path
router.get('/:enrollmentId', getUser, async (req, res) => {
    try {
        const enrollment = req.user.enrollments.id(req.params.enrollmentId);
        if (!enrollment) return res.status(404).json({ message: "Enrollment not found" });

        if (enrollment.enrollmentStatus !== 'quiz-pending' && enrollment.enrollmentStatus !== 'completed') {
            return res.status(400).json({ message: "Path is not yet ready for final quiz." });
        }

        // If already generated, return existing quiz (without correct answers if not submitted? Wait, we can send it or check on server)
        if (enrollment.finalQuiz && enrollment.finalQuiz.questions && enrollment.finalQuiz.questions.length > 0) {
            const quizData = enrollment.finalQuiz.toObject();
            // Hide answers if not submitted
            if (!quizData.submitted) {
                quizData.questions.forEach(q => {
                    delete q.correctAnswer;
                });
            }
            return res.json(quizData);
        }

        // Generate the quiz
        const title = enrollment.roadmap?.title || "Technology";
        const level = enrollment.roadmap?.difficulty || "Beginner";

        let lessonTitles = [];
        enrollment.moduleProgress.forEach(mp => {
            if (mp.module && mp.module.title) lessonTitles.push(mp.module.title);
            if (mp.module && mp.module.curriculum) {
                mp.module.curriculum.forEach(l => lessonTitles.push(l.title));
            }
        });

        // Dedup and limit
        lessonTitles = [...new Set(lessonTitles)].slice(0, 20);

        const generatedQuestions = await generatePathQuiz(title, level, lessonTitles);

        enrollment.finalQuiz = {
            generatedDate: new Date(),
            questions: generatedQuestions,
            score: 0,
            passed: false,
            submitted: false
        };

        await req.user.save();

        const responseData = enrollment.finalQuiz.toObject();
        responseData.questions.forEach(q => { delete q.correctAnswer; });

        res.json(responseData);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/path-quiz/:enrollmentId/submit
// @desc    Submit answers for the path final quiz
router.post('/:enrollmentId/submit', getUser, async (req, res) => {
    try {
        const { answers } = req.body; // array of answers mapped to question index
        const enrollment = req.user.enrollments.id(req.params.enrollmentId);

        if (!enrollment || !enrollment.finalQuiz || !enrollment.finalQuiz.questions) {
            return res.status(400).json({ message: "No active quiz found." });
        }

        if (enrollment.finalQuiz.submitted) {
            return res.status(400).json({ message: "Quiz already submitted." });
        }

        let correctCount = 0;
        const total = enrollment.finalQuiz.questions.length;

        // Grade
        enrollment.finalQuiz.questions.forEach((q, idx) => {
            const userAns = answers[idx];
            q.userAnswer = userAns;
            if (userAns === q.correctAnswer) {
                correctCount++;
            }
        });

        // Score ratio based on 100 max
        const score = Math.round((correctCount / total) * 100);
        const passed = score >= 50; // simple threshold

        enrollment.finalQuiz.score = score;
        enrollment.finalQuiz.passed = passed;
        enrollment.finalQuiz.submitted = true;

        if (passed) {
            enrollment.enrollmentStatus = 'completed';
            enrollment.completedAt = new Date();
            req.user.xp += 500;
        } else {
            // DO NOT set enrollmentStatus to completed
            // User must retake to proceed
        }

        await req.user.save();

        const quizObj = enrollment.finalQuiz.toObject();
        res.json({
            score,
            passed,
            message: passed ? "Congratulations! Path completed." : "Quiz failed. Please review your answers and Try Again.",
            quiz: quizObj
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/path-quiz/:enrollmentId/retake
// @desc    Clear failed quiz to allow retake
router.post('/:enrollmentId/retake', getUser, async (req, res) => {
    try {
        const enrollment = req.user.enrollments.id(req.params.enrollmentId);
        if (!enrollment) return res.status(404).json({ message: "Enrollment not found" });

        if (enrollment.enrollmentStatus === 'completed') {
            return res.status(400).json({ message: "Path already completed." });
        }

        enrollment.finalQuiz = undefined; // Clear previous attempt
        await req.user.save();

        res.json({ message: "Ready for retake." });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
