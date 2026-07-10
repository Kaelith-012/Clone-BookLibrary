document.getElementById("loginForm").addEventListener("submit", async function(e){

    e.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    const response = await fetch("http://localhost:3000/api/login",{

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({
            username,
            password
        })

    });

    const result = await response.json();

    if(result.success){

        alert("Login berhasil");

        localStorage.setItem("user", JSON.stringify(result.user));

        window.location.href="dashboard/index.html";

    }else{

        alert(result.message);

    }

});