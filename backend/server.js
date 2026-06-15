require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://ravindra:ravindra%24143@cluster0-shard-00-00.nd3kx.mongodb.net:27017,cluster0-shard-00-01.nd3kx.mongodb.net:27017,cluster0-shard-00-02.nd3kx.mongodb.net:27017/myFirstDatabase?ssl=true&replicaSet=atlas-125oh9-shard-0&authSource=admin&retryWrites=true&w=majority';

// Fail fast if JWT secret is not configured to avoid cryptic jsonwebtoken errors
if (!process.env.JWT_SECRET) {
    console.error('FATAL: JWT_SECRET is not set. Please set JWT_SECRET in backend/.env');
    process.exit(1);
}

connectDB(MONGO_URI);

const server = http.createServer(app);
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
