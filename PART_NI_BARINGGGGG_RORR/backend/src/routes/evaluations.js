import { Router } from "express";
import db from "../db.js";

const router = Router();
const fields = ["punctuality", "work_quality", "teamwork", "communication", "initiative"];

router.get("/", (_req, res) => {
  res.json(db.prepare("SELECT * FROM evaluations ORDER BY id DESC").all());
});

router.post("/", (req, res) => {
  const { trainee_id, trainee_name, supervisor_name, comments = "" } = req.body;
  if (!trainee_id?.trim() || !trainee_name?.trim() || !supervisor_name?.trim())
    return res.status(400).json({ error: "Trainee ID, trainee name, and supervisor name are required." });

  const ratings = fields.map(f => Number(req.body[f]));
  if (ratings.some(n => !Number.isInteger(n) || n < 1 || n > 5))
    return res.status(400).json({ error: "All five ratings must be whole numbers from 1 to 5." });

  const result = db.prepare(`
    INSERT INTO evaluations
    (trainee_id, trainee_name, supervisor_name, punctuality, work_quality, teamwork, communication, initiative, comments)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(trainee_id.trim(), trainee_name.trim(), supervisor_name.trim(), ...ratings, String(comments));

  res.status(201).json(db.prepare("SELECT * FROM evaluations WHERE id = ?").get(result.lastInsertRowid));
});

export default router;
