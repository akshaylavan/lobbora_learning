const mongoose = require('mongoose');

const PostSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200
    },
    content: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['discussion', 'question', 'resource'],
        default: 'discussion'
    },
    media: {
        imageUrl: String,
        linkUrl: String,
        codeSnippet: String,
        language: String,
        fileUrl: String // Added for generic file attachments
    },
    tags: [String],
    upvotes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    downvotes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    comments: [{
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        authorName: String,
        content: {
            type: String,
            required: true
        },
        createdAt: {
            type: Date,
            default: Date.now
        },
        updatedAt: Date, // Track edits
        upvotes: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        downvotes: [{ // Added downvotes for comments
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }]
    }],
    views: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Virtual for score
PostSchema.virtual('score').get(function () {
    return (this.upvotes ? this.upvotes.length : 0) - (this.downvotes ? this.downvotes.length : 0);
});

module.exports = mongoose.model('Post', PostSchema);
