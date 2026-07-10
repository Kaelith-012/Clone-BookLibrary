const db = require("../config/db");
const bcrypt = require("bcrypt");

// REGISTER
exports.register = async (req, res) => {

    const { nama, username, email, password } = req.body;

    if (!nama || !username || !email || !password) {
        return res.json({
            success:false,
            message:"Semua field wajib diisi"
        });
    }

    const hash = await bcrypt.hash(password,10);

    const sql = `
        INSERT INTO users
        (nama,username,email,password)
        VALUES (?,?,?,?)
    `;

    db.query(sql,[nama,username,email,hash],(err,result)=>{

        if(err){
            return res.json({
                success:false,
                message:err.sqlMessage
            });
        }

        res.json({
            success:true,
            message:"Register berhasil"
        });

    });

};

/*=========
LOGIN========*/
// LOGIN

exports.login = (req,res)=>{

    const {username,password}=req.body;

    db.query(

        "SELECT * FROM users WHERE username=?",

        [username],

        async(err,result)=>{

            if(result.length==0){

                return res.json({

                    success:false,

                    message:"Username tidak ditemukan"

                });

            }

            const user=result[0];

            const cocok=await bcrypt.compare(password,user.password);

            if(!cocok){

                return res.json({

                    success:false,

                    message:"Password salah"

                });

            }

            res.json({

                success:true,

                user:{

                    id:user.id,

                    nama:user.nama,

                    username:user.username,

                    role:user.role,

                    email:user.email,

                    foto:user.foto

                }

            });

        }

    );

};