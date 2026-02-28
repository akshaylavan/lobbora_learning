const mongoose = require('mongoose');
const Roadmap = require('./models/Roadmap');
const Module = require('./models/Module');
const User = require('./models/User');

mongoose.connect('mongodb+srv://Tharunkumar:MTK%4012b28@freshgoods.7azz85x.mongodb.net/LobboraDB?appName=FreshGoods')
    .then(async () => {
        // 1. Update Roadmaps
        const roadmaps = await Roadmap.find();
        const packSizes = {};

        for (const r of roadmaps) {
            console.log(`Updating Roadmap: ${r.title}`);
            for (const p of r.packs) {
                if (p.type === 'Self-Paced' || p.type.toLowerCase().includes('beginner')) {
                    if (p.modules.length > 3) {
                        console.log(`Trimming Roadmap Pack ${p.type} to 3 modules`);
                        p.modules = p.modules.slice(0, 3);
                    }
                    packSizes[p._id.toString()] = 3;
                } else if (p.type === 'Bootcamp' || p.type.toLowerCase().includes('advanced')) {
                    if (p.modules.length > 5) {
                        console.log(`Trimming Roadmap Pack ${p.type} to 5 modules`);
                        p.modules = p.modules.slice(0, 5);
                    }
                    packSizes[p._id.toString()] = 5;
                }
            }
            await r.save();
        }

        // 2. Update Enrollments
        const users = await User.find();
        for (const u of users) {
            let userUpdated = false;
            for (const e of u.enrollments) {
                const activePackId = e.activeTrack || e.pack;
                if (activePackId && packSizes[activePackId.toString()]) {
                    const expectedSize = packSizes[activePackId.toString()];
                    if (e.moduleProgress.length > expectedSize) {
                        console.log(`Trimming User Enrollment ${e._id} moduleProgress to ${expectedSize}`);
                        e.moduleProgress = e.moduleProgress.slice(0, expectedSize);
                        userUpdated = true;

                        // Recalculate if it's considered done
                        const allDone = e.moduleProgress.every(mp => mp.status === 'completed');
                        if (allDone && e.enrollmentStatus === 'active') {
                            e.enrollmentStatus = 'quiz-pending';
                            e.progressPercentage = 100;
                            console.log(`User finished their track. Quiz pending!`);
                        }
                    }
                }
            }
            if (userUpdated) {
                await u.save();
                console.log(`Saved User Updates: ${u.username}`);
            }
        }

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
