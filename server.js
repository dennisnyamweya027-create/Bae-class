const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 10000;
const DATA_FILE = path.join(__dirname, "classes.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(express.static(__dirname));

function readClasses() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeClasses(list) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), "utf8");
}

let confirmedClasses = readClasses();

function createMetaRingSvg(size) {
  const stroke = Math.max(12, Math.round(size * 0.085));
  const rOuter = Math.round(size * 0.25);
  const rInner = Math.round(size * 0.2);
  const cxOuter = Math.round(size * 0.44);
  const cxInner = Math.round(size * 0.61);
  const cy = Math.round(size * 0.5);

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}" fill="#070b14" />
      <circle cx="${cxInner}" cy="${cy}" r="${rInner}" fill="none" stroke="#ffffff" stroke-opacity="0.72" stroke-width="${Math.round(stroke * 0.85)}" />
      <circle cx="${cxOuter}" cy="${cy}" r="${rOuter}" fill="none" stroke="#ffffff" stroke-width="${stroke}" />
    </svg>
  `.trim();
}

async function sendIcon(res, size) {
  const candidates = [
    path.join(__dirname, "public", "icons", `icon-${size}.png`),
    path.join(__dirname, "icons", `icon-${size}.png`),
    path.join(__dirname, `icon-${size}.png`)
  ];

  const existingFile = candidates.find((p) => fs.existsSync(p));
  if (existingFile) {
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.type("image/png").sendFile(existingFile);
  }

  try {
    const sharp = require("sharp");
    const png = await sharp(Buffer.from(createMetaRingSvg(size))).png().toBuffer();
    res.setHeader("Cache-Control", "no-store");
    return res.type("image/png").send(png);
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.type("image/svg+xml").send(createMetaRingSvg(size));
  }
}

app.get("/icons/icon-192.png", (req, res) => sendIcon(res, 192));
app.get("/icons/icon-512.png", (req, res) => sendIcon(res, 512));

app.get("/api/classes", (req, res) => {
  res.json(confirmedClasses);
});

app.post("/api/classes", (req, res) => {
  const { unitCode, unit, venue, time, lecturer } = req.body || {};
  const finalUnit = String(unitCode || unit || "").trim();
  if (!finalUnit) {
    return res.status(400).json({ error: "Unit code is required" });
  }
  const entry = {
    id: Date.now(),
    unitCode: finalUnit,
    venue: String(venue || "TBA").trim(),
    time: String(time || "TBA").trim(),
    lecturer: String(lecturer || "").trim(),
    createdAt: new Date().toISOString()
  };
  confirmedClasses.unshift(entry);
  writeClasses(confirmedClasses);
  res.status(201).json(entry);
});

// Delete a single class by id (manual control)
app.delete("/api/classes/:id", (req, res) => {
  const id = Number(req.params.id);
  const before = confirmedClasses.length;
  confirmedClasses = confirmedClasses.filter((c) => c.id !== id);
  if (confirmedClasses.length === before) {
    return res.status(404).json({ error: "Class not found" });
  }
  writeClasses(confirmedClasses);
  res.json({ ok: true, remaining: confirmedClasses.length });
});

// Wipe all classes only when explicitly requested
app.delete("/api/classes", (req, res) => {
  confirmedClasses = [];
  writeClasses(confirmedClasses);
  res.json({ ok: true, remaining: 0 });
});

app.get("/", (req, res) => {
  const indexPath = path.join(__dirname, "public", "index.html");
  res.sendFile(indexPath, (err) => {
    if (err) res.redirect("/students.html");
  });
});

app.listen(PORT, () => {
  console.log(`Admin Portal: http://localhost:${PORT}/`);
  console.log(`Student Portal: http://localhost:${PORT}/students.html`);
});