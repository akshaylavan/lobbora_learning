const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const MONGO_URI = "mongodb+srv://Tharunkumar:MTK%4012b28@freshgoods.7azz85x.mongodb.net/LobboraDB?appName=FreshGoods";

mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.log(err));

const seedAdmin = async () => {
    try {
        const adminExists = await User.findOne({ username: 'Akshay' });
        if (adminExists) {
            console.log('Admin already exists');
        } else {
            const admin = new User({
                username: 'Akshay',
                password: '1234',
                role: 'admin',
                name: 'Akshay',
                email: 'akshay@lobbora.com'
            });
            await admin.save();
            console.log('Admin Created Successfully');
        }

        const studentExists = await User.findOne({ username: 'student' });
        if (studentExists) {
            console.log('Student "student" already exists');
        } else {
            const student = new User({
                username: 'student',
                password: '1234',
                role: 'student',
                name: 'Student User',
                email: 'student@lobbora.com'
            });
            await student.save();
            console.log('Student "student" Created Successfully');
        }

        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

seedAdmin();
