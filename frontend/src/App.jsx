import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL;

function App() {
  const [sessions, setSessions] = useState([]);
  const [course, setCourse] = useState("");
  const [date, setDate] = useState("");
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function loadSessions() {
    try {
      const res = await fetch(`${API}/api/sessions`);
      const data = await res.json();
      setSessions(data);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    loadSessions();
  }, []);

  async function addSession(e) {
    e.preventDefault();

    await fetch(`${API}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ course, date, minutes, note }),
    });

    setCourse("");
    setDate("");
    setMinutes("");
    setNote("");
    loadSessions();
  }

  async function toggleDone(id, done) {
    await fetch(`${API}/api/sessions/${id}/done`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done }),
    });
    loadSessions();
  }

  const pending = sessions.filter((s) => !s.done);
  const completed = sessions.filter((s) => s.done);

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <h1>Study Tracker</h1>
      <p style={{ color: "#555" }}>
        Cloud-based academic activity tracking system
      </p>

      <form onSubmit={addSession} style={{ display: "grid", gap: 10 }}>
        <input placeholder="Course" value={course} onChange={(e) => setCourse(e.target.value)} required />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <input type="number" placeholder="Minutes" value={minutes} onChange={(e) => setMinutes(e.target.value)} required />
        <input placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button>Add session</button>
      </form>

      <h2 style={{ marginTop: 30 }}>⏳ Pending</h2>
      {pending.map((s) => (
        <div key={s.id} style={{ border: "1px solid #ddd", padding: 10, marginBottom: 8 }}>
          <strong>{s.course}</strong> — {s.minutes} min
          <br />
          <label>
            <input
              type="checkbox"
              onChange={() => toggleDone(s.id, true)}
            />{" "}
            Mark as done
          </label>
        </div>
      ))}

      <h2 style={{ marginTop: 30 }}>✅ Completed</h2>
      {completed.map((s) => (
        <div key={s.id} style={{ border: "1px solid #ddd", padding: 10, marginBottom: 8, background: "#f9f9f9" }}>
          <strong>{s.course}</strong> — {s.minutes} min
          <br />
          <label>
            <input
              type="checkbox"
              checked
              onChange={() => toggleDone(s.id, false)}
            />{" "}
            Mark as pending
          </label>
        </div>
      ))}
    </div>
  );
}

export default App;