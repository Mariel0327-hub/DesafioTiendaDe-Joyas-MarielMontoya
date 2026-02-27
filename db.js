const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "joyas",
  password: "lilo",
  port: 5433,
});

module.exports = pool;