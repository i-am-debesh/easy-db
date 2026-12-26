
import express from "express";

import {
    createKeyObject,
    getAllKeyObjects,
    getKeyObjectDetails,
    dropKeyObject
} from "../controllers/keyObjectController.js";

import authenticateOrganization from "../middleware/authMiddleware.js";

const router = express.Router();

// Authenticate every request to these routes
router.use(authenticateOrganization);

router.post("/create", createKeyObject);
router.get("/", getAllKeyObjects);
router.get("/:keyObjectName", getKeyObjectDetails);
router.delete("/:keyObjectName/drop", dropKeyObject);

export default router;
