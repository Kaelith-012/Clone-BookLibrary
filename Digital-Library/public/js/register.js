document.getElementById("registerForm").addEventListener("submit", async function(e) {

    e.preventDefault();

    const nama = document.getElementById("nama").value;
    const username = document.getElementById("username").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const response = await fetch("http://localhost:3000/api/register", {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            nama,
            username,
            email,
            password
        })

    });

    const result = await response.json();

    alert(result.message);

    if(result.success){
        window.location.href = "index.html";
    }

});