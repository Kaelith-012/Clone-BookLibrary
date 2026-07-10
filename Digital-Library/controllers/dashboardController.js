const db = require("../config/db");

exports.getDashboard = (req, res) => {

    const sql = `

        SELECT

            (SELECT COUNT(*) FROM buku) AS totalBuku,

            (SELECT SUM(stok) FROM buku) AS bukuTersedia,

            (SELECT COUNT(*) FROM anggota) AS totalAnggota,

            (SELECT COUNT(*) FROM kategori) AS totalKategori,

            (SELECT COUNT(*) FROM peminjaman WHERE status='Dipinjam') AS totalDipinjam,

            (SELECT COUNT(*) FROM peminjaman WHERE status='Dikembalikan') AS totalDikembalikan

    `;

    db.query(sql, (err, result) => {

        if (err) {

            return res.json({
                success: false,
                message: err.sqlMessage
            });

        }

        res.json({
            success: true,
            data: result[0]
        });

    });

};
/*========Chart==========*/
exports.getChartKategori = (req, res) => {

    const sql = `
        SELECT
            kategori.nama_kategori,
            COUNT(buku.id) AS jumlah
        FROM kategori
        LEFT JOIN buku
            ON buku.kategori_id = kategori.id
        GROUP BY kategori.id
        ORDER BY kategori.id ASC
    `;

    db.query(sql, (err, result) => {

        if (err) {

            return res.json({
                success: false,
                message: err.sqlMessage
            });

        }

        res.json({
            success: true,
            data: result
        });

    });

};

/*=========chartStatus========*/
exports.getChartStatus = (req, res) => {

    const sql = `
        SELECT
            (SELECT SUM(stok) FROM buku) AS tersedia,
            (SELECT COUNT(*) FROM peminjaman
                WHERE status='Dipinjam') AS dipinjam
    `;

    db.query(sql, (err, result) => {

        if (err) {

            return res.json({
                success: false,
                message: err.sqlMessage
            });

        }

        res.json({
            success: true,
            data: result[0]
        });

    });

};
/*====chartActivity====*/
exports.getChartAktivitas = (req, res) => {

    const sql = `
        SELECT
            tanggal_pinjam,
            tanggal_dikembalikan
        FROM peminjaman
    `;

    db.query(sql, (err, result) => {

        if (err) {

            return res.json({
                success: false,
                message: err.sqlMessage
            });

        }

        res.json({
            success: true,
            data: result
        });

    });

};
/*====aktivitasTerbaru=====*/
exports.getAktivitasTerbaru = (req, res) => {
    db.query("SELECT DATABASE() AS db, COUNT(*) AS total FROM peminjaman", (e, r) =>{
        console.log(r);
    });

    const sql = `
    SELECT
        p.id,
        p.status,
        DATE_FORMAT(p.tanggal_pinjam, '%Y-%m-%d %H:%i:%s') AS tanggal_pinjam,
        DATE_FORMAT(p.tanggal_dikembalikan, '%Y-%m-%d %H:%i:%s') AS tanggal_dikembalikan,
        a.nama,
        b.judul
    FROM peminjaman p
    JOIN anggota a
        ON p.anggota_id = a.id
    JOIN buku b
        ON p.buku_id = b.id
    ORDER BY
        COALESCE(p.tanggal_dikembalikan, p.tanggal_pinjam) DESC
    LIMIT 8
    `;
    console.log(sql);

    db.query(sql, (err, result) => {
        console.table(result);
        if (err) {
            return res.json({
                success: false,
                message: err.sqlMessage
            });
        }

        res.json({
            success: true,
            data: result
        });
    });

};