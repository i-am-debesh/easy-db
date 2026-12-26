import express from "express";

import {
    pushDocument, 
    getAllDocuments,
    findDocuments,
    updateDocument,
    deleteDocument,
    restoreDocument,
    getDeletedDocuments,
    updateManyDocuments,
    deleteManyDocuments,
    permanentDeleteDocument
} from "../controllers/documentController.js";

import authenticateOrganization from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateOrganization);

router.post("/:keyObjectName/push", pushDocument);
router.get("/:keyObjectName/getAll", getAllDocuments);
router.post("/:keyObjectName/find", findDocuments);
router.patch("/:keyObjectName/update", updateDocument);
router.delete("/:keyObjectName/delete", deleteDocument);
router.patch("/:keyObjectName/restore", restoreDocument);
router.get("/:keyObjectName/trash", getDeletedDocuments);
router.patch("/:keyObjectName/updateMany", updateManyDocuments);
router.delete("/:keyObjectName/deleteMany", deleteManyDocuments);
router.delete("/:keyObjectName/permanentDelete", permanentDeleteDocument);

export default router;