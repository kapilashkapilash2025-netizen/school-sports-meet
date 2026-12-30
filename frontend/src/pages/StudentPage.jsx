import ImportStudents from "../components/ImportStudents";
import EditStudentDialog from "../components/EditStudentDialog";
import { houseClass } from "../utils/house";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import StudentForm from "../components/StudentForm";

export default function StudentPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [addError, setAddError] = useState("");
  const [addSuccess, setAddSuccess] = useState("");
  const [editing, setEditing] = useState(null);
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = async (q = "", nextPage = 1) => {
    const [list, count] = await Promise.all([
      api.get("/students", { params: { search: q, page: nextPage } }),
      api.get("/students/count", { params: { search: q } })
    ]);
    setStudents(list.data);
    setTotal(count.data.total);
    setPage(nextPage);
  };

  useEffect(() => {
    load();
  }, []);

  const addStudent = async (payload) => {
    setAddError("");
    setAddSuccess("");

    try {
      await api.post("/students", payload);
      await load(search);
      setAddSuccess("Student added successfully. Student ID auto-generated.");
    } catch (error) {
      setAddError(error.response?.data?.message || "Student add failed. Please fill all fields.");
      throw error;
    }
  };

  const deleteStudent = async (id) => {
    const confirmed = window.confirm("Are you sure you want to delete this student?");
    if (!confirmed) return;

    try {
      try {
        await api.delete(`/students/${id}`);
      } catch (error) {
        if (error.response?.status !== 409) throw error;
        if (!window.confirm(`${error.response.data.message}\n\nDelete anyway?`)) return;
        await api.delete(`/students/${id}`, { params: { force: true } });
      }
      await load(search);
    } catch (error) {
      window.alert(error.response?.data?.message || "Delete failed.");
    }
  };

  return (
    <div>
      <div className="page-head">
        <h2>Student Management</h2>
      </div>

      <section className="card">
        <h3>Add Student (Student ID is auto generated)</h3>
        <StudentForm onSubmit={addStudent} />
        {addError && <p className="error">{addError}</p>}
        {addSuccess && <p className="success-text">{addSuccess}</p>}
      </section>

      <ImportStudents onImported={() => load()} />

      <section className="card">
        <div className="panel-head-row">
          <h3>Students ({total})</h3>
          <form className="toolbar" onSubmit={(e) => { e.preventDefault(); load(search); }}>
            <input aria-label="Search students" placeholder="Search by ID or name" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button className="btn" type="submit">Search</button>
          </form>
        </div>

        <table>
          <thead>
            <tr>
              <th>Student ID</th><th>Name</th><th>Gender</th><th>Grade</th><th>Division</th><th>House</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>{s.student_id}</td>
                <td><strong>{s.name}</strong></td>
                <td>{s.gender}</td>
                <td>{s.grade}</td>
                <td>{s.division}</td>
                <td><span className={`house-badge ${houseClass(s.house_name)}`}>{s.house_name}</span></td>
                <td>
                  <div className="action-cell">
                    <button className="btn ghost small" onClick={() => navigate(`/student-profile?studentId=${s.id}`)}>View</button>
                    <button className="btn secondary small" onClick={() => setEditing(s)}>Edit</button>
                    <button className="btn danger small" onClick={() => deleteStudent(s.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr><td colSpan={7} className="empty-cell">No students yet. Add the first one above.</td></tr>
            )}
          </tbody>
        </table>

        {total > 100 && (
          <div className="pager">
            <button className="btn ghost small" disabled={page === 1} onClick={() => load(search, page - 1)}>Previous</button>
            <span>Page {page} of {Math.ceil(total / 100)}</span>
            <button className="btn ghost small" disabled={page * 100 >= total} onClick={() => load(search, page + 1)}>Next</button>
          </div>
        )}
      </section>

      {editing && (
        <EditStudentDialog
          student={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await load(search); }}
        />
      )}
    </div>
  );
}
