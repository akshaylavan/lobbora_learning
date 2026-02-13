const express = require('express');
const router = express.Router();
const Module = require('../models/Module');

// @route   GET /api/modules
// @desc    Get all modules
router.get('/', async (req, res) => {
    try {
        const modules = await Module.find();
        res.json(modules);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   GET /api/modules/:id
// @desc    Get a specific module by ID (supports _id or custom 'id' field)
router.get('/:id', async (req, res) => {
    try {
        let module;
        // Check if valid ObjectId
        if (req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            module = await Module.findById(req.params.id);
        }

        // If not found by ObjectId (or not one), try custom id
        if (!module) {
            module = await Module.findOne({ id: req.params.id });
        }

        if (!module) return res.status(404).json({ message: 'Module not found' });
        res.json(module);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/modules
// @desc    Create a new module
router.post('/', async (req, res) => {
    const { title, description, id, shortTitle, icon, color } = req.body;

    // Basic validation
    if (!title || !id) {
        return res.status(400).json({ message: 'Title and ID are required' });
    }

    try {
        const newModule = new Module({
            id, // We must ensure this is unique or handle error
            title,
            description,
            shortTitle: shortTitle || title,
            icon: icon || 'extension',
            color: color || 'blue'
        });

        const savedModule = await newModule.save();
        res.status(201).json(savedModule);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// @route   DELETE /api/modules/:id
// @desc    Delete a module
// Note: Param :id is the MongoDB _id
router.delete('/:id', async (req, res) => {
    try {
        const module = await Module.findById(req.params.id);
        if (!module) return res.status(404).json({ message: 'Module not found' });

        await module.deleteOne();
        res.json({ message: 'Module deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   PUT /api/modules/:id
// @desc    Update a module
router.put('/:id', async (req, res) => {
    try {
        const updatedModule = await Module.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!updatedModule) return res.status(404).json({ message: 'Module not found' });
        res.json(updatedModule);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;
