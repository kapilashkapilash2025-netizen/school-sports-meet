import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/client";
import EventForm from "../components/EventForm";
import { houseClass } from "../utils/house";

const HOUSES = ["Valuvar House", "Barathi House", "Vipulanthar House", "Navalar House"];

export default function EventParticipantsPage() {
  const [params] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState(params.get("eventId") || "");
  const [players, setPlayers] = useState([]);
  const [code, setCode] = useState("");
  const [found, setFound] = useState(null);
  const [message, setMessage] = useState({ text: "", ok: false });
  const [showForm, setShowForm] = useState(false);
  const input = useRef(null);

  const event = events.find((e) => String(e.id) === String(eventId));
  const fail = (err, fallback) => setMessage({ text: err.response?.data?.message || fallback, ok: false });

  const loadEvents = async () => setEvents((await api.get("/events")).data);
  const loadPlayers = async (id) => setPlayers(id ? (await api.get(`/events/${id}/participants`)).data : []);

  useEffect(() => { loadEvents().catch((err) => fail(err, "Could not load events.")); }, []);
  useEffect(() => {
    setFound(null);
    setMessage({ text: "", ok: false });
    loadPlayers(eventId).catch((err) => fail(err, "Could not load players."));
  }, [eventId]);

  const createEvent = async (payload) => {
    try {
      const { data } = await api.post("/events", payload);
      await loadEvents();
      setEventId(String(data.id));
      setShowForm(false);
    } catch (err) {
      fail(err, "Could not create the event.");
      throw err;
    }
  };

  const deleteEvent = async () => {
    if (!window.confirm(`Delete "${event.name}" and its player list?`)) return;
    try {
      await api.delete(`/events/${eventId}`);
      setEventId("");
      await loadEvents();
    } catch (err) {
      fail(err, "Could not delete the event.");
    }
  };

  const find = async (e) => {
    e.preventDefault();
    setFound(null);
    setMessage({ text: "", ok: false });
    try {
      setFound((await api.get(`/students/lookup/${encodeURIComponent(code.trim())}`)).data);
    } catch (err) {
      fail(err, "Search failed.");
    }
  };

  const wrongGender = found && event && event.gender_category !== "Mixed" && found.gender !== event.gender_category;

  const add = async () => {
    try {
      await api.post(`/events/${eventId}/participants`, { student_id: found.id });
      await Promise.all([loadPlayers(eventId), loadEvents()]);
      setMessage({ text: `${found.name} added to ${found.house_name}.`, ok: true });
      setFound(null);
      setCode("");
      input.current?.focus();
    } catch (err) {
      fail(err, "Could not add the player.");
    }
  };

  const remove = async (player) => {
    if (!window.confirm(`Remove ${player.student_name} from this event?`)) return;
    try {
      await api.delete(`/events/${eventId}/participants/${player.participant_id}`);
      await Promise.all([loadPlayers(eventId), loadEvents()]);
    } catch (err) {
      fail(err, "Could not remove the player.");
    }
  };

  return (
    <div>
      <div className="page-head page-head-row">
        <div>
          <h2>Event Players</h2>
          <p className="muted">Choose an event, type a student ID or admission number, then add.</p>
        </div>
        <button className="btn secondary" onClick={() => setShowForm((v) => !v)}>{showForm ? "Close" : "New Event"}</button>
      </div>

      {showForm && (
        <section className="card">
          <h3>New Event</h3>
          <EventForm onSubmit={createEvent} />
        </section>
      )}

      <section className="card">
        <div className="toolbar">
          <select aria-label="Event" value={eventId} onChange={(e) => setEventId(e.target.value)}>
            <option value="">Select Event</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>{e.name} - {e.age_category}, {e.gender_category} ({e.participant_count})</option>
            ))}
          </select>
          {event && <button className="btn danger" onClick={deleteEvent}>Delete Event</button>}
        </div>

        {event && (
          <form className="toolbar player-lookup" onSubmit={find}>
            <input ref={input} required autoFocus aria-label="Student ID or admission number" placeholder="Student ID (S0001B) or admission number" value={code} onChange={(e) => { setCode(e.target.value); setFound(null); }} />
            <button className="btn" type="submit">Find</button>
          </form>
        )}

        {found && (
          <div className={`found-student ${houseClass(found.house_name)}`}>
            <div>
              <strong>{found.name}</strong>
              <p className="muted">{found.student_id} | Admission {found.student_number} | {found.gender} | Grade {found.grade} {found.division} | Born {found.date_of_birth || "-"}</p>
              <span className={`house-badge ${houseClass(found.house_name)}`}>{found.house_name}</span>
              {wrongGender && <p className="error">This event is for {event.gender_category} students.</p>}
            </div>
            <button className="btn" autoFocus disabled={wrongGender} onClick={add}>Add to event</button>
          </div>
        )}

        {message.text && <p className={message.ok ? "success-text" : "error"} role="status">{message.text}</p>}
      </section>

      {event && (
        <div className="house-grid">
          {HOUSES.map((house) => {
            const team = players.filter((p) => p.house === house);
            return (
              <section key={house} className={`card house-team ${houseClass(house)}`}>
                <h3>{house} ({team.length})</h3>
                {team.map((p) => (
                  <div key={p.participant_id} className="player-row">
                    <div>
                      <strong>{p.student_name}</strong>
                      <span className="muted">{p.student_id} | Grade {p.grade} {p.division}</span>
                    </div>
                    <button className="btn danger small" onClick={() => remove(p)}>Remove</button>
                  </div>
                ))}
                {team.length === 0 && <p className="muted">No players yet.</p>}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
