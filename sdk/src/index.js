
import EasyDBClient from "./client.js";
import EasyDBKeyObject from "./keyObject.js";

class EasyDB {

    constructor(apiKey, baseURL) {

        this.client = new EasyDBClient(apiKey, baseURL);

    }

    // Create a KeyObject
    async createKeyObject(name) {

        return this.client.request(
            "POST",
            "/keyobjects/create",
            { name }
        );

    }

    // Retrieve all KeyObjects
    async getKeyObjects() {

        return this.client.request(
            "GET",
            "/keyobjects"
        );

    }

    // Get a KeyObject instance
    keyObject(name) {

        return new EasyDBKeyObject(this.client, name);

    }

    // Get KeyObject details
    async getKeyObjectDetails(name) {

        return this.client.request(
            "GET",
            `/keyobjects/${encodeURIComponent(name)}`
        );

    }

    // Drop a KeyObject and its documents
    async dropKeyObject(name) {

        return this.client.request(
            "DELETE",
            `/keyobjects/${encodeURIComponent(name)}/drop`
        );

    }

}

export default EasyDB;
