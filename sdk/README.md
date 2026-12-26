# EasyDB

A simple JavaScript SDK for interacting with the EasyDB database service.

## Installation

```bash
npm install easydb391bydebesh
```

## Getting Started

```javascript
import EasyDB from "easydb391bydebesh";

const db = new EasyDB("YOUR_API_KEY");
```

## Create a KeyObject

```javascript
await db.createKeyObject("employees");
```

## Insert Documents

```javascript
const employees = db.keyObject("employees");

await employees.push({
    employeeId: 101,
    name: "Rahul",
    department: "IT",
    salary: 50000
});
```

## Retrieve Documents

```javascript
const result = await employees.getAll({
    page: 1,
    limit: 10
});

console.log(result.documents);
```

## Find Documents

```javascript
const result = await employees.find(
    { department: "IT" },
    { page: 1, limit: 10 }
);

console.log(result.documents);
```

## Update Documents

```javascript
await employees.update(
    { name: "Rahul" },
    { salary: 60000 }
);
```

## Delete Documents

```javascript
await employees.delete({ name: "Rahul" });
```

## Restore Documents

```javascript
await employees.restore({ name: "Rahul" });
```

## Retrieve Deleted Documents

```javascript
const trash = await employees.trash({
    page: 1,
    limit: 10
});

console.log(trash.documents);
```

## Bulk Operations

```javascript
await employees.updateMany(
    { department: "IT" },
    { status: "Active" }
);

await employees.deleteMany({
    department: "IT"
});
```

## Permanently Delete Documents

```javascript
await employees.permanentDelete({
    name: "Rahul"
});
```

## KeyObject Management

```javascript
// Retrieve all KeyObjects
const keyObjects = await db.getKeyObjects();

// Retrieve KeyObject details
const details = await db.getKeyObjectDetails("employees");

// Drop a KeyObject and its documents
await db.dropKeyObject("employees");
```

## Configuration

```javascript
const db = new EasyDB(
    "YOUR_API_KEY",
    "http://localhost:5000/api"
);
```

The second argument is optional. It allows you to specify a custom EasyDB API endpoint.

## Requirements

- Node.js with native Fetch API support.
- A valid EasyDB API key.

## License

All rights reserved. This package is distributed under its author's terms.