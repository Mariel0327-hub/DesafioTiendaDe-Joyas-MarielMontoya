const express = require("express");
const pool = require("./db");
const reportes = require("./middlewares/reportes");
const hateoas = require("./middlewares/utils/hateoas");

const app = express();
app.use(express.json());
app.use(reportes);

// GET /joyas?limits=3&page=1&order_by=stock_ASC
app.get("/joyas", async (req, res) => {
  try {
    const { limits = 10, page = 1, order_by = "id_ASC" } = req.query;

    const limit = Number(limits);
    const pageNum = Number(page);

    if (!Number.isInteger(limit) || limit <= 0) {
      return res.status(400).json({ message: "limits debe ser un entero > 0" });
    }
    if (!Number.isInteger(pageNum) || pageNum <= 0) {
      return res.status(400).json({ message: "page debe ser un entero > 0" });
    }

    // order_by ejemplo: stock_ASC
    const parts = String(order_by).split("_");
    const campoRaw = parts[0] || "id";
    const direccionRaw = parts[1] || "ASC";

    const campo = campoRaw.toLowerCase();
    const direccion = direccionRaw.toUpperCase();

    const camposPermitidos = ["id", "precio", "stock", "nombre", "categoria", "metal"];
    const direccionesPermitidas = ["ASC", "DESC"];

    if (!camposPermitidos.includes(campo) || !direccionesPermitidas.includes(direccion)) {
      return res
        .status(400)
        .json({ message: "order_by inválido. Ej: stock_ASC, precio_DESC" });
    }

    const offset = (pageNum - 1) * limit;

    // Total real en BD (para que 'total' sea el total de joyas)
    const countQuery = "SELECT COUNT(*) AS total FROM joyas;";
    const countResult = await pool.query(countQuery);
    const total = Number(countResult.rows[0].total);

    // Campo/dirección validados => interpolación segura
    const query = `SELECT * FROM joyas ORDER BY ${campo} ${direccion} LIMIT $1 OFFSET $2;`;
    const values = [limit, offset];

    const { rows } = await pool.query(query, values);

    return res.json({
      total,
      page: pageNum,
      limits: limit,
      results: hateoas(rows),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error al obtener joyas" });
  }
});

// GET /joyas/filtros?precio_min=20000&precio_max=50000&categoria=collares&metal=oro
app.get("/joyas/filtros", async (req, res) => {
  try {
    const { precio_min, precio_max, categoria, metal } = req.query;

    let query = "SELECT * FROM joyas WHERE 1=1";
    const values = [];

    // precio_min: usualmente >=
    if (precio_min !== undefined) {
      const n = Number(precio_min);
      if (Number.isNaN(n)) {
        return res.status(400).json({ message: "precio_min debe ser numérico" });
      }
      values.push(n);
      query += ` AND precio >= $${values.length}`;
    }

    // precio_max: usualmente <=
    if (precio_max !== undefined) {
      const n = Number(precio_max);
      if (Number.isNaN(n)) {
        return res.status(400).json({ message: "precio_max debe ser numérico" });
      }
      values.push(n);
      query += ` AND precio <= $${values.length}`;
    }

    if (categoria) {
      values.push(String(categoria));
      query += ` AND categoria = $${values.length}`;
    }

    if (metal) {
      values.push(String(metal));
      query += ` AND metal = $${values.length}`;
    }

    query += " ORDER BY id ASC;";

    // Parametrizada => cumple SQL Injection (Req 5)
    const { rows } = await pool.query(query, values);
    return res.json(rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error al filtrar joyas" });
  }
});

app.get("/", (req, res) => {
  res.send("API Tienda de Joyas funcionando");
});

app.listen(3000, () => {
  console.log("Servidor corriendo en http://localhost:3000");
});