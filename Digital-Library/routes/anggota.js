const express = require("express");
const router = express.Router();

const anggota = require("../controllers/anggotaController");

// Tampilkan semua anggota
router.get("/anggota", anggota.getAnggota);

// Tambah anggota
router.post("/anggota", anggota.tambahAnggota);

// Edit anggota
router.put("/anggota/:id", anggota.editAnggota);

// Hapus anggota
router.delete("/anggota/:id", anggota.hapusAnggota);

module.exports = router;