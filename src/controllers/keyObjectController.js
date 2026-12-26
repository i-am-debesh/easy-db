import KeyObject from "../models/KeyObject.js";
import Document from "../models/Document.js";


export const createKeyObject = async (req, res) => {

    try {

        const { name } = req.body;

        // Validate input
        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Valid KeyObject name is required"
            });
        }

        const trimmedName = name.trim();

        if (trimmedName.length < 2 || trimmedName.length > 100) {
            return res.status(400).json({
                message: "KeyObject name must be between 2 and 100 characters"
            });
        }

        // Check if KeyObject already exists
        const existingKeyObject = await KeyObject.findOne({
            organizationId: req.organization._id,
            name: trimmedName
        });

        if (existingKeyObject) {
            return res.status(409).json({
                message: "KeyObject already exists"
            });
        }

        // Create new KeyObject
        const keyObject = await KeyObject.create({
            organizationId: req.organization._id,
            name: trimmedName
        });

        res.status(201).json({
            message: "KeyObject created successfully",
            keyObject
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: "KeyObject already exists"
            });
        }

        res.status(500).json({
            message: "Failed to create KeyObject",
            error: error.message
        });

    }

};


export const getAllKeyObjects = async (req, res) => {
    try {

        const keyObjects = await KeyObject.find({
            organizationId: req.organization._id
        }).sort({ createdAt: 1 });

        res.status(200).json({
            message: "KeyObjects retrieved successfully",
            count: keyObjects.length,
            keyObjects
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to retrieve KeyObjects",
            error: error.message
        });

    }
};


export const getKeyObjectDetails = async (req, res) => {
    try {

        const { keyObjectName } = req.params;

        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Count active documents
        const activeDocuments = await Document.countDocuments({
            organizationId: req.organization._id,
            keyObjectId: keyObject._id,
            deletedAt: { $exists: false }
        });

        // Count deleted documents
        const deletedDocuments = await Document.countDocuments({
            organizationId: req.organization._id,
            keyObjectId: keyObject._id,
            deletedAt: { $exists: true }
        });

        res.status(200).json({
            message: "KeyObject details retrieved successfully",
            keyObject: {
                id: keyObject._id,
                name: keyObject.name,
                createdAt: keyObject.createdAt,
                activeDocuments,
                deletedDocuments,
                totalDocuments: activeDocuments + deletedDocuments
            }
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to retrieve KeyObject details",
            error: error.message
        });

    }
};



export const dropKeyObject = async (req, res) => {

    const session = await KeyObject.startSession();

    try {

        const { keyObjectName } = req.params;

        let deletedDocuments = 0;

        await session.withTransaction(async () => {

            // Find KeyObject belonging to authenticated organization
            const keyObject = await KeyObject.findOne({
                name: keyObjectName,
                organizationId: req.organization._id
            }).session(session);

            if (!keyObject) {
                const error = new Error("KeyObject not found");
                error.statusCode = 404;
                throw error;
            }

            // Delete all associated documents
            const documentResult = await Document.deleteMany({
                organizationId: req.organization._id,
                keyObjectId: keyObject._id
            }).session(session);

            deletedDocuments = documentResult.deletedCount;

            // Delete the KeyObject itself
            await KeyObject.deleteOne({
                _id: keyObject._id,
                organizationId: req.organization._id
            }).session(session);

        });

        res.status(200).json({
            message: "KeyObject dropped successfully",
            keyObjectName,
            deletedDocuments
        });

    } catch (error) {

        if (error.statusCode === 404) {
            return res.status(404).json({
                message: error.message
            });
        }

        res.status(500).json({
            message: "Failed to drop KeyObject",
            error: error.message
        });

    } finally {

        await session.endSession();

    }

};

