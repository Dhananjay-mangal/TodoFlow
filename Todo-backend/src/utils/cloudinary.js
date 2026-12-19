import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

const ensureCloudinaryConfigured = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    });
};

const cleanupLocalFile = (localFilePath) => {
    if (localFilePath && fs.existsSync(localFilePath)) {
        try {
            fs.unlinkSync(localFilePath);
        } catch (unlinkErr) {
            console.error("Failed to remove temporary file:", unlinkErr);
        }
    }
};

const uploadOnCloudinary = async (LocalFilePath) => {
    try {
        if (!LocalFilePath) return null;

        ensureCloudinaryConfigured();

        const response = await cloudinary.uploader.upload(LocalFilePath, {
            resource_type: "auto",
            folder: "todo-app"
        });
        cleanupLocalFile(LocalFilePath);
        return response;
    } catch (error) {
        cleanupLocalFile(LocalFilePath);
        console.error("Error uploading to Cloudinary:", error);
        return null;
    }
};

export default uploadOnCloudinary;
