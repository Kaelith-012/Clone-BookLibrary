const db = require("../config/db");
console.log("kategori kontroler terload");

// ========================
// TAMPILKAN SEMUA KATEGORI
// ========================
exports.getKategori = (req, res) => {

    console.log("GET KATEGORI DIPANGGIL");

    const sql = "SELECT * FROM kategori ORDER BY id ASC";

    console.log(sql);

    db.query(sql, (err, result) => {

        console.log(result);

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

// =================
// TAMBAH KATEGORI
// =================
exports.tambahKategori = (req, res) => {

    const { nama_kategori, deskripsi } = req.body;

    if (!nama_kategori) {
        return res.json({
            success: false,
            message: "Nama kategori wajib diisi"
        });
    }

    const sql = `
        INSERT INTO kategori
        (nama_kategori, deskripsi)
        VALUES (?,?)
    `;

    db.query(sql, [nama_kategori, deskripsi], (err) => {

        if (err) {
            return res.json({
                success: false,
                message: err.sqlMessage
            });
        }

        res.json({
            success: true,
            message: "Kategori berhasil ditambahkan"
        });

    });

};

// =================
// EDIT KATEGORI
// =================
exports.editKategori = (req, res) => {

    const id = req.params.id;

    const { nama_kategori, deskripsi } = req.body;

    const sql = `
        UPDATE kategori
        SET nama_kategori=?,
            deskripsi=?
        WHERE id=?
    `;

    db.query(sql, [nama_kategori, deskripsi, id], (err) => {

        if (err) {
            return res.json({
                success: false,
                message: err.sqlMessage
            });
        }

        res.json({
            success: true,
            message: "Kategori berhasil diubah"
        });

    });

};

// =================
// HAPUS KATEGORI
// =================
exports.hapusKategori = (req, res) => {

    const id = req.params.id;

    db.query(
        "DELETE FROM kategori WHERE id=?",
        [id],
        (err) => {

            if (err) {
                return res.json({
                    success: false,
                    message: err.sqlMessage
                });
            }

            // Cek apakah tabel sudah kosong
            db.query("SELECT COUNT(*) AS total FROM kategori", (err, result) => {

                if (err) {
                    return res.json({
                        success: false,
                        message: err.sqlMessage
                    });
                }

                // Kalau kosong, reset AUTO_INCREMENT
         if (result[0].total === 0) {

             console.log("Tabel kategori kosong, reset AUTO_INCREMENT");

                db.query("ALTER TABLE kategori AUTO_INCREMENT = 1", (err2) => {

                    if (err2) {
                            console.log(err2);

                            return res.json({
                                success: false,
                                message: err2.sqlMessage
                            });
                        }

                        console.log("AUTO_INCREMENT berhasil direset");

                        res.json({
                            success: true,
                            message: "Kategori berhasil dihapus"
                        });

                    });

                } else {

                    res.json({
                        success: true,
                        message: "Kategori berhasil dihapus"
                    });

                }

            });

        }
    );

};