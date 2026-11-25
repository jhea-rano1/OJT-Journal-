import { Router } from "express";
import pool from "../db.js";
import { localDateTime, hoursBetween } from "../utils/time.js";
const router = Router();

router.get("/", async (req,res,next) => {
  try {
    let sql = "SELECT * FROM attendance WHERE 1=1";
    const args = [];
    if (req.query.from) { sql += " AND attendance_date >= ?"; args.push(req.query.from); }
    if (req.query.to) { sql += " AND attendance_date <= ?"; args.push(req.query.to); }
    if (req.query.traineeId) { sql += " AND trainee_id = ?"; args.push(String(req.query.traineeId).trim()); }
    sql += " ORDER BY attendance_date DESC, time_in DESC";
    const [rows] = await pool.execute(sql,args);
    res.json(rows.map(r => ({...r, training_hours:hoursBetween(r.time_in,r.time_out)})));
  } catch(e) { next(e); }
});

router.post("/time-in", async (req,res,next) => {
  try {
    const traineeId = String(req.body.traineeId || "").trim();
    const traineeName = String(req.body.traineeName || "").trim();
    if (!traineeId || !traineeName) return res.status(400).json({message:"Trainee ID and full name are required."});
    if (traineeId.length > 50 || traineeName.length > 150) return res.status(400).json({message:"ID or name is too long."});
    const now = localDateTime();
    const [result] = await pool.execute(
      "INSERT INTO attendance (trainee_id,trainee_name,attendance_date,time_in) VALUES (?,?,?,?)",
      [traineeId,traineeName,now.date,now.time]
    );
    const [rows] = await pool.execute("SELECT * FROM attendance WHERE id=?",[result.insertId]);
    res.status(201).json({message:"Time In recorded successfully.",record:rows[0]});
  } catch(e) {
    if (e.code === "ER_DUP_ENTRY") return res.status(409).json({message:"This trainee already has a Time In record today."});
    next(e);
  }
});

router.post("/:id/time-out", async (req,res,next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({message:"Invalid attendance ID."});
    const [found] = await pool.execute("SELECT * FROM attendance WHERE id=?",[id]);
    if (!found.length) return res.status(404).json({message:"Attendance record not found."});
    if (found[0].time_out) return res.status(409).json({message:"Time Out already recorded."});
    const now = localDateTime();
    if (now.date !== found[0].attendance_date) return res.status(400).json({message:"Time Out must be recorded on the same date as Time In in this version."});
    if (hoursBetween(found[0].time_in,now.time) === null) return res.status(400).json({message:"Time Out must be later than Time In."});
    await pool.execute("UPDATE attendance SET time_out=? WHERE id=?",[now.time,id]);
    const [rows] = await pool.execute("SELECT * FROM attendance WHERE id=?",[id]);
    res.json({message:"Time Out recorded successfully.",record:{...rows[0],training_hours:hoursBetween(rows[0].time_in,rows[0].time_out)}});
  } catch(e) { next(e); }
});

router.get("/summary", async (_req,res,next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT COUNT(*) total_records,
      SUM(time_out IS NOT NULL) completed_days,
      SUM(time_out IS NULL) open_records,
      COALESCE(SUM(CASE WHEN time_out IS NOT NULL THEN TIME_TO_SEC(TIMEDIFF(time_out,time_in))/3600 ELSE 0 END),0) total_hours
      FROM attendance`);
    const r = rows[0];
    res.json({
      total_records:Number(r.total_records || 0), completed_days:Number(r.completed_days || 0),
      open_records:Number(r.open_records || 0), total_hours:Math.round(Number(r.total_hours || 0)*100)/100
    });
  } catch(e) { next(e); }
});
export default router;
