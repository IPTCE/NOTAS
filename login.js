const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwFmycv40xbhSEgDYzfPGlNsxMv5atIxR29WHHkCio3blnWRxRspqmkSDCFsxwLDVNR/exec';

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const btn = e.target.querySelector('button[type="submit"]');
            const originalText = btn.innerText;
            btn.innerText = "VERIFICANDO...";
            btn.disabled = true;

            const userValue = document.getElementById('user').value.toUpperCase().trim();
            const passValue = document.getElementById('pass').value.trim();

            try {
                // Hacemos la petición engañando al CORS enviando como "text/plain"
                const response = await fetch(SCRIPT_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'text/plain;charset=utf-8',
                    },
                    body: JSON.stringify({
                        user: userValue,
                        pass: passValue
                    })
                });

                const data = await response.json();

                if (data.status === "success") {
                    localStorage.setItem('iptce_pro_session', 'true');
                    localStorage.setItem('iptce_access_level', data.redirect); 
                    window.location.href = data.redirect;
                } else {
                    alert("Usuario o Contraseña incorrectos.");
                    btn.innerText = originalText;
                    btn.disabled = false;
                }

            } catch (error) {
                console.error("Error detallado:", error);
                alert("Error al conectar con la base de datos. Asegúrese de que el script esté bien publicado.");
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }
});