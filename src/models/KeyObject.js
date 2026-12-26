
import mongoose from "mongoose";

const keyObjectSchema = new mongoose.Schema({

    organizationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        required: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    }

}, {
    timestamps: true
});

// Prevent duplicate KeyObjects within an organization
keyObjectSchema.index(
    { organizationId: 1, name: 1 },
    { unique: true }
);

const KeyObject = mongoose.model(
    "KeyObject",
    keyObjectSchema
);

export default KeyObject;
