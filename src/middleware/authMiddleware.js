
import Organization from "../models/Organization.js";
import hashApiKey from "../utils/apiKeyUtils.js";

const authenticateOrganization = async (req, res, next) => {

    try {

        const apiKey = req.headers["x-api-key"];

        // Check if API key is provided
        if (!apiKey) {
            return res.status(401).json({
                message: "API key is missing"
            });
        }

        // Validate API key format
        if (!/^[a-f0-9]{64}$/i.test(apiKey)) {
            return res.status(401).json({
                message: "Invalid API key format"
            });
        }

        // Hash the incoming API key
        const apiKeyHash = hashApiKey(apiKey);

        // Find organization using hashed API key
        const organization = await Organization.findOne({
            apiKeyHash
        });

        // Reject invalid API key
        if (!organization) {
            return res.status(401).json({
                message: "Invalid API key"
            });
        }

        // Attach authenticated organization to request
        req.organization = organization;

        next();

    } catch (error) {

        res.status(500).json({
            message: "Authentication failed",
            error: error.message
        });

    }

};

export default authenticateOrganization;
