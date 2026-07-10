const express = require("express");
const router = express.Router();

const dashboard = require("../controllers/dashboardController");

router.get("/", dashboard.getDashboard);
router.get("/chart-kategori", dashboard.getChartKategori);
router.get("/chart-status", dashboard.getChartStatus);
router.get("/chart-aktivitas", dashboard.getChartAktivitas);
router.get("/aktivitas-terbaru", dashboard.getAktivitasTerbaru);

module.exports = router;