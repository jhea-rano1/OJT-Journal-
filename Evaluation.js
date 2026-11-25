import { Router } from "express";
import pool from "../db.js";
const router = Router();
const fields = ["punctuality","workQuality","teamwork","communication","initiative"];

router.get("/", async (req,res,next) => {
  try {
    let sql = "SELECT * FROM evaluations";
    const args = [];
    if (req.query.traineeId) { sql += " WHERE trainee_id=?"; args.push(String(req.query.traineeId).trim()); }
    sql += " ORDER BY created_at DESC";
    const [rows] = await pool.execute(sql,args);
    res.json(rows);
  } catch(e) { next(e); }
});

router.post("/", async (req,res,next) => {
  try {
    const id = String(req.body.traineeId || "").trim();
    const name = String(req.body.traineeName || "").trim();
    const supervisor = String(req.body.supervisorName || "").trim();
    const comments = String(req.body.comments || "").trim();
    if (!id || !name || !supervisor) return res.status(400).json({message:"Trainee ID, trainee name, and supervisor name are required."});
    if (id.length>50 || name.length>150 || supervisor.length>150) return res.status(400).json({message:"One or more fields are too long."});
    const ratings = {};
    for (const f of fields) {
      const n = Number(req.body[f]);
      if (!Number.isInteger(n) || n<1 || n>5) return res.status(400).json({message:`${f} must be a whole number from 1 to 5.`});
      ratings[f]=n;
    }
    const [result] = await pool.execute(
      `INSERT INTO evaluations
      (trainee_id,trainee_name,supervisor_name,punctuality,work_quality,teamwork,communication,initiative,comments)
      VALUES (?,?,?,?,?,?,?,?,?)`,
      [id,name,supervisor,ratings.punctuality,ratings.workQuality,ratings.teamwork,ratings.communication,ratings.initiative,comments || null]
    );
    const [rows] = await pool.execute("SELECT * FROM evaluations WHERE id=?",[result.insertId]);
    res.status(201).json({message:"Evaluation submitted successfully.",evaluation:rows[0]});
  } catch(e) { next(e); }
});
export default router;
