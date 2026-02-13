const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const User = require('../models/User');
const Notification = require('../models/Notification');
const upload = require('../middleware/upload');

// Middleware to get user from request (assuming auth middleware sets req.user or we send username/userId)
// For this project, we seem to be passing 'username' in body or query sometimes, but let's try to stick to a standard.
// Based on previous files, there is a `getUser` middleware or logic.
// Let's replicate the simple user fetching logic seen in `user.js` or `tasks.js` if needed, 
// strictly speaking, we should use the auth middleware if available.
// Looking at `user.js`, it uses `getUser` middleware. Let's assume we can reuse or replicate it.

// Helper to get user by ID or Username if strictly needed, but standard `auth` middleware is better.
// START_NOTE: The project seems to use a mix. I will assume we receive `userId` or `username` in the body for actions if not fully authed.
// However, the best practice is to use the auth token. 
// I'll try to keep it consistent with `user.js` patterns if possible, but standard REST is safer.
// Let's implement a simple helper for now to ensure we have a valid user for actions.

const getUser = async (req, res, next) => {
    let username = req.body?.username || req.query?.username;
    // If we have an auth header that sets req.user, use that.
    if (req.user && req.user.username) {
        username = req.user.username;
    }

    if (!username) {
        // If no username is provided, we might be in a read-only mode or it's an error for write ops.
        // For now, pass.
        return next();
    }

    try {
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        req.user = user; // Attach mongoose document
        next();
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
};

// GET /api/posts - Fetch posts with filters
router.get('/', getUser, async (req, res) => {
    try {
        const { filter } = req.query; // 'trending', 'newest', 'unanswered', 'myposts', 'saved'
        let query = {};
        let sort = { createdAt: -1 }; // Default: Newest

        if (filter === 'unanswered') {
            query['comments.0'] = { $exists: false };
        } else if (filter === 'myposts' && req.user) {
            query['author'] = req.user._id;
        } else if (filter === 'mycomments' && req.user) {
            query['comments.author'] = req.user._id;
        }

        let posts;

        // Specialized handling for 'saved' which relies on user's savedPosts array
        if (filter === 'saved' && req.user) {
            const savedIds = req.user.savedPosts || [];
            posts = await Post.find({ _id: { $in: savedIds } })
                .populate('author', 'username profileImage')
                .populate('comments.author', 'username profileImage')
                .sort(sort);
        } else {
            // Standard query execution
            posts = await Post.find(query)
                .populate('author', 'username profileImage')
                .populate('comments.author', 'username profileImage')
                .sort(sort)
                .limit(50);
        }

        if (filter === 'trending') {
            posts = posts.sort((a, b) => {
                const scoreA = (a.upvotes.length) + (a.comments.length * 2);
                const scoreB = (b.upvotes.length) + (b.comments.length * 2);
                return scoreB - scoreA;
            });
        }

        // Handle 'saved' filter if we wanted to do it server side, 
        // but currently we might rely on client or we can add it here if User schema has savedPosts populated?
        // Let's stick to client filtering for 'saved' as per previous plan or implement here if easy.
        // User schema has savedPosts as array of IDs.
        // If filter is 'saved' and we have user:
        if (filter === 'saved' && req.user) {
            const savedIds = req.user.savedPosts;
            posts = await Post.find({ _id: { $in: savedIds } })
                .populate('author', 'username profileImage')
                .populate('comments.author', 'username profileImage')
                .sort(sort);
        }

        res.json(posts);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ... GET /:id and POST / ...

// PUT /api/posts/:id - Update post
router.put('/:id', upload.single('file'), getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        // Check ownership
        if (!post.author.equals(req.user._id)) {
            return res.status(403).json({ message: 'You can only edit your own posts' });
        }

        const { title, content } = req.body;
        if (title) post.title = title;
        if (content) post.content = content;

        // Handle media update
        let media = req.body.media;

        // If sent via FormData, media might be a JSON string
        if (typeof media === 'string') {
            try {
                media = JSON.parse(media);
            } catch (e) {
                // If parse fails, ignore or handle as empty if intend to clear
                if (media === 'null') media = null;
            }
        }

        // Handle uploaded file (Merge or overwrite media)
        if (req.file) {
            const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
            media = media || {}; // Ensure object
            if (req.file.mimetype.startsWith('image/')) {
                media.imageUrl = fileUrl;
            } else {
                media.fileUrl = fileUrl;
            }
        }

        // Apply media update if it exists (allows clearing if null is explicitly passed)
        if (media !== undefined) {
            post.media = media;
        }

        await post.save();
        res.json(post);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// DELETE /api/posts/:id - Delete post
router.delete('/:id', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        if (!post.author.equals(req.user._id)) {
            return res.status(403).json({ message: 'You can only delete your own posts' });
        }

        await post.deleteOne();
        res.json({ message: 'Post deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/posts/:id - Single post
router.get('/:id', async (req, res) => {
    try {
        const post = await Post.findById(req.params.id)
            .populate('author', 'username profileImage')
            .populate('comments.author', 'username profileImage'); // Populate comment authors too
        if (!post) return res.status(404).json({ message: 'Post not found' });

        // Increment views
        post.views += 1;
        await post.save();

        res.json(post);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/posts - Create post
router.post('/', upload.single('file'), getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // When using FormData, req.body contains text fields
    const { title, content, type, tags } = req.body;
    let { media } = req.body;

    // Parse media JSON string if it comes as string from FormData
    if (typeof media === 'string') {
        try {
            media = JSON.parse(media);
        } catch (e) {
            media = {};
        }
    } else if (!media) {
        media = {};
    }

    // Handle uploaded file
    if (req.file) {
        // Construct public URL
        const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

        // Determine where to put it based on mimetype or existing logic
        if (req.file.mimetype.startsWith('image/')) {
            media.imageUrl = fileUrl;
        } else {
            media.fileUrl = fileUrl;
        }
    }

    // Ensure tags is array
    let tagsArray = tags;
    if (typeof tags === 'string') {
        tagsArray = tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    const post = new Post({
        author: req.user._id,
        title,
        content,
        type,
        media,
        tags: tagsArray
    });

    try {
        const newPost = await post.save();
        // Populate author before returning
        await newPost.populate('author', 'username profileImage');
        res.status(201).json(newPost);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT /api/posts/:id/vote - Toggle Vote
router.put('/:id/vote', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { type } = req.body; // 'upvote' or 'downvote'

    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const userId = req.user._id;

        // Remove existing vote if any
        post.upvotes = post.upvotes.filter(id => !id.equals(userId));
        post.downvotes = post.downvotes.filter(id => !id.equals(userId));

        if (type === 'upvote') {
            post.upvotes.push(userId);

            // Create Notification if not self-vote
            if (!post.author.equals(userId)) {
                try {
                    // Check if notification already exists for this like to avoid spam (optional but good)
                    const existingNotif = await Notification.findOne({
                        recipient: post.author,
                        sender: userId,
                        type: 'like',
                        post: post._id
                    });

                    if (!existingNotif) {
                        await Notification.create({
                            recipient: post.author,
                            sender: userId,
                            type: 'like',
                            post: post._id,
                            content: `liked your post "${post.title.substring(0, 30)}..."`
                        });
                    }
                } catch (e) {
                    console.error('Notification error:', e);
                }
            }
        } else if (type === 'downvote') {
            post.downvotes.push(userId);
        }
        // If type is null/other, it acts as removing the vote (toggle off)

        await post.save();
        res.json(post);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// POST /api/posts/:id/comment - Add comment
router.post('/:id/comment', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { content } = req.body;

    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const newComment = {
            author: req.user._id,
            authorName: req.user.username, // Snapshot
            content,
            createdAt: new Date()
        };

        post.comments.push(newComment);
        await post.save();

        // Return updated post (or just the comment if optimized, but returning post is safer for syncing)
        // Re-populate to show new comment author details if needed
        await post.populate('comments.author', 'username profileImage');

        res.json(post);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE /api/posts/:id - Delete post
router.delete('/:id', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        // Check ownership
        if (!post.author.equals(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized to delete this post' });
        }

        await post.deleteOne();
        res.json({ message: 'Post deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


// PUT /api/posts/:id/comment/:commentId/vote - Toggle Comment Vote
router.put('/:id/comment/:commentId/vote', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { type } = req.body; // 'upvote' or 'downvote'

    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const comment = post.comments.id(req.params.commentId);
        if (!comment) return res.status(404).json({ message: 'Comment not found' });

        const userId = req.user._id;

        // Remove existing vote if any
        comment.upvotes = comment.upvotes.filter(id => !id.equals(userId));
        comment.downvotes = comment.downvotes.filter(id => !id.equals(userId));

        if (type === 'upvote') {
            comment.upvotes.push(userId);
        } else if (type === 'downvote') {
            comment.downvotes.push(userId);
        }

        await post.save();
        res.json(post);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT /api/posts/:id/comment/:commentId - Edit comment
router.put('/:id/comment/:commentId', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { content } = req.body;

    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const comment = post.comments.id(req.params.commentId);
        if (!comment) return res.status(404).json({ message: 'Comment not found' });

        // Check ownership
        if (!comment.author.equals(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized to edit this comment' });
        }

        comment.content = content;
        comment.updatedAt = new Date();

        await post.save();
        await post.populate('comments.author', 'username profileImage');
        res.json(post);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE /api/posts/:id/comment/:commentId - Delete comment
router.delete('/:id/comment/:commentId', getUser, async (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const comment = post.comments.id(req.params.commentId);
        if (!comment) return res.status(404).json({ message: 'Comment not found' });

        // Check ownership (allow post author or comment author to delete?)
        // Let's allow only comment author for now, or post author too.
        if (!comment.author.equals(req.user._id) && !post.author.equals(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized to delete this comment' });
        }

        comment.deleteOne(); // Mongoose subdocument removal
        await post.save();
        res.json(post);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});


module.exports = router;
