require('dotenv').config();

async function testGemini() {
    const topic = "Full Stack Developer";
    const level = "Beginner";
    const lessonTitles = ["HTML Basics", "CSS Fundamentals", "JavaScript Intro"];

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

        if (!response.ok) {
            const errBody = await response.text();
            throw new Error(`Gemini API returned ${response.status}: ${errBody}`);
        }

        const data = await response.json();
        console.log("Raw output:");
        console.log(data.candidates[0].content.parts[0].text.substring(0, 200) + "...");

        let text = data.candidates[0].content.parts[0].text;
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        const quizQuestions = JSON.parse(text);

        console.log("Success! Generated", quizQuestions.length, "questions.");
    } catch (error) {
        console.error("Test Failed:", error);
    }
}

testGemini();
