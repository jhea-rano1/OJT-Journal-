import { useEffect, useState } from "react";
import api from "./api";

const blankEval = { trainee_id:"", trainee_name:"", supervisor_name:"", punctuality:5, work_quality:5, teamwork:5, communication:5, initiative:5, comments:"" };

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [attendance, setAttendance] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [summary, setSummary] = useState({ completed_days:0, total_hours:0 });
  const [trainee, setTrainee] = useState({ trainee_id:"", trainee_name:"" });
  const [evaluation, setEvaluation] = useState(blankEval);
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const [a,e,s] = await Promise.all([api.get("/attendance"), api.get("/evaluations"), api.get("/attendance/summary")]);
      setAttendance(a.data); setEvaluations(e.data); setSummary(s.data);
    } catch { setMessage("Cannot connect to the backend. Start the backend server first."); }
  }
  useEffect(() => { load(); }, []);

  async function action(url, data) {
    try { await api.post(url, data); setMessage("Saved successfully."); await load(); }
    catch (err) { setMessage(err.response?.data?.error || "Something went wrong."); }
  }

  const nav = ["Dashboard","Attendance / DTR","Training Hours","Supervisor Evaluation"];
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div><b>TESTING LANG PARE</b> <small><br/>OJT MANAGEMENT</small></div></div>
      <p className="nav-label">MAIN MENU</p>
      {nav.map(n=><button key={n} className={page===n?"nav active":"nav"} onClick={()=>{setPage(n);setMessage("");}}>{n}</button>)}
      <div className="side-foot">Attendance & Evaluation<br/> <b>SIR HIRAP SIR:( </b> </div>
    </aside>
    <main className="main">
      
      {message && <div className="notice">{message}</div>}
      {page==="Dashboard" && <>
        <div className="welcome"><div><h2>Welcome to your dashboard</h2><p>Manage trainee attendance, training hours, and supervisor evaluations.</p></div><span>📋</span></div>
        <div className="stats">
          <Stat label="Attendance Records" value={attendance.length} icon="🗓️"/>
          <Stat label="Completed Days" value={summary.completed_days} icon="✓"/>
          <Stat label="Training Hours" value={summary.total_hours} icon="◷"/>
          <Stat label="Evaluations" value={evaluations.length} icon="★"/>
        </div>
        <Panel title="Recent Attendance"><AttendanceTable rows={attendance.slice(0,5)}/></Panel>
      </>}
      {page==="Attendance / DTR" && <div className="columns">
        <Panel title="Record Attendance"><div className="form">
          <Field label="Trainee ID"><input value={trainee.trainee_id} onChange={e=>setTrainee({...trainee,trainee_id:e.target.value})} placeholder="Enter trainee ID"/></Field>
          <Field label="Trainee Name"><input value={trainee.trainee_name} onChange={e=>setTrainee({...trainee,trainee_name:e.target.value})} placeholder="Enter full name"/></Field>
          <button className="primary" onClick={()=>action("/attendance/time-in",trainee)}>Record Time In</button>
          <button className="secondary" onClick={()=>action("/attendance/time-out",{trainee_id:trainee.trainee_id})}>Record Time Out</button>
        </div></Panel>
        <Panel title="Attendance Summary"><div className="big-number">{summary.total_hours} <small>hours</small></div><p className="muted">Total completed training hours</p></Panel>
        <Panel title="Attendance History" wide><AttendanceTable rows={attendance}/></Panel>
      </div>}
      {page==="Training Hours" && <><div className="stats"><Stat label="Completed Days" value={summary.completed_days} icon="✓"/><Stat label="Accumulated Hours" value={summary.total_hours} icon="◷"/></div><Panel title="Training Attendance Records"><AttendanceTable rows={attendance}/></Panel></>}
      {page==="Supervisor Evaluation" && <div className="columns">
        <Panel title="Evaluation Form" wide><div className="form grid-form">
          <Field label="Trainee ID"><input value={evaluation.trainee_id} onChange={e=>setEvaluation({...evaluation,trainee_id:e.target.value})}/></Field>
          <Field label="Trainee Name"><input value={evaluation.trainee_name} onChange={e=>setEvaluation({...evaluation,trainee_name:e.target.value})}/></Field>
          <Field label="Supervisor Name"><input value={evaluation.supervisor_name} onChange={e=>setEvaluation({...evaluation,supervisor_name:e.target.value})}/></Field>
          {["punctuality","work_quality","teamwork","communication","initiative"].map((f)=><Field key={f} label={f.replace("_"," ").replace(/\b\w/g,c=>c.toUpperCase())+" (1–5)"}><select value={evaluation[f]} onChange={e=>setEvaluation({...evaluation,[f]:Number(e.target.value)})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}</option>)}</select></Field>)}
          <Field label="Comments / Feedback"><textarea value={evaluation.comments} onChange={e=>setEvaluation({...evaluation,comments:e.target.value})}/></Field>
          <button className="primary" onClick={async()=>{await action("/evaluations",evaluation);setEvaluation(blankEval);}}>Submit Evaluation</button>
        </div></Panel>
        <Panel title="Evaluation History" wide><div className="table-wrap"><table><thead><tr><th>Trainee</th><th>Supervisor</th><th>Average</th><th>Comments</th></tr></thead><tbody>{evaluations.map(e=><tr key={e.id}><td>{e.trainee_name}</td><td>{e.supervisor_name}</td><td>{((e.punctuality+e.work_quality+e.teamwork+e.communication+e.initiative)/5).toFixed(1)} / 5</td><td>{e.comments}</td></tr>)}</tbody></table></div></Panel>
      </div>}
    </main>
  </div>;
}
function Stat({label,value,icon}) { return <div className="stat"><span>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>; }
function Panel({title,children,wide}) { return <section className={"panel"+(wide?" wide":"")}><h3>{title}</h3>{children}</section>; }
function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label>; }
function AttendanceTable({rows}) { return <div className="table-wrap"><table><thead><tr><th>Date</th><th>Trainee</th><th>ID</th><th>Time In</th><th>Time Out</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.attendance_date}</td><td>{r.trainee_name}</td><td>{r.trainee_id}</td><td>{r.time_in||"—"}</td><td>{r.time_out||"—"}</td></tr>)}{!rows.length&&<tr><td colSpan="5" className="empty">No attendance records yet.</td></tr>}</tbody></table></div>; }
