require('dotenv').config({ path: '../.env' }); // Adjust path to .env
const mongoose = require('mongoose');
const Roadmap = require('../models/Roadmap');
const Module = require('../models/Module'); // Import Module model

const seedRoadmaps = async () => {
    try {
        console.log('Connecting to MongoDB...');
        const MONGO_URI = process.env.MONGO_URI || "mongodb+srv://Tharunkumar:MTK%4012b28@freshgoods.7azz85x.mongodb.net/LobboraDB?appName=FreshGoods";
        await mongoose.connect(MONGO_URI);
        console.log('Connected!');

        console.log('Clearing existing roadmaps and modules...');
        await Roadmap.deleteMany({});
        await Module.deleteMany({});

        // 1. Create Modules (Standalone)
        const modulesData = [
            {
                id: "html",
                title: "HTML5 Semantic Structure",
                shortTitle: "HTML",
                totalLessons: 8,
                icon: "html",
                color: "orange",
                description: "Master the backbone of the web. Learn semantic tags, accessibility standards, and SEO best practices.",
                whyLearn: "HTML is the foundation of every website. Understanding semantic HTML is crucial for accessibility and SEO.",
                level: "Beginner",
                estimatedTime: "5 Hours",
                curriculum: [
                    { title: "HTML Basics", completed: true },
                    { title: "Semantic Elements", completed: true },
                    { title: "Forms and Inputs", completed: true },
                    { title: "Accessibility (A11y)", completed: true },
                    { title: "SEO Fundamentals", completed: true }
                ],
                project: "Personal Portfolio Structure"
            },
            {
                id: "css",
                title: "Advanced CSS & Layouts",
                shortTitle: "CSS",
                totalLessons: 12,
                icon: "css",
                color: "blue",
                description: "Flexbox, Grid, Animations, and responsive design systems. Create beautiful layouts without frameworks.",
                whyLearn: "CSS brings life to the web. Mastering layouts and responsiveness is key to modern frontend development.",
                level: "Intermediate",
                estimatedTime: "10 Hours",
                curriculum: [
                    { title: "Box Model & Selectors", completed: true },
                    { title: "Flexbox Mastery", completed: true },
                    { title: "Grid Layouts", completed: true },
                    { title: "Responsive Design", completed: true },
                    { title: "Animations & Transitions", completed: true }
                ],
                project: "Responsive Landing Page"
            },
            {
                id: "javascript",
                title: "JavaScript ES6+",
                shortTitle: "JS",
                totalLessons: 20,
                icon: "javascript",
                color: "yellow",
                description: "The language of the web. Closures, Async/Await, DOM manipulation, and modern syntax patterns.",
                whyLearn: "JavaScript is the engine of modern web development. It allows you to build interactive and dynamic applications.",
                level: "Intermediate",
                estimatedTime: "25 Hours",
                curriculum: [
                    { title: "Variables & Data Types", completed: true },
                    { title: "Functions & Scope", completed: true },
                    { title: "DOM Manipulation", completed: true },
                    { title: "ES6+ Features", completed: true },
                    { title: "Async/Await & Promises", completed: false },
                    { title: "Event Loop", completed: false }
                ],
                interviewQuestions: [
                    "What is Hoisting?",
                    "Explain 'this' keyword",
                    "Closures explained?",
                    "Event Bubbling vs Capturing"
                ],
                project: "Interactive Todo List"
            },
            {
                id: "react",
                title: "React & State Management",
                shortTitle: "React",
                totalLessons: 18,
                icon: "code",
                color: "cyan",
                description: "Component lifecycle, Hooks (useState, useEffect), Context API, and Redux Toolkit.",
                whyLearn: "React is the most popular frontend library. It changes how you think about UI as components.",
                level: "Advanced",
                estimatedTime: "30 Hours",
                curriculum: [
                    { title: "JSX & Components", completed: false },
                    { title: "Props & State", completed: false },
                    { title: "Hooks (useState, useEffect)", completed: false },
                    { title: "Context API", completed: false },
                    { title: "Redux Toolkit", completed: false }
                ],
                project: "E-commerce Dashboard"
            },
            {
                id: "node",
                title: "Node.js & Express",
                shortTitle: "Node",
                totalLessons: 15,
                icon: "dns",
                color: "green",
                description: "Server-side JavaScript, REST APIs, Middleware, and Authentication with JWT.",
                whyLearn: "Node.js allows you to use JavaScript on the server. Build scalable backends and APIs.",
                level: "Advanced",
                estimatedTime: "20 Hours",
                curriculum: [
                    { title: "Node.js Basics", completed: false },
                    { title: "Express Framework", completed: false },
                    { title: "REST API Design", completed: false },
                    { title: "Authentication (JWT)", completed: false },
                    { title: "Middleware", completed: false }
                ],
                project: "RESTful API for Blog"
            },
            {
                id: "database",
                title: "Database Design",
                shortTitle: "DB",
                totalLessons: 10,
                icon: "storage",
                color: "purple",
                description: "SQL vs NoSQL, schema design, normalization, and aggregation pipelines in MongoDB.",
                whyLearn: "Data persistence is crucial. Learn how to store, structure, and retrieve data efficiently.",
                level: "Advanced",
                estimatedTime: "15 Hours",
                curriculum: [
                    { title: "SQL vs NoSQL", completed: false },
                    { title: "MongoDB Basics", completed: false },
                    { title: "Schema Design", completed: false },
                    { title: "Aggregation Pipelines", completed: false }
                ],
                project: "Data Dashboard"
            }
        ];

        // Insert Modules and get documents (with _ids)
        const createdModules = await Module.insertMany(modulesData);
        console.log(`Created ${createdModules.length} modules.`);

        // Map IDs for easy access
        const moduleMap = {};
        createdModules.forEach(mod => {
            moduleMap[mod.id] = mod._id;
        });

        // 2. Create Roadmap with References
        const fullStackRoadmap = {
            title: "Full Stack Developer",
            description: "Become a proficient Full Stack Developer by mastering both frontend and backend technologies.",
            events: ["evt-001", "evt-002"],
            isLaunch: false,
            modules: createdModules.map(m => m._id), // Master Registry: ALL Modules
            packs: [
                {
                    type: "Self-Paced",
                    isRecommended: true,
                    duration: "6 Months",
                    level: "Full",
                    depth: "Job-Ready",
                    careerTags: ["Full Stack", "Frontend", "Backend"],
                    industryDemand: "High",
                    mentorSupport: "Community",
                    modules: [
                        { module: moduleMap["html"], status: "completed" },
                        { module: moduleMap["css"], status: "completed" },
                        { module: moduleMap["javascript"], status: "in-progress" },
                        { module: moduleMap["react"], status: "locked" },
                        { module: moduleMap["node"], status: "locked" },
                        { module: moduleMap["database"], status: "locked" }
                    ]
                },
                {
                    type: "Bootcamp",
                    isRecommended: false,
                    duration: "3 Months",
                    level: "Intensive",
                    depth: "Job-Ready",
                    careerTags: ["Full Stack", "Junior Dev"],
                    industryDemand: "High",
                    mentorSupport: "Daily Standups",
                    modules: [
                        { module: moduleMap["html"], status: "completed" },
                        { module: moduleMap["css"], status: "completed" },
                        { module: moduleMap["javascript"], status: "in-progress" },
                        { module: moduleMap["react"], status: "unlocked" }, // Available
                        { module: moduleMap["node"], status: "locked" },
                        { module: moduleMap["database"], status: "locked" }
                    ]
                },
                {
                    type: "Senior Track",
                    isRecommended: false,
                    duration: "4 Months",
                    level: "Advanced",
                    depth: "Mastery",
                    careerTags: ["Senior Dev", "Architect"],
                    industryDemand: "Very High",
                    mentorSupport: "Weekly 1-on-1",
                    modules: [
                        { module: moduleMap["html"], status: "completed" },
                        { module: moduleMap["css"], status: "completed" },
                        { module: moduleMap["javascript"], status: "completed" },
                        { module: moduleMap["react"], status: "unlocked" },
                        { module: moduleMap["node"], status: "unlocked" },
                        { module: moduleMap["database"], status: "unlocked" }
                    ]
                }
            ]
        };

        await Roadmap.create(fullStackRoadmap);
        console.log('Roadmap seeded successfully!');

    } catch (error) {
        console.error('Error seeding roadmaps:', error);
    } finally {
        mongoose.connection.close();
    }
};

seedRoadmaps();
