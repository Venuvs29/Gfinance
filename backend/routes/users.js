const express = require('express');
const router = express.Router();
const { users } = require('../db');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/users/due-soon
router.get('/due-soon', async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const threeDaysLater = new Date(today);
        threeDaysLater.setDate(today.getDate() + 3);
        threeDaysLater.setHours(23, 59, 59, 999);

        const todayStr = today.toISOString().split('T')[0];
        const threeStr = threeDaysLater.toISOString().split('T')[0];

        const allUsers = await users.find({});
        const dueUsers = allUsers
            .filter(u => u.due_date >= todayStr && u.due_date <= threeStr)
            .sort((a, b) => a.due_date.localeCompare(b.due_date))
            .map(u => ({ id: u._id, name: u.name, phone: u.phone, due_date: u.due_date, monthly_emi: u.monthly_emi }));

        res.json(dueUsers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/users
router.get('/', async (req, res) => {
    try {
        const all = await users.find({});
        // Sort by created_at descending
        all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        res.json(all.map(u => ({ ...u, id: u._id })));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/users/:id
router.get('/:id', async (req, res) => {
    try {
        const user = await users.findOne({ _id: req.params.id });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json({ ...user, id: user._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/users
router.post('/', async (req, res) => {
    try {
        const { name, village, phone, email, loan_branch, total_amount, monthly_emi, due_date, remaining_emis } = req.body;

        if (!name || !village || !phone || !loan_branch || total_amount === undefined || total_amount === '' ||
            monthly_emi === undefined || monthly_emi === '' || !due_date || remaining_emis === undefined || remaining_emis === '')
            return res.status(400).json({ error: 'Required fields are missing' });

        if (!/^\d{10}$/.test(phone))
            return res.status(400).json({ error: 'Phone number must be exactly 10 digits' });

        const newUser = await users.insert({
            name, village, phone, email: email || null,
            loan_branch, total_amount: Number(total_amount),
            monthly_emi: Number(monthly_emi), due_date,
            remaining_emis: Number(remaining_emis),
            created_at: new Date().toISOString()
        });
        res.status(201).json({ ...newUser, id: newUser._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/users/:id
router.put('/:id', async (req, res) => {
    try {
        const { name, village, phone, email, loan_branch, total_amount, monthly_emi, due_date, remaining_emis } = req.body;

        if (!name || !village || !phone || !loan_branch || total_amount === undefined ||
            monthly_emi === undefined || !due_date || remaining_emis === undefined)
            return res.status(400).json({ error: 'Required fields are missing' });

        if (!/^\d{10}$/.test(phone))
            return res.status(400).json({ error: 'Phone number must be exactly 10 digits' });

        const existing = await users.findOne({ _id: req.params.id });
        if (!existing) return res.status(404).json({ error: 'User not found' });

        await users.update({ _id: req.params.id }, {
            $set: {
                name, village, phone, email: email || null, loan_branch,
                total_amount: Number(total_amount), monthly_emi: Number(monthly_emi),
                due_date, remaining_emis: Number(remaining_emis)
            }
        });
        const updated = await users.findOne({ _id: req.params.id });
        res.json({ ...updated, id: updated._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/users/:id
router.delete('/:id', async (req, res) => {
    try {
        const existing = await users.findOne({ _id: req.params.id });
        if (!existing) return res.status(404).json({ error: 'User not found' });
        await users.remove({ _id: req.params.id });
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
