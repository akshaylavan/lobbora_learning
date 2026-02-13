const mongoose = require('mongoose');
const User = require('./models/User');
const Post = require('./models/Post');

require('dotenv').config();

const MONGO_URI = "mongodb+srv://Tharunkumar:MTK%4012b28@freshgoods.7azz85x.mongodb.net/LobboraDB?appName=FreshGoods";

const seedPosts = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected');

        // Find a user to be the author
        const user = await User.findOne();
        if (!user) {
            console.log('No user found to assign posts to. Create a user first.');
            process.exit(1);
        }

        // Clear existing posts? Maybe not, just add new ones or clear if many.
        // await Post.deleteMany({}); 

        const posts = [
            {
                author: user._id,
                title: "Best resources for learning MERN Stack?",
                content: "I'm starting my journey with MERN. Any recommendations for advanced projects beyond a simple todo app? I want to build something that really challenges me.",
                type: 'question',
                tags: ['mern', 'react', 'nodejs'],
                upvotes: [user._id]
            },
            {
                author: user._id,
                title: "Understanding React 19 Actions",
                content: "React 19 actions are a game changer for form handling. Here is a quick breakdown of how useActionState simplifies pending states...",
                type: 'discussion',
                tags: ['react', 'frontend'],
                media: {
                    imageUrl: "https://miro.medium.com/v2/resize:fit:1200/1*y6C4nSvy2Woe0m7bWEn4BA.png"
                }
            },
            {
                author: user._id,
                title: "My Open Source Project: DevTrack",
                content: "Built a developer productivity tracker using Rust and Tauri. Would love some feedback!",
                type: 'resource',
                tags: ['rust', 'opensource'],
                media: {
                    linkUrl: "https://github.com/example/devtrack"
                }
            }
        ];

        for (const p of posts) {
            const newPost = await Post.create(p);
            console.log(`Created post: ${newPost.title}`);
        }

        console.log('Seeding Complete');
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedPosts();
