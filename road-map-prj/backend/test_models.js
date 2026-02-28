require('dotenv').config();

async function checkModels() {
    const API_KEY = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            const errBody = await response.text();
            throw new Error(`Gemini API returned ${response.status}: ${errBody}`);
        }

        const data = await response.json();
        console.log("Available Models:");
        data.models.forEach(model => {
            if (model.supportedGenerationMethods.includes("generateContent")) {
                console.log(model.name);
            }
        });

    } catch (error) {
        console.error("Test Failed:", error);
    }
}

checkModels();
