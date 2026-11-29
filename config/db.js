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
    conn.release();
} catch (err) {
    console.error("Database connection failed:", err.message);
}

export default db;