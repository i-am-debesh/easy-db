
import "dotenv/config";

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import connectDB from "./config/db.js";
import organizationRoutes from "./routes/organizationRoutes.js";
import keyObjectRoutes from "./routes/keyObjectRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import apiLimiter from "./middleware/rateLimitMiddleware.js";
import helmet from "helmet";

const app = express();

// Resolve the public folder path
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicPath = path.join(__dirname, "../public");

// CORS configuration
app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-api-key"],
    maxAge: 86400
}));

// Security and middleware
app.use(helmet());
app.use(express.json({ limit: "1mb" }));

// Serve frontend files
app.use(express.static(publicPath));

// API rate limiter
app.use("/api", apiLimiter);

// API routes
app.use("/api/organizations", organizationRoutes);
app.use("/api/keyobjects", keyObjectRoutes);
app.use("/api/documents", documentRoutes);

// API health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "EasyDB API is running!"
    });
});

const PORT = process.env.PORT || 5000;

// Start server only after MongoDB connects
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`EasyDB server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
