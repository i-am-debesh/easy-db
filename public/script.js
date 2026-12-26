
const API_BASE_URL = "/api";

const form = document.getElementById("register-form");
const submitButton = document.getElementById("submit-btn");

const statusBox = document.getElementById("status");
const keyBox = document.getElementById("keybox");
const keyElement = document.getElementById("api-key");
const copyButton = document.getElementById("copy-btn");

// Display status messages
function showStatus(message, type) {
    statusBox.textContent = message;
    statusBox.className = `status ${type}`;
}

// Organization registration
form.addEventListener("submit", async (event) => {

    event.preventDefault();

    keyBox.style.display = "none";
    statusBox.className = "status";

    const name = document.getElementById("org-name").value.trim();

    if (!name) return;

    submitButton.disabled = true;
    submitButton.textContent = "Creating...";

    try {

        const response = await fetch(
            `${API_BASE_URL}/organizations/register`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({ name })
            }
        );

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                result.message ||
                result.error ||
                `Registration failed (${response.status})`
            );
        }

        // Extract API key from response
        const apiKey = result.organization?.apiKey;

        if (!apiKey) {
            throw new Error(
                "Registration succeeded, but API key was not found in the response."
            );
        }

        // Display generated API key
        keyElement.textContent = apiKey;
        keyBox.style.display = "block";

        showStatus(
            "Organization created successfully!",
            "success"
        );

        form.reset();

    } catch (error) {

        showStatus(
            error.message || "Something went wrong.",
            "error"
        );

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Create organization";

    }

});

// Copy API key
copyButton.addEventListener("click", async () => {

    try {

        await navigator.clipboard.writeText(
            keyElement.textContent
        );

        copyButton.textContent = "Copied!";

        setTimeout(() => {
            copyButton.textContent = "Copy API Key";
        }, 1800);

    } catch {

        showStatus(
            "Clipboard access blocked. Select and copy the key manually.",
            "error"
        );

    }

});
