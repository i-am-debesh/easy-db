
import EasyDB from "./src/index.js";

const API_KEY = process.env.EASYDB_API_KEY;

if (!API_KEY) {
    throw new Error("Set the EASYDB_API_KEY environment variable first");
}

const db = new EasyDB(API_KEY);

const keyObjectName = "sdk_test_v1";

const employees = db.keyObject(keyObjectName);

const runTests = async () => {

    try {

        console.log("\n--- EASYDB SDK TESTING ---\n");

        // 1. Create KeyObject
        console.log("1. Creating KeyObject...");
        console.log(await db.createKeyObject(keyObjectName));

        // 2. Insert documents
        console.log("\n2. Inserting documents...");

        console.log(await employees.push({
            employeeId: 901,
            name: "Rahul",
            department: "IT",
            salary: 50000
        }));

        console.log(await employees.push({
            employeeId: 902,
            name: "Priya",
            department: "IT",
            salary: 55000
        }));

        // 3. Retrieve all documents
        console.log("\n3. Getting all documents...");
        console.log(await employees.getAll({
            page: 1,
            limit: 10
        }));

        // 4. Find documents
        console.log("\n4. Finding IT employees...");
        console.log(await employees.find(
            { department: "IT" },
            { page: 1, limit: 10 }
        ));

        // 5. Update one document
        console.log("\n5. Updating one document...");
        console.log(await employees.update(
            { name: "Rahul" },
            { salary: 60000 }
        ));

        // 6. Update multiple documents
        console.log("\n6. Updating multiple documents...");
        console.log(await employees.updateMany(
            { department: "IT" },
            { status: "Active" }
        ));

        // 7. Soft-delete one document
        console.log("\n7. Deleting one document...");
        console.log(await employees.delete({
            name: "Rahul"
        }));

        // 8. Restore document
        console.log("\n8. Restoring document...");
        console.log(await employees.restore({
            name: "Rahul"
        }));

        // 9. Soft-delete multiple documents
        console.log("\n9. Deleting multiple documents...");
        console.log(await employees.deleteMany({
            department: "IT"
        }));

        // 10. Retrieve Trash
        console.log("\n10. Retrieving Trash...");
        console.log(await employees.trash({
            page: 1,
            limit: 10
        }));

        // 11. Permanently delete documents
        console.log("\n11. Permanently deleting documents...");
        console.log(await employees.permanentDelete({
            department: "IT"
        }));

        // 12. Get KeyObject details
        console.log("\n12. Getting KeyObject details...");
        console.log(await db.getKeyObjectDetails(keyObjectName));

        // 13. Drop test KeyObject
        console.log("\n13. Dropping test KeyObject...");
        console.log(await db.dropKeyObject(keyObjectName));

        console.log("\nALL SDK TESTS COMPLETED!");

    } catch (error) {

        console.error("\nSDK TEST FAILED:");
        console.error(error.message);

    }

};

runTests();
