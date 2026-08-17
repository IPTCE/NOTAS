const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbw0f4-FW-tK0M-IZaUgSqqXC76pFP0v4nLF7B7qb6kWPTLKjkNTu7InSgIeUNGWsnB0Wg/exec";
let rankingActual = [];

window.onload = async () => { cargarGrados(); };

async function cargarGrados() {
    try {
        const resp = await fetch(`${WEB_APP_URL}?action=obtenerGradosDestino`);
        const grados = await resp.json();
        const select = document.getElementById('selectGrado');
        select.innerHTML = '';
        grados.forEach(g => {
            if(g !== "CURSOS") {
                let opt = document.createElement('option');
                opt.value = g; opt.innerText = g;
                select.appendChild(opt);
            }
        });
    } catch (e) { console.error(e); }
}

document.getElementById('btnSincronizar').onclick = async () => {
    if(!confirm("¿Sincronizar todas las hojas con la base de datos maestra?")) return;
    mostrarLoader("Sincronizando archivos...");
    try {
        const resp = await fetch(`${WEB_APP_URL}?action=sincronizarHojas`);
        if(await resp.text() === "OK") { alert("Sincronización Exitosa"); cargarGrados(); }
    } catch (e) { alert("Error de conexión"); }
    ocultarLoader();
};

document.getElementById('btnGenerarVista').onclick = async () => {
    const gradosSelect = document.getElementById('selectGrado');
    const gradosSeleccionados = Array.from(gradosSelect.selectedOptions).map(option => option.value);
    const bimestre = document.getElementById('selectBimestre').value;

    if(gradosSeleccionados.length === 0) return alert("Por favor, selecciona al menos un grado de la lista.");

    mostrarLoader(`Procesando datos de ${gradosSeleccionados.length} grados...`);
    
    // Ocultar estado vacío si existe
    const emptyState = document.getElementById('emptyState');
    if(emptyState) emptyState.style.display = 'none';

    let superRanking = [];

    try {
        for (const grado of gradosSeleccionados) {
            const resp = await fetch(`${WEB_APP_URL}?action=obtenerDatosHoja&grado=${grado}`);
            const matriz = await resp.json();
            
            let filaInicio = -1;
            for (let i = 0; i < matriz.length; i++) {
                if (matriz[i][0] && matriz[i][0].toString().trim() === bimestre) {
                    filaInicio = i; break;
                }
            }

            if (filaInicio !== -1) {
                const filaEncabezados = matriz[filaInicio + 1];
                let colProm = -1;
                for (let c = 0; c < filaEncabezados.length; c++) {
                    if (filaEncabezados[c] && filaEncabezados[c].toString().toUpperCase().includes("PROMEDIO")) {
                        colProm = c; break;
                    }
                }

                if (colProm !== -1) {
                    for (let j = filaInicio + 2; j < matriz.length; j++) {
                        const nombre = matriz[j][0];
                        if (!nombre || nombre.toString().trim() === "") break;
                        let valor = parseFloat(matriz[j][colProm]);
                        superRanking.push({
                            nombre: nombre,
                            grado: grado,
                            promedio: isNaN(valor) ? 0 : valor
                        });
                    }
                }
            }
        }

        superRanking.sort((a, b) => b.promedio - a.promedio);
        rankingActual = superRanking;
        renderizarRanking(superRanking, bimestre);

    } catch (e) { alert("Ocurrió un error al consolidar el ranking. Intenta nuevamente."); }
    ocultarLoader();
};

function renderizarRanking(alumnos, bimestre) {
    const tbody = document.getElementById('tablaRanking');
    tbody.innerHTML = "";
    
    // Actualizar etiqueta de estado
    const labelEstado = document.getElementById('labelEstado');
    labelEstado.innerHTML = `
        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        Ranking General - ${bimestre} <span class="ml-2 text-slate-400 font-normal">(${alumnos.length} alumnos)</span>
    `;

    alumnos.forEach((al, i) => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-700/30 border-b border-slate-800 transition-colors group";
        
        // Colores para los primeros 3 lugares
        let posClass = "text-slate-500 font-medium";
        let posIcon = "";
        
        if (i === 0) { posClass = "text-amber-400 font-bold text-lg"; posIcon = '<i class="fas fa-crown text-xs ml-1"></i>'; }
        else if (i === 1) { posClass = "text-slate-300 font-bold"; }
        else if (i === 2) { posClass = "text-amber-700 font-bold"; }

        // AQUÍ ESTÁ EL CAMBIO DE DECIMALES: toFixed(3)
        tr.innerHTML = `
            <td class="px-6 py-3 text-center ${posClass}">${i + 1}${posIcon}</td>
            <td class="px-6 py-3 text-white font-medium uppercase text-xs tracking-wide group-hover:text-blue-300 transition-colors">${al.nombre}</td>
            <td class="px-6 py-3 text-slate-400 text-xs">${al.grado}</td>
            <td class="px-6 py-3 text-center text-blue-400 font-mono font-bold">${al.promedio.toFixed(3)}</td>
            <td class="px-6 py-3 text-center">
                <span class="status-dot ${al.promedio >= 60 ? 'bg-emerald-500 shadow-emerald-500/50' : 'bg-red-500 shadow-red-500/50'}"></span>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

document.getElementById('btnGenerarPDF').onclick = function() {
    if (rankingActual.length === 0) return alert("Primero debes generar el ranking en pantalla.");

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const bimestre = document.getElementById('selectBimestre').value;

    doc.setFontSize(18);
    doc.text("CUADRO DE HONOR GENERAL", 105, 20, { align: "center" });
    doc.setFontSize(12);
    doc.text("Bimestre: " + bimestre, 105, 30, { align: "center" });

    // AQUÍ ESTÁ EL CAMBIO PARA EL PDF: toFixed(3)
    const cuerpo = rankingActual.map((al, i) => [
        (i + 1).toString(),
        al.nombre,
        al.grado,
        al.promedio.toFixed(3)
    ]);

    doc.autoTable({
        startY: 40,
        head: [['POS', 'NOMBRE DEL ALUMNO', 'GRADO', 'PROMEDIO']],
        body: cuerpo,
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], halign: 'center' }, // Color slate-900 para combinar
        styles: { font: "helvetica", fontSize: 10 },
        columnStyles: { 
            0: {halign:'center', fontStyle: 'bold'}, 
            2: {halign:'center'}, 
            3: {halign:'center', fontStyle: 'bold'} 
        }
    });

    doc.save(`Ranking_General_${bimestre.replace(" ","_")}.pdf`);
};

function mostrarLoader(msg) { document.getElementById('loaderMsg').innerText = msg; document.getElementById('loader').classList.remove('hidden'); }
function ocultarLoader() { document.getElementById('loader').classList.add('hidden'); }