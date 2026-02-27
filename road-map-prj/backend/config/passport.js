const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done(err, null);
    }
});

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "http://localhost:5000/api/auth/google/callback"
},
    async (accessToken, refreshToken, profile, done) => {
        try {
            // Check if user already exists
            let user = await User.findOne({ googleId: profile.id });

            if (user) {
                // Update tokens on every login
                user.googleAccessToken = accessToken;
                if (refreshToken) user.googleRefreshToken = refreshToken;
                await user.save();
                return done(null, user);
            }

            // Check if user with same email exists
            const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
            if (email) {
                user = await User.findOne({ email });
                if (user) {
                    // Link Google ID and save tokens
                    user.googleId = profile.id;
                    user.googleAccessToken = accessToken;
                    if (refreshToken) user.googleRefreshToken = refreshToken;

                    await user.save();
                    return done(null, user);
                }
            }

            // Create new user
            // Generate a username from email or name
            let username = email ? email.split('@')[0] : profile.displayName.replace(/\s+/g, '').toLowerCase();

            // Ensure username is unique
            let existingUser = await User.findOne({ username });
            if (existingUser) {
                username = `${username}_${profile.id.slice(-4)}`;
            }

            user = new User({
                googleId: profile.id,
                username: username,
                email: email,
                name: profile.displayName,
                role: 'student', // Default as requested
                profile: {
                    avatar: profile.photos && profile.photos[0] ? profile.photos[0].value : ''
                },
                googleAccessToken: accessToken,
                googleRefreshToken: refreshToken
            });

            await user.save();
            done(null, user);

        } catch (err) {
            console.error('Google Auth Error:', err);
            done(err, null);
        }
    }));

module.exports = passport;
