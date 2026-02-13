const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Middleware to get user by username
const getUser = async (req, res, next) => {
    const username = req.query.username || req.body.username;
    if (!username) {
        return res.status(400).json({ message: 'Username is required' });
    }
    try {
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        req.user = user;
        next();
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// @route   GET /api/tasks
// @desc    Get all tasks for a user
router.get('/', getUser, async (req, res) => {
    // Return todos sorted by creation date (descending)
    const todos = req.user.todos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(todos);
});

// @route   POST /api/tasks
// @desc    Create a new task
router.post('/', getUser, async (req, res) => {
    const { title } = req.body;
    if (!title) return res.status(400).json({ message: 'Title is required' });

    try {
        req.user.todos.push({ text: title, completed: false });
        await req.user.save();
        // Return difference or just the new list? Returning the last added item or full list.
        // Let's return the last item for easy frontend appending
        const newTask = req.user.todos[req.user.todos.length - 1];
        res.status(201).json(newTask);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// @route   PATCH /api/tasks/:id
// @desc    Update task (toggle completion)
router.patch('/:id', getUser, async (req, res) => {
    try {
        const todo = req.user.todos.id(req.params.id);
        if (!todo) return res.status(404).json({ message: 'Task not found' });

        if (req.body.isCompleted !== undefined) {
            todo.completed = req.body.isCompleted;
        }

        await req.user.save();
        res.json(todo);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// @route   DELETE /api/tasks/:id
// @desc    Delete a task
router.delete('/:id', getUser, async (req, res) => {
    try {
        req.user.todos.pull(req.params.id);
        await req.user.save();
        res.json({ message: 'Task deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
