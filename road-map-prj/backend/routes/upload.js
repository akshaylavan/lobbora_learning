const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads/avatars');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// @route   POST /api/upload/avatar
// @desc    Upload avatar image (base64)
router.post('/avatar', async (req, res) => {
    try {
        const { image, username } = req.body;

        if (!image || !username) {
            return res.status(400).json({ message: 'Image and username are required' });
        }

        // Extract base64 data
        const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');

        // Generate filename
        const filename = `${username}-${Date.now()}.jpg`;
        const filepath = path.join(uploadsDir, filename);

        // Save file
        fs.writeFileSync(filepath, buffer);

        // Return URL
        const imageUrl = `/uploads/avatars/${filename}`;
        res.json({ url: imageUrl, message: 'Avatar uploaded successfully' });

    } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ message: 'Failed to upload image' });
    }
});

module.exports = router;
