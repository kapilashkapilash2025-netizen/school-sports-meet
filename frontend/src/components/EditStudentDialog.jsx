import { useEffect, useState } from "react";
import api from "../api/client";

const HOUSES = [
  ["VALUVAR", "Valuvar House"],
  ["BARATHI", "Barathi House"],
  ["VIPULANTHAR", "Vipulanthar House"],
  ["NAVALAR", "Navalar House"]
];

export default function EditStudentDialog({ student, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: student.name,
    date_of_birth: student.date_of_birth || "",
    grade: student.grade,
    division: student.division,
    house: HOUSES.find(([, label]) => label === student.house_name)?.[0] || ""
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.put(`/students/${student.id}`, {
        ...form,
        gender: student.gender,
        student_number: student.student_number,
        birth_certificate_number: student.birth_certificate_number,
        nic_number: student.nic_number
      });
      await onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Edit failed.");
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="edit-student-title" onSubmit={submit}>
        <h3 id="edit-student-title">Edit {student.student_id}</h3>
        <label>Name<input required autoFocus value={form.name} onChange={update("name")} /></label>
        <label>Date of birth<input type="date" value={form.date_of_birth} onChange={update("date_of_birth")} /></label>
        <label>Grade<input required value={form.grade} onChange={update("grade")} /></label>
        <label>Class / Division<input required value={form.division} onChange={update("division")} /></label>
        <label>
          House
          <select required value={form.house} onChange={update("house")}>
            {HOUSES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </div>
  );
}
