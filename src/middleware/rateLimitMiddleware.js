import { rateLimit } from "express-rate-limit";

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 100,              // Maximum 100 requests
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
        message: "Too many requests. Please try again later."
    }
});

export default apiLimiter;
