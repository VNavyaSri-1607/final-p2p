const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const path = require("path");

const app = express();

// ================= MIDDLEWARE =================
app.use(cors());
app.use(express.json());

// ================= STATIC =================
app.use(express.static(path.join(__dirname, "../public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/pages/index.html"));
});

// ================= DATABASE =================
const db = new sqlite3.Database("database.db");

// ================= USERS =================
db.run(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT UNIQUE,
  password TEXT,
  phone TEXT,
  department TEXT,
  year TEXT,
  roll TEXT
)
`);

// ================= ITEMS =================
db.run(`
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  category TEXT,
  price INTEGER,
  days INTEGER,
  description TEXT,
  ownerEmail TEXT,
  ownerName TEXT,
  ownerPhone TEXT,
  image TEXT,
  type TEXT
)
`);

// ================= REQUESTS =================
db.run(`
CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  itemId INTEGER,
  itemName TEXT,
  type TEXT,
  ownerEmail TEXT,
  requesterEmail TEXT,
  requesterName TEXT,
  requesterPhone TEXT,
  status TEXT DEFAULT 'pending'
)
`);

// ================= AUTH =================

// REGISTER
app.post("/register", (req, res) => {
  const { name, email, password, phone, department, year, roll } = req.body;

  db.run(
    "INSERT INTO users (name,email,password,phone,department,year,roll) VALUES (?,?,?,?,?,?,?)",
    [name, email.toLowerCase(), password, phone, department || "", year || "", roll || ""],
    (err) => {
      if (err) return res.status(400).send("User exists");
      res.send("Registered");
    }
  );
});

// LOGIN
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.get(
    "SELECT * FROM users WHERE LOWER(email)=LOWER(?)",
    [email],
    (err, user) => {
      if (!user) return res.status(400).send("User not found");
      if (user.password !== password) return res.status(400).send("Wrong password");

      res.json(user);
    }
  );
});

// ================= ITEMS =================

// ADD ITEM
app.post("/addItem", (req, res) => {
  const i = req.body;

  if (!i.name || !i.category || !i.ownerEmail) {
    return res.status(400).send("Missing fields");
  }

  db.run(
    `INSERT INTO items 
    (name,category,price,days,description,ownerEmail,ownerName,ownerPhone,image,type)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [
      i.name,
      i.category,
      i.price || 0,
      i.days || null,
      i.description || "",
      i.ownerEmail,
      i.ownerName || "",
      i.ownerPhone || "",
      i.image || "",
      i.type || "sell"
    ],
    function (err) {
      if (err) return res.status(500).send("DB error");
      res.send("Added");
    }
  );
});

// GET ITEMS
app.get("/items/:type", (req, res) => {
  db.all(
    "SELECT * FROM items WHERE type=?",
    [req.params.type],
    (err, rows) => res.json(rows)
  );
});

// GET SINGLE ITEM
app.get("/item/:id", (req, res) => {
  const id = parseInt(req.params.id);

  db.get(
    "SELECT * FROM items WHERE id=?",
    [id],
    (err, row) => {
      if (err) return res.status(500).send("DB error");
      if (!row) return res.status(404).send("Item not found");

      res.json(row);
    }
  );
});

// DELETE ITEM
app.post("/delete", (req, res) => {
  db.run("DELETE FROM items WHERE id=?", [req.body.id], () =>
    res.send("Deleted")
  );
});

// ================= REQUESTS =================

// SEND REQUEST
app.post("/request", (req, res) => {
  const r = req.body;

  db.run(
    `INSERT INTO requests 
    (itemId,itemName,type,ownerEmail,requesterEmail,requesterName,requesterPhone,status)
    VALUES (?,?,?,?,?,?,?,?)`,
    [
      r.itemId,
      r.itemName,
      r.type,
      r.ownerEmail,
      r.requesterEmail,
      r.requesterName,
      r.requesterPhone,
      "pending"
    ],
    function (err) {
      if (err) return res.status(500).send("DB error");
      res.send("Request sent");
    }
  );
});

// GET REQUESTS
app.get("/requests/:email", (req, res) => {
  db.all(
    "SELECT * FROM requests WHERE ownerEmail=? OR requesterEmail=?",
    [req.params.email, req.params.email],
    (err, rows) => res.json(rows)
  );
});

// UPDATE REQUEST STATUS
app.post("/request/update", (req, res) => {
  const { id, status } = req.body;

  db.run(
    "UPDATE requests SET status=? WHERE id=?",
    [status, id],
    () => res.send("Updated")
  );
});

// ================= PROFILE =================

// UPDATE PROFILE
app.post("/updateProfile", (req, res) => {
  const { name, phone, email } = req.body;

  db.run(
    "UPDATE users SET name=?, phone=? WHERE email=?",
    [name, phone, email],
    function (err) {
      if (err) return res.status(500).send("DB error");
      res.send("Updated");
    }
  );
});
app.get("/fixUser", (req, res) => {

  db.run(
    `UPDATE users 
     SET department='CSE', year='2', roll='24B81A05JG' 
     WHERE email='24b81a05jg@cvr.ac.in'`,
    function (err) {
      if (err) return res.send("Error");

      res.send("User Updated Successfully");
    }
  );

});

// ================= START =================
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});