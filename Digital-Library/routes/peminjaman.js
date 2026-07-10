const express = require("express");

const router = express.Router();

const peminjaman = require("../controllers/peminjamanController");

router.get("/peminjaman", 
    peminjaman.getPeminjaman);
router.get("/pengembalian",
    peminjaman.getPengembalian);
router.get("/riwayat", 
    peminjaman.getRiwayat);
router.post("/peminjaman", 
    peminjaman.tambahPeminjaman);
router.delete("/peminjaman/:id", 
    peminjaman.hapusPeminjaman);
router.put("/peminjaman/:id", 
    peminjaman.editPeminjaman);
router.put("/peminjaman/kembali/:id",
    peminjaman.kembalikanPeminjaman);



module.exports = router;