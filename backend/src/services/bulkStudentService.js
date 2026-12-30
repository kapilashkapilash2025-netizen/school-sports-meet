import { db } from "../config/db.js";

const MAX_ROWS = 5000;

const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ");

// Accepts the spellings used around the school (Valluvar/Valuvar, Bharathi/Barathi).
function houseCode(value) {
  const key = clean(value).toLowerCase().replace(/house|[^a-z]/g, "");
  if (["valuvar", "valluvar", "red"].includes(key)) return "VALUVAR";
  if (["barathi", "bharathi", "yellow"].includes(key)) return "BARATHI";
  if (["vipulanthar", "vipulananthar", "green"].includes(key)) return "VIPULANTHAR";
  if (["navalar", "blue"].includes(key)) return "NAVALAR";
  return null;
}

function genderOf(value) {
  const key = clean(value).toLowerCase();
  if (["male", "m", "boy"].includes(key)) return "Male";
  if (["female", "f", "girl"].includes(key)) return "Female";
  return null;
}

// YYYY-MM-DD or DD/MM/YYYY. Returns undefined when the text is not a real date.
function dateOf(value) {
  const text = clean(value);
  if (!text) return null;
  let match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  let parts = match && [match[1], match[2], match[3]];
  if (!parts) {
    match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    parts = match && [match[3], match[2], match[1]];
  }
  if (!parts) return undefined;
  const [y, m, d] = parts.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d || y < 1990) return undefined;
  return date.toISOString().slice(0, 10);
}

const nameKey = (row) => [row.name.toLowerCase(), row.dob || "", row.grade, row.division.toLowerCase()].join("|");

function parseRow(raw) {
  const name = clean(raw.name);
  const gender = genderOf(raw.gender);
  const house = houseCode(raw.house);
  const birthYear = clean(raw.birth_year);
  const dob = dateOf(raw.date_of_birth) ?? (/^(19|20)\d\d$/.test(birthYear) ? `${birthYear}-01-01` : dateOf(raw.date_of_birth));
  const grade = clean(raw.grade).replace(/^0+(?=\d)/, "");
  const division = clean(raw.division);
  const admissionNo = clean(raw.admission_no);

  const problems = [];
  if (!name) problems.push("name missing");
  if (name.length > 255) problems.push("name too long");
  if (!gender) problems.push("gender must be Male or Female");
  if (!house) problems.push("unknown house");
  if (!grade || grade.length > 32) problems.push("grade missing");
  if (!division || division.length > 32) problems.push("class missing");
  if (dob === undefined) problems.push("bad date of birth");
  if (admissionNo.length > 60) problems.push("admission number too long");

  return { name, gender, house, dob: dob || null, grade, division, admissionNo, problems };
}

export async function importStudents(rows, { dryRun = true } = {}) {
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > MAX_ROWS) {
    throw Object.assign(new Error(`Send between 1 and ${MAX_ROWS} students`), { statusCode: 400 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    // Same locks as single registration, so IDs cannot collide.
    await client.query("SELECT pg_advisory_xact_lock(11001), pg_advisory_xact_lock(11002)");

    const houses = new Map((await client.query("SELECT id, code FROM houses")).rows.map((h) => [h.code, h.id]));
    const existing = (await client.query(
      "SELECT student_id, student_number, name, date_of_birth AS dob, grade, division FROM students"
    )).rows;

    const admissions = new Set(existing.map((s) => s.student_number.toLowerCase()));
    const names = new Set(existing.map((s) => nameKey(s)));
    const last = { B: 0, G: 0 };
    for (const s of existing) {
      const suffix = s.student_id.slice(-1);
      last[suffix] = Math.max(last[suffix], Number(s.student_id.slice(1, 5)));
    }

    const report = { total: rows.length, added: 0, duplicates: [], errors: [] };
    const inserts = [];

    rows.forEach((raw, index) => {
      // +2: spreadsheet row number, counting the header.
      const line = index + 2;
      const row = parseRow(raw || {});
      if (row.problems.length) {
        report.errors.push({ line, name: row.name, reason: row.problems.join(", ") });
        return;
      }

      // An admission number identifies a student; without one, compare the details.
      const duplicate = row.admissionNo ? admissions.has(row.admissionNo.toLowerCase()) : names.has(nameKey(row));
      if (duplicate) {
        report.duplicates.push({ line, name: row.name });
        return;
      }

      const suffix = row.gender === "Male" ? "B" : "G";
      last[suffix] += 1;
      if (last[suffix] > 9999) {
        report.errors.push({ line, name: row.name, reason: "student ID limit reached" });
        return;
      }
      const studentId = `S${String(last[suffix]).padStart(4, "0")}${suffix}`;
      const studentNumber = row.admissionNo || `AUTO-ST-${studentId}`;
      admissions.add(studentNumber.toLowerCase());
      names.add(nameKey(row));
      inserts.push([studentId, row.name, row.dob, row.gender, studentNumber, `AUTO-BC-${studentId}`, row.grade, row.division, houses.get(row.house)]);
    });

    report.added = inserts.length;

    if (!dryRun) {
      for (const values of inserts) {
        await client.query(
          `INSERT INTO students (student_id, name, date_of_birth, gender, student_number,
             birth_certificate_number, grade, division, house_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          values
        );
      }
    }

    await client.query("COMMIT");
    return report;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
