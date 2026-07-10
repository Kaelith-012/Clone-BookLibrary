const db = require("../config/db");

// ==========================
// TAMPILKAN PEMINJAMAN
// ==========================
exports.getPeminjaman = (req, res) => {

  const sql = `

    SELECT

        peminjaman.*,

        anggota.nama,

        buku.judul

    FROM peminjaman

    JOIN anggota
    ON anggota.id = peminjaman.anggota_id

    JOIN buku
    ON buku.id = peminjaman.buku_id

    WHERE peminjaman.status = 'Dipinjam'

    ORDER BY peminjaman.id ASC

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

// ==========================
// TAMPILKAN PENGEMBALIAN
// ==========================
exports.getPengembalian = (req, res) => {

    const sql = `
        SELECT
            p.*,
            a.nama,
            b.judul
        FROM peminjaman p
        JOIN anggota a
            ON p.anggota_id = a.id
        JOIN buku b
            ON p.buku_id = b.id
        WHERE p.status='Dipinjam'
        ORDER BY p.id DESC
    `;

    db.query(sql, (err, result) => {

        if (err) {
            return res.json({
                success:false,
                message:err.sqlMessage
            });
        }

        res.json({
            success:true,
            data:result
        });

    });

};

// ==========================
// RIWAYAT
// ==========================
exports.getRiwayat = (req, res) => {

    const sql = `

        SELECT

            peminjaman.*,

            anggota.nama,

            buku.judul

        FROM peminjaman

        JOIN anggota
            ON anggota.id = peminjaman.anggota_id

        JOIN buku
            ON buku.id = peminjaman.buku_id

        WHERE peminjaman.status = 'Dikembalikan'

        ORDER BY peminjaman.id DESC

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

// ==========================
// TAMBAH PEMINJAMAN
// ==========================
exports.tambahPeminjaman = (req, res) => {

    const {
        anggota_id,
        buku_id,
        tanggal_pinjam,
        tanggal_kembali
    } = req.body;
console.log(req.body);
console.log("tanggal_pinjam =", tanggal_pinjam);
    const cekStok = `
        SELECT stok
        FROM buku
        WHERE id=?
    `;

    db.query(cekStok, [buku_id], (err, hasil) => {

        if (err) {
            return res.json({
                success: false,
                message: err.sqlMessage
            });
        }

        if (hasil.length === 0) {
            return res.json({
                success: false,
                message: "Buku tidak ditemukan"
            });
        }

        if (hasil[0].stok <= 0) {
            return res.json({
                success: false,
                message: "Stok buku habis"
            });
        }

        const sql = `
            INSERT INTO peminjaman
            (
                anggota_id,
                buku_id,
                tanggal_pinjam,
                tanggal_kembali
            )
            VALUES (?,?,?,?)
        `;

        db.query(
            sql,
            [
                anggota_id,
                buku_id,
                tanggal_pinjam,
                tanggal_kembali
            ],
            (err) => {

                if (err) {
                    return res.json({
                        success: false,
                        message: err.sqlMessage
                    });
                }

                db.query(
                    "UPDATE buku SET stok = stok - 1 WHERE id=?",
                    [buku_id]
                );

                res.json({
                    success: true,
                    message: "Peminjaman berhasil ditambahkan"
                });

            }
        );

    });

};
/*======delete======*/
exports.hapusPeminjaman = (req, res) => {

    const id = req.params.id;

    // Ambil buku yang dipinjam
    db.query(
        "SELECT buku_id FROM peminjaman WHERE id=?",
        [id],
        (err, result) => {

            if (err) {
                return res.json({
                    success: false,
                    message: err.sqlMessage
                });
            }

            if (result.length === 0) {
                return res.json({
                    success: false,
                    message: "Data peminjaman tidak ditemukan"
                });
            }

            const buku_id = result[0].buku_id;

            // Hapus peminjaman
            db.query(
                "DELETE FROM peminjaman WHERE id=?",
                [id],
                (err) => {

                    if (err) {
                        return res.json({
                            success: false,
                            message: err.sqlMessage
                        });
                    }

                    // Kembalikan stok buku
                    db.query(
                        "UPDATE buku SET stok = stok + 1 WHERE id=?",
                        [buku_id]
                    );

                    res.json({
                        success: true,
                        message: "Peminjaman berhasil dihapus"
                    });

                }
            );

        }
    );

};
// ==========================
// EDIT PEMINJAMAN
// ==========================
exports.editPeminjaman = (req, res) => {

    const id = req.params.id;

    const {
        tanggal_pinjam,
        tanggal_kembali
    } = req.body;

    const sql = `
        UPDATE peminjaman
        SET
            tanggal_pinjam=?,
            tanggal_kembali=?
        WHERE id=?
    `;

    db.query(
        sql,
        [
            tanggal_pinjam,
            tanggal_kembali,
            id
        ],
        (err) => {

            if (err) {
                return res.json({
                    success: false,
                    message: err.sqlMessage
                });
            }

            res.json({
                success: true,
                message: "Peminjaman berhasil diperbarui"
            });

        }
    );

};

// ==========================
// KEMBALIKAN BUKU
// ==========================
exports.kembalikanPeminjaman = (req, res) => {

    const id = req.params.id;

    db.query(
        "SELECT * FROM peminjaman WHERE id=?",
        [id],
        (err, result) => {

            if (err) {
                return res.json({
                    success: false,
                    message: err.sqlMessage
                });
            }

            if (result.length == 0) {
                return res.json({
                    success: false,
                    message: "Data tidak ditemukan"
                });
            }

            const data = result[0];

            if (data.status == "Dikembalikan") {

                return res.json({
                    success: false,
                    message: "Buku sudah dikembalikan"
                });

            }

            const sekarang = new Date();
            const hariIni =
                sekarang.getFullYear() + "-" +
                String(sekarang.getMonth() + 1).padStart(2, "0") + "-" +
                String(sekarang.getDate()).padStart(2, "0") + " " +
                String(sekarang.getHours()).padStart(2, "0") + ":" +
                String(sekarang.getMinutes()).padStart(2, "0") + ":" +
                String(sekarang.getSeconds()).padStart(2, "0");

               

                // Hitung keterlambatan
                // Hitung keterlambatan
                    const kembali = new Date(data.tanggal_kembali);
                    const selisih =
                        Math.floor((sekarang - kembali) / (1000 * 60 * 60 * 24));
                    const terlambat = Math.max(0, selisih);
                    const denda = terlambat * 2000;

           db.query(

                    `UPDATE peminjaman
                    SET
                        status='Dikembalikan',
                        tanggal_dikembalikan=?,
                        denda=?
                    WHERE id=?`,

                    [hariIni, denda, id],

                    (err) => {

                        if (err) {

                            return res.json({
                                success: false,
                                message: err.sqlMessage
                            });

                        }

                        db.query(
                            "UPDATE buku SET stok = stok + 1 WHERE id=?",
                            [data.buku_id]
                        );

                        res.json({
                            success: true,
                            message: "Buku berhasil dikembalikan"
                        });

                    }

                );

        }

    );

};