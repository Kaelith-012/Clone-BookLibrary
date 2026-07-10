const db = require("../config/db");

// =======================
// TAMPILKAN SEMUA ANGGOTA
// =======================
exports.getAnggota = (req, res) => {

    const sql = `
        SELECT *
        FROM anggota
        ORDER BY id ASC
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
// TAMBAH ANGGOTA
// =======================
exports.tambahAnggota = (req, res) => {

    const {
        nama,
        nim,
        email,
        telepon,
        alamat
    } = req.body;

    const sql = `
        INSERT INTO anggota
        (nama, nim, email, telepon, alamat)
        VALUES (?,?,?,?,?)
    `;

    db.query(sql, [
        nama,
        nim,
        email,
        telepon,
        alamat
    ], (err) => {

        if (err) {
            return res.json({
                success: false,
                message: err.sqlMessage
            });
        }

        res.json({
            success: true,
            message: "Anggota berhasil ditambahkan"
        });

    });

};

// =======================
// EDIT ANGGOTA
// =======================
exports.editAnggota = (req, res) => {

    const id = req.params.id;

    const {
        nama,
        nim,
        email,
        telepon,
        alamat
    } = req.body;

    const sql = `
        UPDATE anggota
        SET
        nama=?,
        nim=?,
        email=?,
        telepon=?,
        alamat=?
        WHERE id=?
    `;

    db.query(sql, [
        nama,
        nim,
        email,
        telepon,
        alamat,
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
            message: "Anggota berhasil diubah"
        });

    });

};

// =======================
// HAPUS ANGGOTA
// =======================
exports.hapusAnggota = (req, res) => {

    const id = req.params.id;

    db.query(
        "DELETE FROM anggota WHERE id=?",
        [id],
        (err) => {

            if (err) {
                return res.json({
                    success: false,
                    message: err.sqlMessage
                });
            }

            db.query(
                "SELECT COUNT(*) AS total FROM anggota",
                (err, result) => {

                    if (err) {
                        return res.json({
                            success: false,
                            message: err.sqlMessage
                        });
                    }

                    if (result[0].total === 0) {

                        db.query(
                            "ALTER TABLE anggota AUTO_INCREMENT = 1",
                            (err2) => {

                                if (err2) {
                                    return res.json({
                                        success: false,
                                        message: err2.sqlMessage
                                    });
                                }

                                res.json({
                                    success: true,
                                    message: "Anggota berhasil dihapus"
                                });

                            }
                        );

                    } else {

                        res.json({
                            success: true,
                            message: "Anggota berhasil dihapus"
                        });

                    }

                }
            );

        }
    );

};