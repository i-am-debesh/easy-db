import Document from "../models/Document.js";
import KeyObject from "../models/KeyObject.js";
import validateDocument from "../utils/validateDocument.js";




export const pushDocument = async (req, res) => {
    try {

        const { keyObjectName } = req.params;
        const { data } = req.body;

        // Validate data type
        if (
            data === undefined ||
            data === null ||
            typeof data !== "object" ||
            Array.isArray(data)
        ) {
            return res.status(400).json({
                message: "A valid object is required"
            });
        }

        // Reject empty objects
        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                message: "Document cannot be empty"
            });
        }

        // Reject unsafe MongoDB operators and property names
        if (!validateDocument(data)) {
            return res.status(400).json({
                message: "Document contains invalid or unsafe fields"
            });
        }

        // Check document size (maximum 500 KB)
        const documentSize = Buffer.byteLength(
            JSON.stringify(data),
            "utf8"
        );

        if (documentSize > 500 * 1024) {
            return res.status(413).json({
                message: "Document size exceeds the 500 KB limit"
            });
        }

        // Find KeyObject belonging to this organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Insert document
        const document = await Document.create({
            organizationId: req.organization._id,
            keyObjectId: keyObject._id,
            data: data
        });

        res.status(201).json({
            message: "Document inserted successfully",
            document
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to insert document",
            error: error.message
        });

    }
};






export const getAllDocuments = async (req, res) => {

    try {

        const { keyObjectName } = req.params;

        // Validate pagination parameters
        const pageValue = req.query.page ?? "1";
        const limitValue = req.query.limit ?? "10";

        if (
            !/^[1-9]\d*$/.test(String(pageValue)) ||
            !/^[1-9]\d*$/.test(String(limitValue))
        ) {
            return res.status(400).json({
                message: "Page and limit must be positive integers"
            });
        }

        const page = Number(pageValue);
        const requestedLimit = Number(limitValue);

        if (!Number.isSafeInteger(page) || !Number.isSafeInteger(requestedLimit)) {
            return res.status(400).json({
                message: "Invalid pagination values"
            });
        }

        const limit = Math.min(100, requestedLimit);
        const skip = (page - 1) * limit;

        if (!Number.isSafeInteger(skip)) {
            return res.status(400).json({
                message: "Page number is too large"
            });
        }

        // Sorting parameters
        const sortBy = req.query.sortBy || "_id";
        const order = req.query.order || "asc";

        // Validate sorting field
        if (
            sortBy !== "_id" &&
            !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(sortBy)
        ) {
            return res.status(400).json({
                message: "Invalid sorting field"
            });
        }

        // Validate sorting order
        if (!["asc", "desc"].includes(order)) {
            return res.status(400).json({
                message: "Order must be either asc or desc"
            });
        }

        const sortOrder = order === "desc" ? -1 : 1;

        // Find KeyObject belonging to this organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        const filter = {
            organizationId: req.organization._id,
            keyObjectId: keyObject._id,
            deletedAt: { $exists: false }
        };

        // Count total documents
        const totalDocuments = await Document.countDocuments(filter);

        const totalPages = Math.ceil(totalDocuments / limit);

        // Return empty result if requested page is beyond available pages
        if (page > totalPages && totalPages > 0) {
            return res.status(200).json({
                message: "Page exceeds available documents",
                pagination: {
                    totalDocuments,
                    totalPages,
                    currentPage: page,
                    limit,
                    hasNextPage: false,
                    hasPreviousPage: true
                },
                count: 0,
                documents: []
            });
        }

        // Retrieve documents
        const documents = await Document.find(filter)
            .sort(
                sortBy === "_id"
                    ? { _id: sortOrder }
                    : { [`data.${sortBy}`]: sortOrder }
            )
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            message: "Documents retrieved successfully",

            pagination: {
                totalDocuments,
                totalPages,
                currentPage: page,
                limit,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1
            },

            count: documents.length,
            documents
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to retrieve documents",
            error: error.message
        });

    }
};



export const permanentDeleteDocument = async (req, res) => {
    try {

        const { keyObjectName } = req.params;
        const { filter } = req.body;

        // Validate filter object
        if (
            !filter ||
            typeof filter !== "object" ||
            Array.isArray(filter)
        ) {
            return res.status(400).json({
                message: "A valid filter object is required"
            });
        }

        // Reject empty filter
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: "Filter cannot be empty"
            });
        }

        // Validate filter recursively
        if (!validateDocument(filter)) {
            return res.status(400).json({
                message: "Filter contains invalid or unsafe fields"
            });
        }

        // Restrict filter values to primitive values
        for (const value of Object.values(filter)) {
            if (
                value !== null &&
                !["string", "number", "boolean"].includes(typeof value)
            ) {
                return res.status(400).json({
                    message: "Filter values must be primitive values"
                });
            }
        }

        // Find KeyObject belonging to authenticated organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Convert filter into MongoDB dot notation
        const searchQuery = {};

        for (const [field, value] of Object.entries(filter)) {
            searchQuery[`data.${field}`] = value;
        }

        // Permanently delete matching documents from Trash only
        const result = await Document.deleteMany({
            organizationId: req.organization._id,
            keyObjectId: keyObject._id,
            deletedAt: { $exists: true },
            ...searchQuery
        });

        res.status(200).json({
            message: "Documents permanently deleted",
            deletedCount: result.deletedCount
        });

    } catch (error) {

        res.status(500).json({
            message: "Permanent deletion failed",
            error: error.message
        });

    }
};



export const findDocuments = async (req, res) => {

    try {

        const { keyObjectName } = req.params;
        const query = req.body;

        // Validate search query
        if (
            !query ||
            typeof query !== "object" ||
            Array.isArray(query)
        ) {
            return res.status(400).json({
                message: "A valid search object is required"
            });
        }

        // Reject empty search query
        if (Object.keys(query).length === 0) {
            return res.status(400).json({
                message: "Search query cannot be empty"
            });
        }

        // Validate search fields and values
        if (!validateDocument(query)) {
            return res.status(400).json({
                message: "Search query contains invalid or unsafe fields"
            });
        }

        // Validate pagination
        const pageValue = req.query.page ?? "1";
        const limitValue = req.query.limit ?? "10";

        if (
            !/^[1-9]\d*$/.test(String(pageValue)) ||
            !/^[1-9]\d*$/.test(String(limitValue))
        ) {
            return res.status(400).json({
                message: "Page and limit must be positive integers"
            });
        }

        const page = Number(pageValue);
        const requestedLimit = Number(limitValue);

        if (
            !Number.isSafeInteger(page) ||
            !Number.isSafeInteger(requestedLimit)
        ) {
            return res.status(400).json({
                message: "Invalid pagination values"
            });
        }

        const limit = Math.min(100, requestedLimit);
        const skip = (page - 1) * limit;

        if (!Number.isSafeInteger(skip)) {
            return res.status(400).json({
                message: "Page number is too large"
            });
        }

        // Validate sorting
        const sortBy = req.query.sortBy || "_id";
        const order = req.query.order || "asc";

        if (
            sortBy !== "_id" &&
            !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(sortBy)
        ) {
            return res.status(400).json({
                message: "Invalid sorting field"
            });
        }

        if (!["asc", "desc"].includes(order)) {
            return res.status(400).json({
                message: "Order must be either asc or desc"
            });
        }

        const sortOrder = order === "desc" ? -1 : 1;

        // Find KeyObject belonging to authenticated organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Convert search fields into MongoDB dot notation
        const searchQuery = {};

        for (const [field, value] of Object.entries(query)) {
            searchQuery[`data.${field}`] = value;
        }

        // Build organization-specific search filter
        const filter = {
            organizationId: req.organization._id,
            keyObjectId: keyObject._id,
            deletedAt: { $exists: false },
            ...searchQuery
        };

        // Count matching documents
        const totalDocuments = await Document.countDocuments(filter);

        const totalPages = Math.ceil(totalDocuments / limit);

        // Handle page beyond available results
        if (page > totalPages && totalPages > 0) {
            return res.status(200).json({
                message: "Page exceeds available documents",
                pagination: {
                    totalDocuments,
                    totalPages,
                    currentPage: page,
                    limit,
                    hasNextPage: false,
                    hasPreviousPage: true
                },
                count: 0,
                documents: []
            });
        }

        // Retrieve matching documents
        const documents = await Document.find(filter)
            .sort(
                sortBy === "_id"
                    ? { _id: sortOrder }
                    : { [`data.${sortBy}`]: sortOrder }
            )
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            message: "Search completed successfully",

            pagination: {
                totalDocuments,
                totalPages,
                currentPage: page,
                limit,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1
            },

            count: documents.length,
            documents
        });

    } catch (error) {

        res.status(500).json({
            message: "Search failed",
            error: error.message
        });

    }
};



export const updateDocument = async (req, res) => {
    try {

        const { keyObjectName } = req.params;
        const { filter, update } = req.body;

        // Validate filter and update objects
        if (
            !filter ||
            typeof filter !== "object" ||
            Array.isArray(filter) ||
            !update ||
            typeof update !== "object" ||
            Array.isArray(update)
        ) {
            return res.status(400).json({
                message: "Valid filter and update objects are required"
            });
        }

        // Reject empty filter
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: "Filter cannot be empty"
            });
        }

        // Reject empty update
        if (Object.keys(update).length === 0) {
            return res.status(400).json({
                message: "Update cannot be empty"
            });
        }

        // Validate nested values and unsafe property names
        if (
            !validateDocument(filter) ||
            !validateDocument(update)
        ) {
            return res.status(400).json({
                message: "Filter or update contains invalid or unsafe fields"
            });
        }

        // Find KeyObject belonging to authenticated organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Convert filter into MongoDB dot notation
        const searchQuery = {};

        for (const [field, value] of Object.entries(filter)) {
            searchQuery[`data.${field}`] = value;
        }

        // Convert update fields into MongoDB dot notation
        const updateData = {};

        for (const [field, value] of Object.entries(update)) {
            updateData[`data.${field}`] = value;
        }

        // Update the first matching active document
        const document = await Document.findOneAndUpdate(
            {
                organizationId: req.organization._id,
                keyObjectId: keyObject._id,
                deletedAt: { $exists: false },
                ...searchQuery
            },
            {
                $set: updateData
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!document) {
            return res.status(404).json({
                message: "No matching document found"
            });
        }

        res.status(200).json({
            message: "Document updated successfully",
            document
        });

    } catch (error) {

        res.status(500).json({
            message: "Update failed",
            error: error.message
        });

    }
};



export const updateManyDocuments = async (req, res) => {
    try {

        const { keyObjectName } = req.params;
        const { filter, update } = req.body;

        // Validate filter and update objects
        if (
            !filter ||
            typeof filter !== "object" ||
            Array.isArray(filter) ||
            !update ||
            typeof update !== "object" ||
            Array.isArray(update)
        ) {
            return res.status(400).json({
                message: "Valid filter and update objects are required"
            });
        }

        // Reject empty filter
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: "Filter cannot be empty"
            });
        }

        // Reject empty update
        if (Object.keys(update).length === 0) {
            return res.status(400).json({
                message: "Update cannot be empty"
            });
        }

        // Validate filter and update fields recursively
        if (
            !validateDocument(filter) ||
            !validateDocument(update)
        ) {
            return res.status(400).json({
                message: "Filter or update contains invalid or unsafe fields"
            });
        }

        // Keep filter values limited to primitive values
        for (const value of Object.values(filter)) {
            if (
                value !== null &&
                !["string", "number", "boolean"].includes(typeof value)
            ) {
                return res.status(400).json({
                    message: "Filter values must be primitive values"
                });
            }
        }

        // Check update size (maximum 500 KB)
        const updateSize = Buffer.byteLength(
            JSON.stringify(update),
            "utf8"
        );

        if (updateSize > 500 * 1024) {
            return res.status(413).json({
                message: "Update size exceeds the 500 KB limit"
            });
        }

        // Find KeyObject belonging to authenticated organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Convert filter into MongoDB dot notation
        const searchQuery = {};

        for (const [field, value] of Object.entries(filter)) {
            searchQuery[`data.${field}`] = value;
        }

        // Prepare update fields
        const updateFields = {};

        for (const [field, value] of Object.entries(update)) {
            updateFields[`data.${field}`] = value;
        }

        // Update all matching active documents
        const result = await Document.updateMany(
            {
                organizationId: req.organization._id,
                keyObjectId: keyObject._id,
                deletedAt: { $exists: false },
                ...searchQuery
            },
            {
                $set: updateFields
            }
        );

        res.status(200).json({
            message: "Multiple documents updated successfully",
            matchedCount: result.matchedCount,
            modifiedCount: result.modifiedCount
        });

    } catch (error) {

        res.status(500).json({
            message: "Update many operation failed",
            error: error.message
        });

    }
};



export const deleteManyDocuments = async (req, res) => {
    try {

        const { keyObjectName } = req.params;
        const { filter } = req.body;

        // Validate filter object
        if (
            !filter ||
            typeof filter !== "object" ||
            Array.isArray(filter)
        ) {
            return res.status(400).json({
                message: "A valid filter object is required"
            });
        }

        // Reject empty filter
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: "Filter cannot be empty"
            });
        }

        // Validate filter fields recursively
        if (!validateDocument(filter)) {
            return res.status(400).json({
                message: "Filter contains invalid or unsafe fields"
            });
        }

        // Restrict filter values to primitive values
        for (const value of Object.values(filter)) {
            if (
                value !== null &&
                !["string", "number", "boolean"].includes(typeof value)
            ) {
                return res.status(400).json({
                    message: "Filter values must be primitive values"
                });
            }
        }

        // Find KeyObject belonging to authenticated organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Convert filter into MongoDB dot notation
        const searchQuery = {};

        for (const [field, value] of Object.entries(filter)) {
            searchQuery[`data.${field}`] = value;
        }

        // Soft-delete all matching active documents
        const result = await Document.updateMany(
            {
                organizationId: req.organization._id,
                keyObjectId: keyObject._id,
                deletedAt: { $exists: false },
                ...searchQuery
            },
            {
                $set: {
                    deletedAt: new Date()
                }
            }
        );

        res.status(200).json({
            message: "Multiple documents soft-deleted successfully",
            recoveryPeriod: "20 days",
            matchedCount: result.matchedCount,
            deletedCount: result.modifiedCount
        });

    } catch (error) {

        res.status(500).json({
            message: "Delete many operation failed",
            error: error.message
        });

    }
};





export const deleteDocument = async (req, res) => {
    try {

        const { keyObjectName } = req.params;
        const { filter } = req.body;

        // Validate filter
        if (
            !filter ||
            typeof filter !== "object" ||
            Array.isArray(filter)
        ) {
            return res.status(400).json({
                message: "A valid filter object is required"
            });
        }

        // Reject empty filter
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: "Filter cannot be empty"
            });
        }

        // Validate nested values and unsafe property names
        if (!validateDocument(filter)) {
            return res.status(400).json({
                message: "Filter contains invalid or unsafe fields"
            });
        }

        // Find KeyObject belonging to authenticated organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Convert filter into MongoDB dot notation
        const searchQuery = {};

        for (const [field, value] of Object.entries(filter)) {
            searchQuery[`data.${field}`] = value;
        }

        // Mark the first matching active document as deleted
        const document = await Document.findOneAndUpdate(
            {
                organizationId: req.organization._id,
                keyObjectId: keyObject._id,
                deletedAt: { $exists: false },
                ...searchQuery
            },
            {
                $set: {
                    deletedAt: new Date()
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!document) {
            return res.status(404).json({
                message: "No active matching document found"
            });
        }

        res.status(200).json({
            message: "Document soft-deleted successfully",
            recoveryPeriod: "20 days",
            document
        });

    } catch (error) {

        res.status(500).json({
            message: "Delete operation failed",
            error: error.message
        });

    }
};



export const restoreDocument = async (req, res) => {
    try {

        const { keyObjectName } = req.params;
        const { filter } = req.body;

        // Validate filter
        if (
            !filter ||
            typeof filter !== "object" ||
            Array.isArray(filter)
        ) {
            return res.status(400).json({
                message: "A valid filter object is required"
            });
        }

        // Reject empty filter
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: "Filter cannot be empty"
            });
        }

        // Validate nested values and unsafe property names
        if (!validateDocument(filter)) {
            return res.status(400).json({
                message: "Filter contains invalid or unsafe fields"
            });
        }

        // Find KeyObject belonging to authenticated organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Convert filter into MongoDB dot notation
        const searchQuery = {};

        for (const [field, value] of Object.entries(filter)) {
            searchQuery[`data.${field}`] = value;
        }

        // Restore a document deleted within the last 20 days
        const document = await Document.findOneAndUpdate(
            {
                organizationId: req.organization._id,
                keyObjectId: keyObject._id,
                deletedAt: {
                    $exists: true,
                    $gt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000)
                },
                ...searchQuery
            },
            {
                $unset: {
                    deletedAt: ""
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!document) {
            return res.status(404).json({
                message: "No recoverable matching document found"
            });
        }

        res.status(200).json({
            message: "Document restored successfully",
            document
        });

    } catch (error) {

        res.status(500).json({
            message: "Restore operation failed",
            error: error.message
        });

    }
};



export const getDeletedDocuments = async (req, res) => {
    try {

        const { keyObjectName } = req.params;

        const {
            page = "1",
            limit = "10",
            sortBy = "deletedAt",
            order = "desc"
        } = req.query;

        // Validate pagination parameters
        if (
            !/^[1-9]\d*$/.test(page) ||
            !/^[1-9]\d*$/.test(limit)
        ) {
            return res.status(400).json({
                message: "Page and limit must be positive integers"
            });
        }

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        if (
            !Number.isSafeInteger(pageNumber) ||
            !Number.isSafeInteger(limitNumber) ||
            limitNumber > 100
        ) {
            return res.status(400).json({
                message: "Invalid pagination values. Maximum limit is 100"
            });
        }

        const skip = (pageNumber - 1) * limitNumber;

        if (!Number.isSafeInteger(skip)) {
            return res.status(400).json({
                message: "Page number is too large"
            });
        }

        // Validate sorting parameters
        const allowedSortFields = [
            "_id",
            "createdAt",
            "updatedAt",
            "deletedAt"
        ];

        if (!allowedSortFields.includes(sortBy)) {
            return res.status(400).json({
                message: "Invalid sortBy field"
            });
        }

        if (!["asc", "desc"].includes(order)) {
            return res.status(400).json({
                message: "Order must be asc or desc"
            });
        }

        // Find KeyObject belonging to authenticated organization
        const keyObject = await KeyObject.findOne({
            name: keyObjectName,
            organizationId: req.organization._id
        });

        if (!keyObject) {
            return res.status(404).json({
                message: "KeyObject not found"
            });
        }

        // Build query for deleted documents
        const searchQuery = {
            organizationId: req.organization._id,
            keyObjectId: keyObject._id,
            deletedAt: { $exists: true }
        };

        // Count total deleted documents
        const totalDocuments = await Document.countDocuments(searchQuery);

        const totalPages = Math.ceil(totalDocuments / limitNumber);

        // Retrieve paginated deleted documents
        const documents = await Document.find(searchQuery)
            .sort({ [sortBy]: order === "asc" ? 1 : -1 })
            .skip(skip)
            .limit(limitNumber);

        res.status(200).json({
            message: "Trash retrieved successfully",
            pagination: {
                totalDocuments,
                totalPages,
                currentPage: pageNumber,
                limit: limitNumber
            },
            count: documents.length,
            documents
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to retrieve trash",
            error: error.message
        });

    }
};
