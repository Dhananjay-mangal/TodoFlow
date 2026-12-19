import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is not defined in environment variables");
        }
        const connectionInstance = await mongoose.connect(process.env.MONGODB_URI, {
            dbName: DB_NAME,
        });
        console.log(`Database Connected Successfully!! DB Host: ${connectionInstance.connection.host}`);
        
    } catch (error) {
        console.log("MongoDb Connection FAILED!!", error);
        process.exit(1);
    }
}

export default connectDB