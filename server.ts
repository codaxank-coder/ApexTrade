import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("trading.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    symbol TEXT NOT NULL,
    type TEXT NOT NULL, -- 'LONG' or 'SHORT'
    entry_price REAL NOT NULL,
    exit_price REAL NOT NULL,
    tp REAL,
    sl REAL,
    quantity REAL NOT NULL,
    entry_date TEXT NOT NULL,
    exit_date TEXT NOT NULL,
    pnl REAL NOT NULL,
    strategy TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/trades", (req, res) => {
    const trades = db.prepare("SELECT * FROM trades ORDER BY exit_date DESC").all();
    res.json(trades);
  });

  app.post("/api/trades", (req, res) => {
    const { symbol, type, entry_price, exit_price, tp, sl, quantity, entry_date, exit_date, strategy, notes } = req.body;
    
    // Calculate PnL
    const pnl = type === "LONG" 
      ? (exit_price - entry_price) * quantity 
      : (entry_price - exit_price) * quantity;

    const stmt = db.prepare(`
      INSERT INTO trades (symbol, type, entry_price, exit_price, tp, sl, quantity, entry_date, exit_date, pnl, strategy, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(symbol, type, entry_price, exit_price, tp, sl, quantity, entry_date, exit_date, pnl, strategy, notes);
    res.json({ id: result.lastInsertRowid, pnl });
  });

  app.delete("/api/trades/:id", (req, res) => {
    db.prepare("DELETE FROM trades WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve("dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
