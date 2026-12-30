import { useState } from "react";
import api from "../api/client";
import { parseCsv } from "../utils/csv";

const COLUMNS = ["admission_no", "name", "gender", "date_of_birth", "grade", "division", "house"];
const TEMPLATE = `${COLUMNS.join(",")}\n1001,Example Student,Male,2013-05-21,8,A,Valluvar\n`;

export default function ImportStudents({ onImported }) {
  const [rows, setRows] = useState([]);
  const [report, setReport] = useState(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (data, dryRun) => {
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/students/bulk", { rows: data, dryRun });
      setReport(res.data);
      setDone(!dryRun);
      if (!dryRun) await onImported();
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const choose = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setReport(null);

    const [header = [], ...lines] = parseCsv(await file.text());
    const keys = header.map((cell) => cell.trim().toLowerCase().replace(/\s+/g, "_"));
    const missing = ["name", "gender", "grade", "division", "house"].filter((key) => !keys.includes(key));
    if (missing.length) {
      setError(`Missing columns: ${missing.join(", ")}`);
      return;
    }

    const data = lines.map((cells) => Object.fromEntries(keys.map((key, i) => [key, cells[i] ?? ""])));
    setRows(data);
    await send(data, true);
  };

  const problems = report ? [...report.errors, ...report.duplicates.map((d) => ({ ...d, reason: "already registered" }))] : [];

  return (
    <section className="card">
      <div className="panel-head-row">
        <div>
          <h3>Register Many Students (CSV)</h3>
          <p className="muted">Fill the template in Excel, save it as "CSV UTF-8", then upload. You can check it before saving.</p>
        </div>
        <div className="toolbar">
          <a className="btn ghost" download="students-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`}>Download template</a>
          <label className="btn secondary">
            Choose CSV file
            <input type="file" accept=".csv,text/csv" hidden onChange={choose} disabled={busy} />
          </label>
        </div>
      </div>

      {busy && <p className="muted">Working...</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {report && (
        <>
          <p className={done ? "success-text" : ""}>
            {done ? `${report.added} students registered.` : `${report.total} rows: ${report.added} ready to add.`}
            {` ${report.duplicates.length} already registered, ${report.errors.length} with problems.`}
          </p>
          {!done && report.added > 0 && (
            <button className="btn" disabled={busy} onClick={() => send(rows, false)}>Register {report.added} students</button>
          )}
          {problems.length > 0 && (
            <table>
              <thead><tr><th>Row</th><th>Name</th><th>Problem</th></tr></thead>
              <tbody>
                {problems.slice(0, 50).map((p) => (
                  <tr key={p.line}><td>{p.line}</td><td>{p.name}</td><td>{p.reason}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          {problems.length > 50 && <p className="muted">Showing 50 of {problems.length}. Fix these and upload again.</p>}
        </>
      )}
    </section>
  );
}
