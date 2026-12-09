require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectMongo = require('./config/mongo');
const problemRoutes = require('./routes/problemRoutes');
const contestRoutes = require('./routes/contestRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

connectMongo();

app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => {
    res.json({ name: 'Онлайн-судья', ok: true });
});

app.use('/problems', problemRoutes);
app.use('/contests', contestRoutes);
app.use('/submissions', submissionRoutes);
app.use('/auth', authRoutes);

app.use((req, res) => {
    res.status(404).json({ error: 'Эндпоинт не найден' });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
