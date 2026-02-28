const mongoose = require('mongoose');
const User = require('./models/User');

mongoose.connect('mongodb+srv://Tharunkumar:MTK%4012b28@freshgoods.7azz85x.mongodb.net/LobboraDB?appName=FreshGoods')
    .then(async () => {
        const users = await User.find();
        let count = 0;
        for (const u of users) {
            for (const e of u.enrollments) {
                if (e.finalQuiz && e.finalQuiz.questions && e.finalQuiz.questions.length > 0) {
                    console.log(`Clearing malformed/fallback quiz ALWAYS for user ${u.username}`);
                    e.finalQuiz = undefined;
                    count++;
                }
            }
            if (count > 0) {
                await u.save();
                console.log(`Saved User Updates: ${u.username}`);
            }
            count = 0;
        }

        console.log("Done clearing quizzes.");
        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
