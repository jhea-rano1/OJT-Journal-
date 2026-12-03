import "dotenv/config";
import express from "express";
import cors from "cors";
import attendanceRouter from "./routes/attendance.js";
import evaluationsRouter from "./routes/evaluations.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true, database: "SQLite" }));
app.use("/api/attendance", attendanceRouter);
app.use("/api/evaluations", evaluationsRouter);

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API running at http://localhost:${port}`));
