import "dotenv/config";
import mysql from "mysql2/promise";

const dbConfig = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,
};

if (process.env.DB_SSL === "true") {
    dbConfig.ssl = {
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
    };
}

const db = mysql.createPool(dbConfig);


try {
    const conn = await db.getConnection();
    console.log("MySQL connected successfully!");
    await conn.execute(`
        CREATE TABLE IF NOT EXISTS wishlists (
            USER_ID VARCHAR(255) NOT NULL,
            property_id VARCHAR(256) NOT NULL,
            CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (USER_ID, property_id),
            FOREIGN KEY (USER_ID) REFERENCES users(ID) ON DELETE CASCADE,
            FOREIGN KEY (property_id) REFERENCES properties(ID) ON DELETE CASCADE
        )
    `);
    conn.release();
} catch (err) {
    console.error("Database connection failed:", err.message);
}

export default db;