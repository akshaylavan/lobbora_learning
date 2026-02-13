const express = require('express');
const router = express.Router();
const Roadmap = require('../models/Roadmap');
const Module = require('../models/Module'); // Import Module model

// @route   GET /api/roadmaps
// @desc    Get all roadmaps (for management screen)
router.get('/', async (req, res) => {
    try {
        const roadmaps = await Roadmap.find()
            .populate({
                path: 'packs.modules.module',
                model: 'Module'
            });
        res.json(roadmaps);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/roadmaps
// @desc    Create a new roadmap
router.post('/', async (req, res) => {
    const { title, description } = req.body;

    if (!title) {
        return res.status(400).json({ message: 'Title is required' });
    }

    try {
        const newRoadmap = new Roadmap({
            title,
            description,
            isLaunch: false, // Default to draft
            modules: [],
            packs: []
        });

        const savedRoadmap = await newRoadmap.save();
        res.status(201).json(savedRoadmap);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   GET /api/roadmaps/:id
// @desc    Get a specific roadmap (for comparison screen)
// @note    Accepts either MongoDB _id OR the roadmap ID/Title if we want to search by it
router.get('/:id', async (req, res) => {
    try {
        let roadmap;
        // Check if valid ObjectId
        if (req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
            roadmap = await Roadmap.findById(req.params.id)
                .populate('modules') // Populate master registry
                .populate({
                    path: 'packs.modules.module',
                    model: 'Module'
                });
        }

        // If not found by ID (or not ID), try finding by title regex (optional for routing flexibility)
        if (!roadmap) {
            roadmap = await Roadmap.findOne({
                title: { $regex: new RegExp(req.params.id, "i") }
            })
                .populate('modules') // Populate master registry
                .populate({
                    path: 'packs.modules.module',
                    model: 'Module'
                });
        }

        if (!roadmap) return res.status(404).json({ message: 'Roadmap not found' });
        res.json(roadmap);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   GET /api/roadmaps/pack/:packId
// @desc    Get details of a specific pack
router.get('/pack/:packId', async (req, res) => {
    try {
        const roadmap = await Roadmap.findOne({ "packs._id": req.params.packId })
            .populate({
                path: 'packs.modules.module',
                model: 'Module'
            });

        if (!roadmap) return res.status(404).json({ message: 'Pack not found' });

        const pack = roadmap.packs.id(req.params.packId);
        if (!pack) return res.status(404).json({ message: 'Pack not found in roadmap' });

        // Transform the response to flatten the structure for the frontend if needed
        // The frontend expects an array of modules. 
        // Currently pack.modules is [{ module: {...}, status: ... }]
        // We might want to map this to combine properties or send as is.
        // Let's send as is for now and let frontend handle it, OR transform it to match old structure.
        // DECISION: Transform it to make it easier for frontend (or update frontend). 
        // Let's UPDATE FRONTEND to handle { module, status }. 
        // But for now, let's just return the pack with populated modules.

        res.json(pack);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   GET /api/roadmaps/module/:moduleId
// @desc    Get details of a specific module directly from Module collection
router.get('/module/:moduleId', async (req, res) => {
    try {
        // Now we can just find by ID directly in the Module collection
        // Supports both _id and string id (e.g. "html")
        let module;
        if (req.params.moduleId.match(/^[0-9a-fA-F]{24}$/)) {
            module = await Module.findById(req.params.moduleId);
        }

        if (!module) {
            module = await Module.findOne({ id: req.params.moduleId });
        }

        if (!module) return res.status(404).json({ message: 'Module not found' });

        res.json(module);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   DELETE /api/roadmaps/:id
// @desc    Delete a roadmap
router.delete('/:id', async (req, res) => {
    try {
        const roadmap = await Roadmap.findById(req.params.id);
        if (!roadmap) return res.status(404).json({ message: 'Roadmap not found' });

        await roadmap.deleteOne();
        res.json({ message: 'Roadmap removed' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   PATCH /api/roadmaps/:id
// @desc    Update a roadmap (e.g. toggle isLaunch)
router.patch('/:id', async (req, res) => {
    try {
        const roadmap = await Roadmap.findById(req.params.id);
        if (!roadmap) return res.status(404).json({ message: 'Roadmap not found' });

        // Update fields if they exist in request body
        if (req.body.isLaunch !== undefined) roadmap.isLaunch = req.body.isLaunch;
        if (req.body.title) roadmap.title = req.body.title;
        if (req.body.description) roadmap.description = req.body.description;

        // Update arrays if provided
        if (req.body.events) roadmap.events = req.body.events;
        if (req.body.modules) roadmap.modules = req.body.modules;
        if (req.body.packs) roadmap.packs = req.body.packs;

        const updatedRoadmap = await roadmap.save();
        // Populate modules before returning to keep frontend consistent
        await updatedRoadmap.populate('modules');
        await updatedRoadmap.populate({
            path: 'packs.modules.module',
            model: 'Module'
        });

        res.json(updatedRoadmap);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
