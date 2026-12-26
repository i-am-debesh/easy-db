
const validateDocument = (value) => {

    if (Array.isArray(value)) {
        return value.every(validateDocument);
    }

    if (value !== null && typeof value === "object") {

        for (const key of Object.keys(value)) {

            // Reject MongoDB operators and unsafe property names
            if (
                key.startsWith("$") ||
                key.includes(".") ||
                key === "__proto__" ||
                key === "constructor" ||
                key === "prototype"
            ) {
                return false;
            }

            if (!validateDocument(value[key])) {
                return false;
            }

        }

    }

    return true;

};

export default validateDocument;
