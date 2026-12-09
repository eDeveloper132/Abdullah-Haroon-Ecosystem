import "dotenv/config";
import mongoose from "mongoose";
import chalk from "chalk";
const globalForMongoose = globalThis;
const cache = globalForMongoose.__ahSchoolMongoose || {
    conn: null,
    promise: null,
    listenersBound: false,
};
globalForMongoose.__ahSchoolMongoose = cache;
function bindConnectionListeners() {
    if (cache.listenersBound)
        return;
    cache.listenersBound = true;
    mongoose.connection.on("disconnected", () => {
        cache.conn = null;
        cache.promise = null;
    });
    mongoose.connection.on("error", (err) => {
        console.error(chalk.red("MongoDB runtime connection error:"), err);
        cache.conn = null;
        cache.promise = null;
    });
}
export const connectDB = async () => {
    if (cache.conn && mongoose.connection.readyState === 1) {
        return cache.conn;
    }
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        throw new Error("MONGODB_URI is not defined in environment variables");
    }
    bindConnectionListeners();
    if (!cache.promise) {
        mongoose.set("bufferCommands", false);
        cache.promise = mongoose
            .connect(uri, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        })
            .then((instance) => {
            cache.conn = instance;
            console.log(chalk.green("MongoDB connected successfully"));
            return instance;
        })
            .catch((err) => {
            cache.conn = null;
            cache.promise = null;
            console.error(chalk.red("MongoDB connection error:"), err);
            throw err;
        });
    }
    return cache.promise;
};
//# sourceMappingURL=mongoose.js.map