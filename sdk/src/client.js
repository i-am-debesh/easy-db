
class EasyDBClient {

    constructor(apiKey, baseURL = "https://easydb-api.onrender.com/api") {

        if (
            typeof apiKey !== "string" ||
            !/^[a-f0-9]{64}$/i.test(apiKey)
        ) {
            throw new Error("A valid EasyDB API key is required");
        }

        this.apiKey = apiKey;
        this.baseURL = baseURL.replace(/\/+$/, "");

    }

    async request(method, endpoint, body = null) {

        const options = {
            method,
            headers: {
                "Content-Type": "application/json",
                "x-api-key": this.apiKey
            }
        };

        if (body !== null) {
            options.body = JSON.stringify(body);
        }

        let response;

        try {
            response = await fetch(
                `${this.baseURL}${endpoint}`,
                options
            );
        } catch (error) {
            throw new Error(
                `Unable to connect to EasyDB: ${error.message}`
            );
        }

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error("EasyDB returned an invalid response");
        }

        if (!response.ok) {
            throw new Error(
                result.message || "EasyDB request failed"
            );
        }

        return result;

    }

}

export default EasyDBClient;
