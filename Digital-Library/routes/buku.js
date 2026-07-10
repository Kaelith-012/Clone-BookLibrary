const express = require("express");
const router = express.Router();

const buku = require("../controllers/bukuController");

router.get("/buku", buku.getBuku);

router.post("/buku", buku.tambahBuku);

router.put("/buku/:id", buku.editBuku);

router.delete("/buku/:id", buku.hapusBuku);

module.exports = router;