const HASH_CLAVE_ADMIN = "486c1251db11e0dc403c620e7df6f51fb8ba82bc1b2dd7767341398c25732168"; 

async function validarAcceso(usuario, clave) {
    
    const encoder = new TextEncoder();
    const data = encoder.encode(clave);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    if (usuario === "ADMINPCE" && hashHex === HASH_CLAVE_ADMIN) {
        return "admin";
    }

    return null;
}