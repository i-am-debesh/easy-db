
import "dotenv/config";

import express from "express";
import connectDB from "./config/db.js";
import organizationRoutes from "./routes/organizationRoutes.js";
import keyObjectRoutes from "./routes/keyObjectRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import apiLimiter from "./middleware/rateLimitMiddleware.js";
import helmet from "helmet";

const app = express();

app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use("/api", apiLimiter);
app.use("/api/organizations", organizationRoutes);
app.use("/api/keyobjects", keyObjectRoutes);
app.use("/api/documents", documentRoutes);


app.get("/", (req, res) => {
    res.send("Welcome to EasyDB API!");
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
