
class EasyDBKeyObject {

    constructor(client, name) {

        if (
            typeof name !== "string" ||
            !name.trim()
        ) {
            throw new Error("A valid KeyObject name is required");
        }

        this.client = client;
        this.name = name;

        this.endpoint = `/documents/${encodeURIComponent(name)}`;

    }

    // Insert a document
    async push(data) {

        return this.client.request(
            "POST",
            `${this.endpoint}/push`,
            { data }
        );

    }

    // Retrieve all active documents
    async getAll(options = {}) {

        const query = new URLSearchParams(options).toString();

        return this.client.request(
            "GET",
            `${this.endpoint}/getAll${query ? `?${query}` : ""}`
        );

    }

    // Find documents
    async find(filter, options = {}) {

        const query = new URLSearchParams(options).toString();

        return this.client.request(
            "POST",
            `${this.endpoint}/find${query ? `?${query}` : ""}`,
            filter
        );

    }

    // Update the first matching document
    async update(filter, update) {

        return this.client.request(
            "PATCH",
            `${this.endpoint}/update`,
            { filter, update }
        );

    }

    // Soft-delete the first matching document
    async delete(filter) {

        return this.client.request(
            "DELETE",
            `${this.endpoint}/delete`,
            { filter }
        );

    }

    // Restore a deleted document
    async restore(filter) {

        return this.client.request(
            "PATCH",
            `${this.endpoint}/restore`,
            { filter }
        );

    }

    // Retrieve deleted documents
    async trash(options = {}) {

        const query = new URLSearchParams(options).toString();

        return this.client.request(
            "GET",
            `${this.endpoint}/trash${query ? `?${query}` : ""}`
        );

    }

    // Update multiple matching documents
    async updateMany(filter, update) {

        return this.client.request(
            "PATCH",
            `${this.endpoint}/updateMany`,
            { filter, update }
        );

    }

    // Soft-delete multiple matching documents
    async deleteMany(filter) {

        return this.client.request(
            "DELETE",
            `${this.endpoint}/deleteMany`,
            { filter }
        );

    }

    // Permanently delete matching documents from Trash
    async permanentDelete(filter) {

        return this.client.request(
            "DELETE",
            `${this.endpoint}/permanentDelete`,
            { filter }
        );

    }

}

export default EasyDBKeyObject;
