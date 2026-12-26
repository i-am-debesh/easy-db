import express from "express";
import authenticateOrganization from "../middleware/authMiddleware.js";
import {
    registerOrganization,
    regenerateApiKey
} from "../controllers/organizationController.js";

const router = express.Router();

router.post("/register", registerOrganization);
router.post(
    "/regenerate-api-key",
    authenticateOrganization,
    regenerateApiKey
);

export default router;
