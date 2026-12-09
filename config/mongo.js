const mongoose = require('mongoose');

const connectMongo = () => {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

    if (!uri) {
        console.error('MongoDB connection error: MONGO_URI is not set');
        return Promise.resolve();
    }

    return mongoose.connect(uri)
        .then(() => console.log('MongoDB connected'))
        .catch((err) => console.error('MongoDB connection error:', err));
};

module.exports = connectMongo;
