
import Organization from "../models/Organization.js";
import crypto from "crypto";
import hashApiKey from "../utils/apiKeyUtils.js";


export const registerOrganization = async (req, res) => {

    try {

        const { name } = req.body;
        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Organization name is required and must be a valid string"
            });
        }

        if (name.trim().length < 2 || name.trim().length > 100) {
            return res.status(400).json({
                message: "Organization name must be between 2 and 100 characters"
            });
        }

        // Check whether name exists
        const existingOrg = await Organization.findOne({ name });

        if (existingOrg) {
            return res.status(409).json({
                message: "Organization already exists"
            });
        }

        // Generate API key
        const apiKey = crypto.randomBytes(32).toString("hex");

        const apiKeyHash = hashApiKey(apiKey);

        // Create organization
        const organization = await Organization.create({
            name,
            apiKeyHash
        });

        res.status(201).json({
            message: "Organization registered successfully",
            organization: {
                id: organization._id,
                name: organization.name,
                apiKey: apiKey
            }
        });

    } catch (error) {

    if (error.code === 11000) {
        return res.status(409).json({
            message: "Organization name already exists"
        });
    }

    res.status(500).json({
        message: "Registration failed",
        error: error.message
    });

}

};


export const regenerateApiKey = async (req, res) => {

    try {

        // Generate a new API key
        const newApiKey = crypto.randomBytes(32).toString("hex");

        // Hash the new API key
        const newApiKeyHash = hashApiKey(newApiKey);

        // Replace the old hash with the new hash
        await Organization.updateOne(
            { _id: req.organization._id },
            {
                $set: { apiKeyHash: newApiKeyHash },
                $unset: { apiKey: "" }
            }
        );

        res.status(200).json({
            message: "API key regenerated successfully",
            apiKey: newApiKey
        });

    } catch (error) {

        res.status(500).json({
            message: "API key regeneration failed",
            error: error.message
        });

    }

};

