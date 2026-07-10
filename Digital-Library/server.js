
require("dotenv").config();
const peminjamanRoutes = require("./routes/peminjaman");
console.log("peminjaman route berhasil dimuat");
const kategoriRoutes = require("./routes/kategori");
const bukuRoutes = require("./routes/buku");
console.log("kategori route berhasil dimuat");
const dashboardRoutes = require("./routes/dashboard");

const cors = require("cors");
const express = require("express");
const path = require("path");

const authRouters=require("./routes/auth");

const anggotaRoutes = require("./routes/anggota");
console.log("route berhasil dibuat");

const db = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", authRouters);
app.use("/api", kategoriRoutes);
app.use("/api", bukuRoutes);
app.use("/api", anggotaRoutes);
app.use("/api", peminjamanRoutes);
console.log("route peminjaman berhasil di daftarkan");
app.use("/api/dashboard", dashboardRoutes);

console.log("kategori route aktif");

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});