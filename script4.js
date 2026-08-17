const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbw0f4-FW-tK0M-IZaUgSqqXC76pFP0v4nLF7B7qb6kWPTLKjkNTu7InSgIeUNGWsnB0Wg/exec"; 
let gradoSeleccionado = "";
let columnaCursoGlobal = 0;
let filaInicioGlobal = 0;
let esAsistencia = false;

window.onload = async () => {
    const resp = await fetch(`${WEB_APP_URL}?action=obtenerGrados`);
    const grados = await resp.json();
    const select = document.getElementById('selectGrado');
    select.innerHTML = '<option value="">Seleccione grado...</option>';
    grados.forEach(g => { let opt = document.createElement('option'); opt.value = g; opt.innerText = g; select.appendChild(opt); });
    setInterval(() => { document.getElementById('reloj').innerText = new Date().toLocaleTimeString(); }, 1000);
};

document.getElementById('selectGrado').onchange = async (e) => {
    gradoSeleccionado = e.target.value;
    const selectCurso = document.getElementById('selectCurso');
    if(!gradoSeleccionado) { selectCurso.disabled = true; return; }
    
    const resp = await fetch(`${WEB_APP_URL}?action=obtenerCursosDeGrado&grado=${gradoSeleccionado}`);
    const cursos = await resp.json();
    selectCurso.innerHTML = '<option value="">Seleccione curso...</option>';
    cursos.forEach(c => { let opt = document.createElement('option'); opt.value = c.nombre; opt.innerText = c.nombre; selectCurso.appendChild(opt); });
    selectCurso.disabled = false;
};

document.getElementById('btnValidar').onclick = async () => {
    const curso = document.getElementById('selectCurso').value;
    const pass = document.getElementById('passDocente').value.trim();
    const bimestre = document.getElementById('selectBimestre').value;

    if(!gradoSeleccionado || !curso) return alert("Complete al menos el grado y el curso.");

    if(pass === "") {
        return alert("Ingrese contraseña, por favor");
    }

    const btn = document.getElementById('btnValidar');
    btn.disabled = true; btn.innerText = "...";

    try {
        const resp = await fetch(`${WEB_APP_URL}?action=validarClave&grado=${gradoSeleccionado}&curso=${curso}&pass=${pass}&bimestre=${bimestre}`);
        const data = await resp.json();

        if(data.valido) {
            columnaCursoGlobal = data.columna;
            filaInicioGlobal = data.filaInicio;
            esAsistencia = curso.toLowerCase().includes("asistencia");
            
            document.getElementById('lblCursoActivo').innerText = `${bimestre} - ${curso}`;
            
            actualizarEncabezados();
            renderizarAlumnos(data.datosAlumnos);
            
            document.getElementById('seccionNotas').classList.remove('hidden');
            document.getElementById('btnValidar').classList.add('bg-green-600');
        } else {
            alert("Contraseña o curso incorrecto para este bimestre.");
        }
    } catch(e) { 
        console.error(e);
        alert("Error de conexión o datos."); 
    }
    btn.disabled = false; btn.innerText = "Entrar";
};

function actualizarEncabezados() {
    const header = document.getElementById('headerTabla');
    if (!header) return; 

    if (esAsistencia) {
        header.innerHTML = `
            <div class="col-span-1">No.</div>
            <div class="col-span-4 text-left">Alumno</div>
            <div class="col-span-1 text-center text-rose-400">Faltas</div>
            <div class="col-span-1 text-center text-amber-400">Lleg. T</div>
            <div class="col-span-1 text-center text-purple-400">Unif.</div>
            <div class="col-span-2 text-center text-emerald-400 border-b-2 border-emerald-500">PUNTEO</div>
            <div class="col-span-2 text-center text-blue-400">Total</div>
        `;
        const ind = document.getElementById('indicadorModo');
        if(ind) ind.innerText = "Modo: Registro detallado de Asistencia";
    } else {
        header.innerHTML = `
            <div class="col-span-1">No.</div>
            <div class="col-span-4 text-left">Alumno</div>
            <div class="col-span-2 text-center">Zona</div>
            <div class="col-span-2 text-center">Examen</div>
            <div class="col-span-1 text-center text-gray-400">Asist.</div>
            <div class="col-span-2 text-center text-blue-400">Total</div>
        `;
        const ind = document.getElementById('indicadorModo');
        if(ind) ind.innerText = "Desglose: Zona + Examen + Asist.";
    }
}

function renderizarAlumnos(alumnos) {
    const cont = document.getElementById('contenedorAlumnos');
    cont.innerHTML = "";
    
    alumnos.forEach((a, i) => {
        const div = document.createElement('div');
        div.className = "grid grid-cols-12 gap-2 items-center bg-slate-800/40 p-2 rounded-xl border border-slate-700/50 hover:bg-slate-800/60 transition-colors";

        if (esAsistencia) {
            let punteo = "", faltas = "", tardes = "", unif = "";

            if (typeof a.nota === 'string' && a.nota.startsWith('=')) {
                const partes = a.nota.replace('=','').split('+');
                punteo = partes[0] !== undefined ? partes[0] : "";

                const extraer = (txt) => {
                    if (!txt) return "";
                    const match = txt.match(/\(0\*(\d+)\)/); 
                    return match ? match[1] : "";
                };

                faltas = extraer(partes[1]);
                tardes = extraer(partes[2]);
                unif   = extraer(partes[3]);
            } else {
                if (a.nota !== "" && a.nota !== null && a.nota !== undefined) {
                    punteo = a.nota;
                }
            }

            let sumVisualAsist = Number(punteo) || 0;

            div.innerHTML = `
                <div class="col-span-1 text-[10px] font-mono text-slate-500 text-center">${i+1}</div>
                <div class="col-span-4 text-xs font-medium truncate" title="${a.nombre}">${a.nombre}</div>
                
                <div class="col-span-1"><input type="number" id="f-${i}" value="${faltas}" class="w-full bg-slate-950 border border-rose-900/50 text-rose-300 rounded p-1 text-center text-xs font-bold placeholder-rose-900" placeholder="0"></div>
                
                <div class="col-span-1"><input type="number" id="l-${i}" value="${tardes}" class="w-full bg-slate-950 border border-amber-900/50 text-amber-300 rounded p-1 text-center text-xs font-bold placeholder-amber-900" placeholder="0"></div>
                
                <div class="col-span-1"><input type="number" id="u-${i}" value="${unif}" class="w-full bg-slate-950 border border-purple-900/50 text-purple-300 rounded p-1 text-center text-xs font-bold placeholder-purple-900" placeholder="0"></div>
                
                <div class="col-span-2"><input type="number" oninput="sumarAsistencia(${i})" id="p-${i}" value="${punteo}" class="w-full bg-emerald-950/30 border-2 border-emerald-600 text-white rounded p-1 text-center text-sm font-bold shadow-[0_0_10px_rgba(16,185,129,0.2)]"></div>
                
                <div class="col-span-2 text-center text-sm font-bold text-emerald-400" id="t-${i}">${sumVisualAsist}</div>
            `;

        } else {
            let zPrev = "", ePrev = "";
            
            if(typeof a.nota === 'string' && a.nota.startsWith('=')) {
                const partes = a.nota.replace('=','').split('+');
                zPrev = partes[0] !== undefined ? partes[0] : ""; 
                ePrev = partes[1] !== undefined ? partes[1] : "";
            } else { 
                if (a.nota !== "" && a.nota !== null && a.nota !== undefined) {
                    zPrev = a.nota; 
                }
            }

            let asisVal = Number(a.asistencia) || 0;
            let sumVisualNormal = Number(zPrev) + Number(ePrev) + asisVal;

            // Se agregó la validación en el oninput de Zona (validarZona) y Examen (validarExamen)
            div.innerHTML = `
                <div class="col-span-1 text-[10px] font-mono text-slate-500 text-center">${i+1}</div>
                <div class="col-span-4 text-xs font-medium truncate" title="${a.nombre}">${a.nombre}</div>
                <div class="col-span-2"><input type="number" oninput="validarZona(this); sumarNormal(${i})" id="z-${i}" value="${zPrev}" class="w-full bg-slate-950 border border-slate-700 rounded p-1 text-center text-xs" min="0" max="50"></div>
                <div class="col-span-2"><input type="number" oninput="validarExamen(this); sumarNormal(${i})" id="e-${i}" value="${ePrev}" class="w-full bg-slate-950 border border-slate-700 rounded p-1 text-center text-xs text-blue-400" min="0" max="40"></div>
                <div class="col-span-1 text-center text-xs font-bold text-gray-400 bg-slate-700/30 rounded py-1" id="a-${i}" data-val="${asisVal}">${asisVal}</div>
                <div class="col-span-2 text-center text-xs font-bold text-emerald-400" id="t-${i}">${sumVisualNormal}</div>
            `;
        }
        cont.appendChild(div);
    });
}

// --- NUEVOS FILTROS DE SEGURIDAD ---
function validarZona(obj) {
    if (obj.value !== "") {
        if (Number(obj.value) < 0) obj.value = 0;
        if (Number(obj.value) > 50) obj.value = obj.value.slice(0, -1);
    }
}

function validarExamen(obj) {
    if (obj.value !== "") {
        if (Number(obj.value) < 0) obj.value = 0;
        if (Number(obj.value) > 40) obj.value = obj.value.slice(0, -1);
    }
}
// -----------------------------------

function sumarNormal(idx) {
    const z = Number(document.getElementById(`z-${idx}`).value) || 0;
    const e = Number(document.getElementById(`e-${idx}`).value) || 0;
    const a = Number(document.getElementById(`a-${idx}`).getAttribute('data-val')) || 0;
    document.getElementById(`t-${idx}`).innerText = z + e + a;
}

function sumarAsistencia(idx) {
    const p = Number(document.getElementById(`p-${idx}`).value) || 0;
    document.getElementById(`t-${idx}`).innerText = p;
}

document.getElementById('btnGuardarNotas').onclick = async () => {
    if(!confirm("¿Guardar cambios oficiales en el servidor?")) return;
    
    const btn = document.getElementById('btnGuardarNotas');
    btn.disabled = true; btn.innerText = "Empaquetando datos...";

    const filas = esAsistencia ? document.querySelectorAll('[id^="p-"]') : document.querySelectorAll('[id^="z-"]');
    
    const formulas = Array.from(filas).map((el, i) => {
        if (esAsistencia) {
            const f = document.getElementById(`f-${i}`).value || 0; 
            const l = document.getElementById(`l-${i}`).value || 0; 
            const u = document.getElementById(`u-${i}`).value || 0; 
            const p = document.getElementById(`p-${i}`).value || 0; 

            return `=${p}+(0*${f})+(0*${l})+(0*${u})`; 
        } else {
            const z = document.getElementById(`z-${i}`).value || 0;
            const e = document.getElementById(`e-${i}`).value || 0;
            return `=${z}+${e}`;
        }
    });

    const fd = new URLSearchParams();
    fd.append('action', 'guardarNotas');
    fd.append('grado', gradoSeleccionado);
    fd.append('columna', columnaCursoGlobal);
    fd.append('filaInicio', filaInicioGlobal);
    fd.append('notas', JSON.stringify(formulas)); 

    try {
        await fetch(WEB_APP_URL, { method: 'POST', body: fd });
        alert("¡Notas guardadas correctamente!");
    } catch (err) {
        console.error(err);
        alert("Hubo un error al guardar.");
    }
    
    btn.disabled = false; btn.innerText = "Guardar Notas Oficiales";
};