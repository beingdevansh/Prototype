import express from 'express';
import cors from 'cors';
import multer from 'multer';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

// Schemas & Models
const itemSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        category: { type: String, required: true },
        price: { type: Number, required: true },
        description: { type: String, default: '' },
        imageUrl: { type: String, required: true },
        status: { type: String, default: 'available' },
    },
    { timestamps: true }
);

const orderSchema = new mongoose.Schema(
    {
        itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
        buyerName: { type: String, required: true },
        buyerContact: { type: String, default: '' },
    },
    { timestamps: true }
);

const Item = mongoose.model('Item', itemSchema);
const Order = mongoose.model('Order', orderSchema);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

// 1. Get available items
app.get('/api/items', async (req, res) => {
    try {
        const { category, search } = req.query;
        const filter = { status: 'available' };

        if (category && category !== 'All') {
            filter.category = category;
        }
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ];
        }

        const rows = await Item.find(filter).sort({ createdAt: -1 });
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Post a new item
app.post('/api/items', upload.single('image'), async (req, res) => {
    try {
        const { title, category, price, description } = req.body;
        if (!title || !category || price === undefined) {
            return res.status(400).json({ error: 'Title, category, and price are required.' });
        }

        const imageUrl = req.file
            ? `/uploads/${req.file.filename}`
            : 'https://images.unsplash.com/photo-1586769852044-692d6e3703f0?w=500';

        const created = await Item.create({
            title,
            category,
            price: parseFloat(price),
            description: description || '',
            imageUrl,
        });
        res.status(201).json(created);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Reserve an item atomically
app.post('/api/orders', async (req, res) => {
    try {
        const { itemId, buyerName, buyerContact } = req.body;
        if (!itemId || !buyerName) {
            return res.status(400).json({ error: 'Missing required reservation fields.' });
        }

        const lockedItem = await Item.findOneAndUpdate(
            { _id: itemId, status: 'available' },
            { $set: { status: 'reserved' } },
            { new: true }
        );

        if (!lockedItem) {
            return res.status(409).json({ error: 'Item is no longer available.' });
        }

        const order = await Order.create({
            itemId: lockedItem._id,
            buyerName,
            buyerContact: buyerContact || '',
        });

        res.status(201).json({ message: 'Reservation successful!', orderId: order._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/items/:id', async (req, res) => {
    try {
        const deleted = await Item.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ error: 'Item not found.' });
        }
        res.json({ message: 'Item deleted.' });
    } catch (err) {
        res.status(400).json({ error: 'Invalid item ID.' });
    }
});

mongoose
    .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unitrade')
    .then(() => {
        console.log('Connected to MongoDB.');
        app.listen(PORT, () => {
            console.log(`Backend server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err);
    });