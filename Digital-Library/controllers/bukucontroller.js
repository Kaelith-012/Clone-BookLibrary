const db = require("../config/db");

// =======================
// TAMPILKAN SEMUA BUKU
// =======================
exports.getBuku = (req, res) => {

    const sql = `
        SELECT
            buku.*,
            kategori.nama_kategori
        FROM buku
        LEFT JOIN kategori
        ON buku.kategori_id = kategori.id
        ORDER BY buku.id ASC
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

// =======================
// TAMBAH BUKU
// =======================
exports.tambahBuku = (req, res) => {

    const {
        judul,
        penulis,
        penerbit,
        tahun,
        kategori_id,
        stok
    } = req.body;

    const sql = `
        INSERT INTO buku
        (judul, penulis, penerbit, tahun, kategori_id, stok)
        VALUES (?,?,?,?,?,?)
    `;

    db.query(sql, [
        judul,
        penulis,
        penerbit,
        tahun,
        kategori_id,
        stok
    ], (err) => {

        if (err) {
            return res.json({
                success: false,
                message: err.sqlMessage
            });
        }

        res.json({
            success: true,
            message: "Buku berhasil ditambahkan"
        });

    });

};

// =======================
// EDIT BUKU
// =======================
exports.editBuku = (req, res) => {

    const id = req.params.id;

    const {
        judul,
        penulis,
        penerbit,
        tahun,
        kategori_id,
        stok
    } = req.body;

    const sql = `
        UPDATE buku
        SET
        judul=?,
        penulis=?,
        penerbit=?,
        tahun=?,
        kategori_id=?,
        stok=?
        WHERE id=?
    `;

    db.query(sql, [
        judul,
        penulis,
        penerbit,
        tahun,
        kategori_id,
        stok,
        id
    ], (err) => {

        if (err) {
            return res.json({
                success: false,
                message: err.sqlMessage
            });
        }

        res.json({
            success: true,
            message: "Buku berhasil diubah"
        });

    });

};

// =======================
// HAPUS BUKU
// =======================
exports.hapusBuku = (req, res) => {

    const id = req.params.id;

    console.log("RESET AUTO_INCREMENT BUKU");
    db.query(
        "DELETE FROM buku WHERE id=?",
        [id],
        (err) => {

            if (err) {
                return res.json({
                    success: false,
                    message: err.sqlMessage
                });
            }

            // Cek apakah tabel buku kosong
            db.query(
                "SELECT COUNT(*) AS total FROM buku",
                (err, result) => {

                    if (err) {
                        return res.json({
                            success: false,
                            message: err.sqlMessage
                        });
                    }

                    // Jika kosong, reset AUTO_INCREMENT
                    if (result[0].total === 0) {

                        db.query(
                            "ALTER TABLE buku AUTO_INCREMENT = 1",
                            (err2) => {

                                if (err2) {
                                    return res.json({
                                        success: false,
                                        message: err2.sqlMessage
                                    });
                                }
                                console.log("AUTO_INCREMENT BUKU BERHASIL");
                                res.json({
                                    success: true,
                                    message: "Buku berhasil dihapus"
                                });

                            }
                        );

                    } else {

                        res.json({
                            success: true,
                            message: "Buku berhasil dihapus"
                        });

                    }

                }
            );

        }
    );

};