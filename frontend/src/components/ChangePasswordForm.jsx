import { useState } from "react";
import api from "../api/client";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function ChangePasswordForm() {
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState({ text: "", ok: false });
  const [saving, setSaving] = useState(false);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      setMessage({ text: "New passwords do not match.", ok: false });
      return;
    }

    setSaving(true);
    try {
      await api.post("/auth/change-password", form);
      setForm(EMPTY);
      setMessage({ text: "Password changed.", ok: true });
    } catch (error) {
      setMessage({ text: error.response?.data?.message || "Password change failed.", ok: false });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <h3>Change Password</h3>
      <form className="grid-form" onSubmit={submit}>
        <input type="password" required autoComplete="current-password" placeholder="Current password" value={form.currentPassword} onChange={update("currentPassword")} />
        <input type="password" required minLength={8} autoComplete="new-password" placeholder="New password (8+ characters)" value={form.newPassword} onChange={update("newPassword")} />
        <input type="password" required minLength={8} autoComplete="new-password" placeholder="Confirm new password" value={form.confirmPassword} onChange={update("confirmPassword")} />
        <button className="btn" type="submit" disabled={saving}>{saving ? "Saving..." : "Change Password"}</button>
      </form>
      {message.text && <p className={message.ok ? "success-text" : "error"}>{message.text}</p>}
    </section>
  );
}
