const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'database.json');

// Set up storage engine for multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname)); // unique filename
    }
});
const upload = multer({ storage: storage });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(__dirname)); // Serve frontend files

// Initialize Database if not exists
if (!fs.existsSync(DB_FILE)) {
    const initialData = {
        users: [],
        products: [
            { id: 1, name: 'اسوارة خرز وردي كيوت', image: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&q=80&w=400', price: 15 },
            { id: 2, name: 'طوق شعر لؤلؤ', image: 'https://images.unsplash.com/photo-1596455607563-ad6193f76b19?auto=format&fit=crop&q=80&w=400', price: 20 }
        ],
        bookings: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
}

function readDB() {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Routes
app.post('/api/register', (req, res) => {
    const { email, password } = req.body;
    const db = readDB();

    if (db.users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'البريد الإلكتروني موجود مسبقاً' });
    }

    const newUser = { email, password, role: 'customer' };
    db.users.push(newUser);
    writeDB(db);

    res.json({ message: 'تم التسجيل بنجاح', user: { email: newUser.email, role: newUser.role } });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    // Check Admin
    if (email === 'najma@gmail.com' && password === '1313') {
        return res.json({ message: 'تم الدخول بنجاح', user: { email, role: 'admin' } });
    }

    const db = readDB();
    const user = db.users.find(u => u.email === email && u.password === password);
    
    if (!user) {
        return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    }

    res.json({ message: 'تم الدخول بنجاح', user: { email: user.email, role: user.role } });
});

app.get('/api/products', (req, res) => {
    const db = readDB();
    res.json(db.products);
});

app.post('/api/products', upload.single('image'), (req, res) => {
    const { name, price } = req.body;
    let imageUrl = '';
    
    if (req.file) {
        imageUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
    }

    const db = readDB();
    const newProduct = { id: Date.now(), name, image: imageUrl, price };
    db.products.push(newProduct);
    writeDB(db);
    res.json(newProduct);
});

app.put('/api/products/:id', upload.single('image'), (req, res) => {
    const id = parseInt(req.params.id);
    const { name, price } = req.body;
    const db = readDB();
    
    const productIndex = db.products.findIndex(p => p.id === id);
    if (productIndex === -1) {
        return res.status(404).json({ error: 'المنتج غير موجود' });
    }

    const product = db.products[productIndex];
    product.name = name || product.name;
    product.price = price || product.price;
    
    if (req.file) {
        product.image = `http://localhost:${PORT}/uploads/${req.file.filename}`;
    }

    writeDB(db);
    res.json(product);
});

app.delete('/api/products/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const db = readDB();
    db.products = db.products.filter(p => p.id !== id);
    writeDB(db);
    res.json({ message: 'تم الحذف' });
});

app.get('/api/bookings', (req, res) => {
    const db = readDB();
    res.json(db.bookings);
});

app.post('/api/bookings', (req, res) => {
    const { email, productName } = req.body;
    const db = readDB();
    const newBooking = { id: Date.now(), email, productName, date: new Date().toISOString() };
    db.bookings.push(newBooking);
    writeDB(db);
    res.json(newBooking);
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
