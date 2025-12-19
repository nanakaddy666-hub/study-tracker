const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");

const app = express();

// ✅ allow localhost + your S3 website
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "http://studytracker-frontend-norma.s3-website-eu-west-1.amazonaws.com",
];

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (curl, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("CORS blocked: " + origin));
    },
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.send("StudyTracker API is running ✅");
});

// Summary
app.get("/api/summary", async (req, res) => {
  try {
    const today = await db.query(
      "SELECT COALESCE(SUM(minutes), 0) AS total FROM study_sessions WHERE date = CURRENT_DATE"
    );

    const week = await db.query(
      "SELECT COALESCE(SUM(minutes), 0) AS total FROM study_sessions WHERE date >= CURRENT_DATE - INTERVAL '6 days'"
    );

    const perCourse = await db.query(
      `SELECT course, SUM(minutes) AS total
       FROM study_sessions
       GROUP BY course
       ORDER BY total DESC`
    );

    res.json({
      todayMinutes: Number(today.rows[0].total),
      last7DaysMinutes: Number(week.rows[0].total),
      topCourses: perCourse.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get sessions
app.get("/api/sessions", async (req, res) => {
  const { course } = req.query;

  try {
    if (course) {
      const result = await db.query(
        "SELECT * FROM study_sessions WHERE course = $1 ORDER BY created_at DESC",
        [course]
      );
      return res.json(result.rows);
    }

    const result = await db.query(
      "SELECT * FROM study_sessions ORDER BY created_at DESC"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create
app.post("/api/sessions", async (req, res) => {
  const { course, date, minutes, note } = req.body;

  try {
    const result = await db.query(
      `INSERT INTO study_sessions (course, date, minutes, note)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [course, date, minutes, note || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle done / pending
app.patch("/api/sessions/:id/done", async (req, res) => {
  const { id } = req.params;
  const { done } = req.body;

  try {
    const result = await db.query(
      "UPDATE study_sessions SET done = $1 WHERE id = $2 RETURNING *",
      [done, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete
app.delete("/api/sessions/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM study_sessions WHERE id = $1", [req.params.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;

// ✅ listen on all interfaces in EC2
app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Backend running on port ${PORT}`);
});