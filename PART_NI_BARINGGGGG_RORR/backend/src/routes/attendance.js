import { Router } from "express";
import db from "../db.js";

const router = Router();
const today = () => new Date().toISOString().slice(0, 10);
const nowTime = () => new Date().toTimeString().slice(0, 8);

router.get("/", (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM attendance
    WHERE (? = '' OR attendance_date = ?)
    ORDER BY attendance_date DESC, id DESC
  `).all(req.query.date || "", req.query.date || "");
  res.json(rows);
});

router.post("/time-in", (req, res) => {
  const { trainee_id, trainee_name } = req.body;
  if (!trainee_id?.trim() || !trainee_name?.trim())
    return res.status(400).json({ error: "Trainee ID and name are required." });

  const date = today();
  try {
    const result = db.prepare(`
      INSERT INTO attendance (trainee_id, trainee_name, attendance_date, time_in)
      VALUES (?, ?, ?, ?)
    `).run(trainee_id.trim(), trainee_name.trim(), date, nowTime());
    res.status(201).json(db.prepare("SELECT * FROM attendance WHERE id = ?").get(result.lastInsertRowid));
  } catch (e) {
    if (String(e.message).includes("UNIQUE"))
      return res.status(409).json({ error: "Time In has already been recorded for this trainee today." });
    res.status(500).json({ error: "Could not save Time In." });
  }
});

router.post("/time-out", (req, res) => {
  const { trainee_id } = req.body;
  if (!trainee_id?.trim()) return res.status(400).json({ error: "Trainee ID is required." });
  const row = db.prepare("SELECT * FROM attendance WHERE trainee_id = ? AND attendance_date = ?")
    .get(trainee_id.trim(), today());
  if (!row) return res.status(404).json({ error: "No Time In record found for today." });
  if (row.time_out) return res.status(409).json({ error: "Time Out has already been recorded." });

  db.prepare("UPDATE attendance SET time_out = ? WHERE id = ?").run(nowTime(), row.id);
  res.json(db.prepare("SELECT * FROM attendance WHERE id = ?").get(row.id));
});

router.get("/summary", (_req, res) => {
  const rows = db.prepare("SELECT time_in, time_out FROM attendance WHERE time_in IS NOT NULL AND time_out IS NOT NULL").all();
  const totalMinutes = rows.reduce((sum, r) => {
    const [ih, im, is] = r.time_in.split(":").map(Number);
    const [oh, om, os] = r.time_out.split(":").map(Number);
    let mins = (oh * 3600 + om * 60 + os - (ih * 3600 + im * 60 + is)) / 60;
    if (mins < 0) mins += 24 * 60;
    return sum + mins;
  }, 0);
  res.json({ completed_days: rows.length, total_hours: Number((totalMinutes / 60).toFixed(2)) });
});

export default router;
