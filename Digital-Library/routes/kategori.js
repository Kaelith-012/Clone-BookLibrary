const express = require("express");
const router = express.Router();

const kategori = require("../controllers/kategoricontroller");

router.get("/kategori", kategori.getKategori);

router.post("/kategori", kategori.tambahKategori);

router.put("/kategori/:id", kategori.editKategori);

router.delete("/kategori/:id", kategori.hapusKategori);

module.exports = router;