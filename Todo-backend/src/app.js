import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import userRouter from "./routes/user.routes.js";
import todoRouter from "./routes/todo.routes.js";
import ApiError from "./utils/ApiError.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../public");
const frontendDistPath = path.resolve(__dirname, "../../Todo-frontend/dist");
const frontendIndexPath = path.join(frontendDistPath, "index.html");

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

app.use(
    cors((req, callback) => {
        const origin = req.header("Origin");
        if (!origin) {
            return callback(null, { origin: true, credentials: true });
        }

        const normalizedOrigin = origin.replace(/\/$/, "");
        const requestHost = req.header("X-Forwarded-Host") || req.header("Host");
        let isSameHost = false;
        if (requestHost) {
            try {
                isSameHost = new URL(normalizedOrigin).host === requestHost;
            } catch {
                isSameHost = false;
            }
        }

        if (
            isSameHost ||
            allowedOrigins.length === 0 ||
            allowedOrigins.includes("*") ||
            allowedOrigins.includes(normalizedOrigin)
        ) {
            return callback(null, { origin: true, credentials: true });
        }

        return callback(new ApiError(403, "Not allowed by CORS"));
    })
);

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static(publicDir));
app.use(cookieParser());

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({ success: true, status: "ok" });
});

// API routes (primary /api prefix + legacy aliases)
app.use("/api/users", userRouter);
app.use("/api/todo", todoRouter);
app.use("/users", userRouter);
app.use("/todo", todoRouter);

// Serve built React frontend when available (single-link production deployment)
if (fs.existsSync(frontendIndexPath)) {
    app.use(express.static(frontendDistPath));
    app.get("/{*splat}", (req, res, next) => {
        if (
            req.path.startsWith("/api/") ||
            req.path.startsWith("/users/") ||
            req.path.startsWith("/todo/")
        ) {
            return next();
        }
        return res.sendFile(frontendIndexPath);
    });
} else {
    app.get("/", (req, res) => {
        res.status(200).json({
            success: true,
            message: "TodoFlow API is running"
        });
    });
}

// 404 handler for unknown API routes
app.use((req, res, next) => {
    next(new ApiError(404, `Route not found: ${req.originalUrl}`));
});

// Global JSON error handler
app.use((err, req, res, next) => {
    const statusCode = err?.statusCode || (err?.name === "MulterError" ? 400 : 500);
    const message = err?.message || "Internal Server Error";

    return res.status(statusCode).json({
        success: false,
        statusCode,
        message,
        errors: err?.errors || []
    });
});

export { app };
