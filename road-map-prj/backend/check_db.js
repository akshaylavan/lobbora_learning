const mongoose = require('mongoose');
const Roadmap = require('./models/Roadmap');
const Module = require('./models/Module');

mongoose.connect('mongodb+srv://Tharunkumar:MTK%4012b28@freshgoods.7azz85x.mongodb.net/LobboraDB?appName=FreshGoods')
    .then(async () => {
        const roadmaps = await Roadmap.find().populate('packs.modules.module');
        roadmaps.forEach(r => {
            console.log(`Roadmap: ${r.title}`);
            r.packs.forEach(p => {
                console.log(`  Pack: ${p.type} (${p.depth}) - ${p.modules.length} modules`);
                p.modules.forEach((m, idx) => {
                    console.log(`    Module ${idx + 1}: ${m.module.title} | status: ${m.status}`);
                });
            });
        });
        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
