import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({

    organizationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        required: true
    },

    keyObjectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "KeyObject",
        required: true
    },

    data: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },

    deletedAt: {
        type: Date
    }

}, {
    timestamps: true
});

// Permanently delete soft-deleted documents after 20 days
documentSchema.index(
    { deletedAt: 1 },
    { expireAfterSeconds: 20 * 24 * 60 * 60 }
);

// Compound index for faster document retrieval
documentSchema.index({
    organizationId: 1,
    keyObjectId: 1,
    deletedAt: 1,
    _id: 1
});

const Document = mongoose.model(
    "Document",
    documentSchema
);

export default Document;
