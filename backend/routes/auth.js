const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { admins } = require('../db');
require('dotenv').config();

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
    try {
        const { name, phone, email, password } = req.body;
        if (!name || !phone || !email || !password)
            return res.status(400).json({ error: 'All fields are required' });

        if (!/^\d{10}$/.test(phone))
            return res.status(400).json({ error: 'Phone number must be exactly 10 digits' });

        const existingEmail = await admins.findOne({ email });
        if (existingEmail)
            return res.status(409).json({ error: 'Email already registered' });

        const existingPhone = await admins.findOne({ phone });
        if (existingPhone)
            return res.status(409).json({ error: 'Phone number already registered' });

        const password_hash = bcrypt.hashSync(password, 10);
        const newAdmin = await admins.insert({
            name,
            phone,
            email,
            password_hash,
            created_at: new Date().toISOString()
        });

        const token = jwt.sign(
            { id: newAdmin._id, name: newAdmin.name, email: newAdmin.email, phone: newAdmin.phone },
            process.env.JWT_SECRET, { expiresIn: '24h' }
        );
        res.status(201).json({ token, admin: { id: newAdmin._id, name: newAdmin.name, email: newAdmin.email, phone: newAdmin.phone } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { identifier, password } = req.body; // identifier can be email or phone
        if (!identifier || !password)
            return res.status(400).json({ error: 'Identifier and password are required' });

        // Try finding by email or phone
        const admin = await admins.findOne({ $or: [{ email: identifier }, { phone: identifier }] });

        if (!admin) return res.status(401).json({ error: 'Invalid credentials' });

        const valid = bcrypt.compareSync(password, admin.password_hash);
        if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign(
            { id: admin._id, name: admin.name, email: admin.email, phone: admin.phone },
            process.env.JWT_SECRET, { expiresIn: '24h' }
        );
        res.json({ token, admin: { id: admin._id, name: admin.name, email: admin.email, phone: admin.phone } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/auth/me
const authMiddleware = require('../middleware/auth');
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const admin = await admins.findOne({ _id: req.admin.id });
        if (!admin) return res.status(404).json({ error: 'Admin not found' });
        res.json({ id: admin._id, name: admin.name, email: admin.email, phone: admin.phone, created_at: admin.created_at });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/auth/profile
router.put('/profile', authMiddleware, async (req, res) => {
    try {
        const { name, phone, email, password } = req.body;
        if (!name || !email || !phone)
            return res.status(400).json({ error: 'Name, email, and phone are required' });

        const emailConflict = await admins.findOne({ email, _id: { $ne: req.admin.id } });
        if (emailConflict)
            return res.status(409).json({ error: 'Email already used by another admin' });

        const phoneConflict = await admins.findOne({ phone, _id: { $ne: req.admin.id } });
        if (phoneConflict)
            return res.status(409).json({ error: 'Phone number already used by another admin' });

        const update = { name, email, phone };
        if (password) update.password_hash = bcrypt.hashSync(password, 10);

        await admins.update({ _id: req.admin.id }, { $set: update });
        const updated = await admins.findOne({ _id: req.admin.id });

        const token = jwt.sign(
            { id: updated._id, name: updated.name, email: updated.email, phone: updated.phone },
            process.env.JWT_SECRET, { expiresIn: '24h' }
        );
        res.json({ token, admin: { id: updated._id, name: updated.name, email: updated.email, phone: updated.phone } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
