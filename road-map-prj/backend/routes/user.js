const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Roadmap = require('../models/Roadmap');
const Module = require('../models/Module');

// Middleware to get user & populate data
const getUser = async (req, res, next) => {
    const username = req.query.username || req.body.username;
    if (!username) return res.status(400).json({ message: 'Username required' });

    try {
        const user = await User.findOne({ username })
            .populate({
                path: 'enrollments.roadmap',
                select: 'title description type difficulty duration'
            })
            // Create a deep populate for moduleProgress.module if needed by frontend
            .populate({
                path: 'enrollments.moduleProgress.module',
                select: 'title id duration estimatedTime'
            });

        if (!user) return res.status(404).json({ message: 'User not found' });
        req.user = user;
        next();
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @route   GET /api/user
// @desc    Get user profile
router.get('/', getUser, async (req, res) => {
    res.json(req.user);
});

// @route   GET /api/user/leaderboard/top
// @desc    Get top users by XP
router.get('/leaderboard/top', async (req, res) => {
    try {
        const topUsers = await User.find({ role: { $ne: 'admin' } })
            .select('name username xp profile.avatar role _id')
            .sort({ xp: -1 })
            .limit(3);
        res.json(topUsers);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Helper to unlock next module
const unlockNextModule = async (enrollment, currentModuleId, pack) => {
    const currentIndex = enrollment.moduleProgress.findIndex(mp => mp.module && mp.module._id.toString() === currentModuleId);

    if (currentIndex !== -1 && currentIndex < enrollment.moduleProgress.length - 1) {
        const nextModProgress = enrollment.moduleProgress[currentIndex + 1];

        if (nextModProgress.status === 'locked') {
            nextModProgress.status = 'unlocked';

            // Dynamic Total Lessons Update
            // Fetch the next module to get its lesson count
            const nextModuleId = nextModProgress.module;
            const nextModuleDoc = await Module.findById(nextModuleId);
            const nextLessonsCount = nextModuleDoc?.curriculum?.length || 0;

            enrollment.totalLessons += nextLessonsCount;
            console.log(`Unlocked module ${nextModuleId}. Added ${nextLessonsCount} lessons to total.`);
        }
    } else {
        // Last module finished?
        const allDone = enrollment.moduleProgress.every(mp => mp.status === 'completed');
        if (allDone) {
            enrollment.enrollmentStatus = 'quiz-pending';
            enrollment.progressPercentage = 100;
            console.log("Enrollment ready for final quiz!");
        }
    }
};

// @route   POST /api/user/enroll
// @desc    Enroll in a roadmap track
router.post('/enroll', getUser, async (req, res) => {
    const { roadmapId, packId } = req.body;

    if (!roadmapId || !packId) {
        return res.status(400).json({ message: 'Roadmap ID and Pack ID are required' });
    }

    try {
        // 1. Check duplicate enrollment
        const existingActive = req.user.enrollments.find(e =>
            e.roadmap._id.toString() === roadmapId &&
            (e.enrollmentStatus === 'active' || e.enrollmentStatus === 'quiz-pending')
        );

        if (existingActive) {
            return res.status(400).json({ message: 'You already have an active track for this roadmap. Please finish it first.' });
        }

        const alreadyCompletedThisPack = req.user.enrollments.find(e =>
            e.roadmap._id.toString() === roadmapId &&
            e.activeTrack.toString() === packId &&
            e.enrollmentStatus === 'completed'
        );

        if (alreadyCompletedThisPack) {
            return res.status(400).json({ message: 'You have already completed this track.' });
        }

        // 2. Fetch Roadmap & Pack Details
        const roadmapDoc = await Roadmap.findById(roadmapId).populate({
            path: 'packs.modules.module',
            model: 'Module'
        });

        if (!roadmapDoc) return res.status(404).json({ message: 'Roadmap not found' });

        const pack = roadmapDoc.packs.id(packId);
        if (!pack) return res.status(404).json({ message: 'Pack not found' });

        // 3. Prepare Enrollment Data
        let initialTotalLessons = 0;

        // Map modules. Use status from PACK definition.
        const moduleProgressList = pack.modules.map((pm) => {
            const modDoc = pm.module;
            // Use the status defined in the pack (e.g. 'unlocked' for first 4 modules in Bootcamp)
            // If undefined, default to locked? Or use index fallback? 
            // Better to respect pack. If pack is all locked, maybe unlock first? 
            // For now, trust the pack configuration, but fallback to unlocking first if everything is locked?
            // User request suggests Bootcamp HAS 'unlocked' status in DB.
            const initialStatus = pm.status || 'locked';

            // Add to total lessons count if UNLOCKED
            if (initialStatus === 'unlocked' || initialStatus === 'in-progress' || initialStatus === 'completed') {
                initialTotalLessons += (modDoc.curriculum ? modDoc.curriculum.length : 0);
            }

            return {
                module: modDoc._id,
                status: initialStatus,
                completedLessons: [],
                lastAccessed: new Date()
            };
        });

        // Safety Clean: If TOTAL lessons is 0 (meaning everything was locked), forcing the first one to unlock?
        // The user requirements said "First module = unlocked". But "Bootcamp" implies batch unlocking.
        // Let's stick to: If Pack says unlocked, it's unlocked.
        // If NO modules are unlocked, we MUST unlock the first one to allow start.
        if (initialTotalLessons === 0 && moduleProgressList.length > 0) {
            console.log("Warning: Pack has no unlocked modules. Forcing first to unlock.");
            moduleProgressList[0].status = 'unlocked';
            const firstMod = pack.modules[0].module;
            initialTotalLessons += (firstMod.curriculum ? firstMod.curriculum.length : 0);
        }

        const newEnrollment = {
            roadmap: roadmapId,
            activeTrack: packId,
            enrollmentStatus: 'active',
            enrolledAt: new Date(),
            totalModules: pack.modules.length,
            totalLessons: initialTotalLessons, // Dynamic Total
            completedLessons: 0,
            progressPercentage: 0,
            moduleProgress: moduleProgressList
        };

        req.user.enrollments.push(newEnrollment);
        await Roadmap.findByIdAndUpdate(roadmapId, { $inc: { enrolledCount: 1 } });
        await req.user.save();

        const updatedUser = await User.findById(req.user._id)
            .populate('enrollments.roadmap')
            .populate('enrollments.moduleProgress.module');

        res.json(updatedUser);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/user/complete-lesson
// @desc    Mark lesson complete -> Aggregate Progress -> Unlock Next Module
router.post('/complete-lesson', getUser, async (req, res) => {
    const { moduleId, lessonId } = req.body;
    if (!moduleId || !lessonId) return res.status(400).json({ message: 'IDs required' });

    let enrollmentUpdated = false;

    try {
        for (const enrollment of req.user.enrollments) {
            if (enrollment.enrollmentStatus !== 'active') continue;

            const modProg = enrollment.moduleProgress.find(mp => mp.module && mp.module._id.toString() === moduleId);

            if (modProg) {
                // 1. Mark Lesson Complete
                if (!modProg.completedLessons.includes(lessonId)) {
                    modProg.completedLessons.push(lessonId);
                    enrollment.completedLessons += 1;
                    enrollmentUpdated = true;
                }

                // Recalculate % based on Dynamic Total
                if (enrollment.totalLessons > 0) {
                    enrollment.progressPercentage = Math.round((enrollment.completedLessons / enrollment.totalLessons) * 100);
                    // Cap at 100 just in case (e.g. if lessons changed)
                    if (enrollment.progressPercentage > 100) enrollment.progressPercentage = 100;
                }

                // 2. Check Module Completion
                const moduleDoc = await Module.findById(moduleId);
                const totalModLessons = moduleDoc?.curriculum?.length || 0;

                // Find Lesson Title for Last Played
                const currentLesson = moduleDoc?.curriculum?.find(l => l._id.toString() === lessonId);
                const lessonTitle = currentLesson?.title || "Lesson";

                if (modProg.completedLessons.length >= totalModLessons) {
                    if (modProg.status !== 'completed') {
                        modProg.status = 'completed';
                        enrollmentUpdated = true;
                        await unlockNextModule(enrollment, moduleId, null);
                    }
                } else {
                    if (modProg.status === 'locked' || modProg.status === 'unlocked') {
                        modProg.status = 'in-progress';
                        enrollmentUpdated = true;
                    }
                }

                // --- GAMIFICATION & STATS ---

                // 1. Streak Logic
                // 1. Streak Logic - MOVED TO DAILY QUIZ
                // We no longer track streak based on lesson completion alone.
                // It is now strictly tied to the Daily Quiz.
                const now = new Date();
                const lastReset = new Date(req.user.dailyLearning.lastReset);

                // Reset daily minutes if new day
                const isSameDay = now.getDate() === lastReset.getDate() &&
                    now.getMonth() === lastReset.getMonth() &&
                    now.getFullYear() === lastReset.getFullYear();

                if (!isSameDay) {
                    req.user.dailyLearning.minutesToday = 0;
                    req.user.dailyLearning.lastReset = now;
                }

                // 2. XP & Time
                req.user.dailyLearning.minutesToday += (currentLesson?.duration ? parseInt(currentLesson.duration) : 15);
                req.user.xp += 20;

                // 3. Last Played (Global Pointer)
                req.user.lastPlayed = {
                    roadmapId: enrollment.roadmap,
                    moduleId: moduleId,
                    lessonId: lessonId,
                    lessonTitle: lessonTitle,
                    moduleTitle: moduleDoc?.title || "Unit",
                    thumbnail: moduleDoc?.thumbnail || "",
                    progress: enrollment.progressPercentage,
                    timestamp: new Date()
                };
            }
        }

        if (enrollmentUpdated) {
            // Recalculate again in case unlock happened (totalLessons changed -> % changed)
            // We do it before saving. The unlock logic updates totalLessons. 
            // We should recalc percentage ONE LAST TIME.
            // Actually `unlockNextModule` modifies enrollment in place.
            // Let's ensure percentage is updated using the NEW totalLessons.
            for (const enrollment of req.user.enrollments) {
                if (enrollment.enrollmentStatus === 'active') {
                    if (enrollment.totalLessons > 0) {
                        enrollment.progressPercentage = Math.round((enrollment.completedLessons / enrollment.totalLessons) * 100);
                    }
                }
            }

            await req.user.save();
        }

        res.json(req.user);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/user/track-activity
// @desc    Update lastAccessed time & lastPlayed pointer WITHOUT completing lesson
router.post('/track-activity', getUser, async (req, res) => {
    const { moduleId, lessonId } = req.body;
    if (!moduleId || !lessonId) return res.status(400).json({ message: 'IDs required' });

    try {
        const moduleDoc = await Module.findById(moduleId);
        const currentLesson = moduleDoc?.curriculum?.find(l => l._id.toString() === lessonId);

        let enrollmentProgress = 0;
        let roadmapId = null;
        let enrollmentId = null;

        // Find relevant enrollment to get progress %
        // We use the already popped req.user to read state, but use updateOne to write state to avoid VersionError
        const enrollment = req.user.enrollments.find(e =>
            e.moduleProgress.some(mp => (mp.module?._id || mp.module._id).toString() === moduleId)
        );

        if (enrollment) {
            roadmapId = enrollment.roadmap?._id || enrollment.roadmap;
            enrollmentId = enrollment._id;
            enrollmentProgress = enrollment.progressPercentage;
        }

        // Prepare Global Pointer Data
        const lastPlayedData = {
            roadmapId: roadmapId,
            moduleId: moduleId,
            lessonId: lessonId,
            lessonTitle: currentLesson?.title || "Lesson",
            moduleTitle: moduleDoc?.title || "Unit",
            thumbnail: moduleDoc?.thumbnail || "",
            progress: enrollmentProgress,
            timestamp: new Date()
        };

        // Atomic Update to avoid concurrency/VersionError issues
        if (enrollmentId) {
            await User.updateOne(
                { _id: req.user._id, "enrollments._id": enrollmentId },
                {
                    $set: {
                        lastPlayed: lastPlayedData,
                        "enrollments.$.moduleProgress.$[mp].lastAccessed": new Date()
                    }
                },
                {
                    arrayFilters: [
                        { "mp.module": moduleId }
                    ]
                }
            );
        } else {
            // Just update lastPlayed if no enrollment linked (rare but possible)
            await User.updateOne(
                { _id: req.user._id },
                { $set: { lastPlayed: lastPlayedData } }
            );
        }

        // We return the payload we calculated, assuming success
        res.json({ message: 'Activity tracked', lastPlayed: lastPlayedData });

    } catch (err) {
        console.error("Track activity error:", err);
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/user/complete-module
// @desc    Force complete a module (Legacy / Admin / Special case)
router.post('/complete-module', getUser, async (req, res) => {
    const { moduleId } = req.body;
    try {
        for (const enrollment of req.user.enrollments) {
            if (enrollment.enrollmentStatus !== 'active') continue;

            const modProg = enrollment.moduleProgress.find(mp => mp.module && mp.module._id.toString() === moduleId);
            if (modProg) {
                modProg.status = 'completed';
                await unlockNextModule(enrollment, moduleId, null);
            }
        }
        await req.user.save();
        res.json(req.user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/user/bookmark
// @desc    Add a news article to bookmarks
router.post('/bookmark', getUser, async (req, res) => {
    const { article } = req.body;
    if (!article || !article.url) return res.status(400).json({ message: 'Article URL required' });

    try {
        // Check if already bookmarked
        const isBookmarked = req.user.bookmarkedNews.some(b => b.url === article.url);
        if (isBookmarked) {
            return res.status(400).json({ message: 'Article already bookmarked' });
        }

        req.user.bookmarkedNews.push({
            url: article.url,
            title: article.title,
            description: article.description,
            image: article.image,
            source: article.source,
            publishedAt: article.publishedAt
        });

        await req.user.save();
        res.json(req.user.bookmarkedNews);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   DELETE /api/user/bookmark
// @desc    Remove a news article from bookmarks
router.delete('/bookmark', getUser, async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ message: 'Article URL required' });

    try {
        req.user.bookmarkedNews = req.user.bookmarkedNews.filter(b => b.url !== url);
        await req.user.save();
        res.json(req.user.bookmarkedNews);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// --- Community Post Saving Routes ---

router.post('/save-post/:postId', getUser, async (req, res) => {
    try {
        const { postId } = req.params;

        // check if already saved
        if (req.user.savedPosts.includes(postId)) {
            return res.status(400).json({ message: 'Post already saved' });
        }

        req.user.savedPosts.push(postId);
        await req.user.save();

        res.json(req.user.savedPosts);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.delete('/save-post/:postId', getUser, async (req, res) => {
    try {
        const { postId } = req.params;

        req.user.savedPosts = req.user.savedPosts.filter(id => id.toString() !== postId);
        await req.user.save();

        res.json(req.user.savedPosts);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

// @route   DELETE /api/user/enroll
// @desc    Reset/Delete an enrollment (Student Reset)
router.delete('/enroll', getUser, async (req, res) => {
    const { roadmapId } = req.body;

    if (!roadmapId) return res.status(400).json({ message: 'Roadmap ID required' });

    try {
        // Find enrollment index
        const index = req.user.enrollments.findIndex(e =>
            (e.roadmap?._id || e.roadmap).toString() === roadmapId
        );

        if (index === -1) {
            return res.status(404).json({ message: 'Enrollment not found' });
        }

        // Remove from array
        req.user.enrollments.splice(index, 1);
        await req.user.save();

        // Decrement Roadmap count
        await Roadmap.findByIdAndUpdate(roadmapId, { $inc: { enrolledCount: -1 } });

        res.json(req.user);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

// @route   GET /api/users/:username
// @desc    Get user profile by username
router.get('/:username', async (req, res) => {
    try {
        const user = await User.findOne({ username: req.params.username })
            .select('-password') // Exclude password
            .populate({
                path: 'enrollments.roadmap',
                select: 'title description type difficulty'
            });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   PUT /api/users/:username
// @desc    Update user profile
router.put('/:username', async (req, res) => {
    try {
        const { name, email, profile } = req.body;

        const user = await User.findOne({ username: req.params.username });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Update basic fields
        if (name !== undefined) user.name = name;
        if (email !== undefined) user.email = email;

        // Update profile fields
        if (profile) {
            if (profile.avatar !== undefined) user.profile.avatar = profile.avatar;
            if (profile.headline !== undefined) user.profile.headline = profile.headline;
            if (profile.bio !== undefined) user.profile.bio = profile.bio;
            if (profile.location !== undefined) user.profile.location = profile.location;

            // Update social links
            if (profile.socialLinks) {
                if (profile.socialLinks.github !== undefined) {
                    user.profile.socialLinks.github = profile.socialLinks.github;
                }
                if (profile.socialLinks.linkedin !== undefined) {
                    user.profile.socialLinks.linkedin = profile.socialLinks.linkedin;
                }
                if (profile.socialLinks.website !== undefined) {
                    user.profile.socialLinks.website = profile.socialLinks.website;
                }
                if (profile.socialLinks.twitter !== undefined) {
                    user.profile.socialLinks.twitter = profile.socialLinks.twitter;
                }
            }
        }

        await user.save();

        // Return user without password
        const updatedUser = user.toObject();
        delete updatedUser.password;

        res.json(updatedUser);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   PUT /api/users/:username/password
// @desc    Change user password
router.put('/:username/password', async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Current password and new password are required' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'New password must be at least 6 characters' });
        }

        const user = await User.findOne({ username: req.params.username });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Verify current password (plain text comparison for now)
        // In production, use bcrypt.compare()
        if (user.password !== currentPassword) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        // Update password
        user.password = newPassword;
        await user.save();

        res.json({ message: 'Password changed successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/user/save-notes
// @desc    Save lesson notes for a user
router.post('/save-notes', async (req, res) => {
    try {
        const { username, lessonId, notes } = req.body;

        if (!username || !lessonId) {
            return res.status(400).json({ message: 'Username and lessonId required' });
        }

        const user = await User.findOne({ username });
        if (!user) return res.status(404).json({ message: 'User not found' });

        if (!user.lessonNotes) {
            user.lessonNotes = new Map();
        }

        user.lessonNotes.set(lessonId, notes);
        await user.save();

        res.json({ message: 'Notes saved successfully', notes });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
