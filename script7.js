const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbw0f4-FW-tK0M-IZaUgSqqXC76pFP0v4nLF7B7qb6kWPTLKjkNTu7InSgIeUNGWsnB0Wg/exec";
let matrizDatos = [];

window.onload = async () => { cargarGrados(); };

async function cargarGrados() {
    try {
        const resp = await fetch(`${WEB_APP_URL}?action=obtenerGradosDestino`);
        const grados = await resp.json();
        const select = document.getElementById('selectGrado');
        grados.forEach(g => {
            if(g !== "CURSOS" && g !== "Hoja 1") {
                let opt = document.createElement('option');
                opt.value = g; opt.innerText = g;
                select.appendChild(opt);
            }
        });
    } catch (e) { console.error("Error al cargar grados:", e); }
}

document.getElementById('btnCargarAlumnos').onclick = async () => {
    const grado = document.getElementById('selectGrado').value;
    if(!grado) return alert("Seleccione un grado");
    mostrarLoader("Obteniendo registros anuales...");
    try {
        const resp = await fetch(`${WEB_APP_URL}?action=obtenerDatosHoja&grado=${grado}`);
        matrizDatos = await resp.json();
        renderizarLista();
    } catch (e) { alert("Error de conexión"); }
    ocultarLoader();
};

function renderizarLista() {
    const tbody = document.getElementById('tablaAlumnos');
    tbody.innerHTML = "";
    let filaInicio = matrizDatos.findIndex(f => f[0] && f[0].toString().includes("1 BIM"));
    for (let i = filaInicio + 2; i < matrizDatos.length; i++) {
        const nombre = matrizDatos[i][0];
        if (!nombre || nombre.toString().trim() === "") break;
        const tr = document.createElement('tr');
        tr.className = "hover:bg-white/5 border-b border-slate-800 transition-colors";
        tr.innerHTML = `
            <td class="px-6 py-4 text-sm text-slate-300 font-medium">${nombre}</td>
            <td class="px-6 py-4 text-right">
                <button onclick="generarBoletaAnual('${nombre}')" class="bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white px-4 py-2 rounded-lg text-xs font-bold transition-all">
                    GENERAR REPORTE
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    }
}

// Carga de Imágenes
function verificarYCargarImagen(nombreArchivo) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ status: 'ok', img: img });
        img.onerror = () => resolve({ status: 'error', name: nombreArchivo });
        img.src = nombreArchivo;
    });
}

async function generarBoletaAnual(nombreAlumno) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');
    const azulMarino = [0, 33, 71]; 

    mostrarLoader("Generando boleta...");

    // Leemos la cantidad de bimestres seleccionada por el usuario (4 o 5)
    const numBimestres = parseInt(document.getElementById('selectBimestres')?.value || "5", 10);

    // 1. CARGA DE ARCHIVOS
    const archivosRequeridos = ['log.png', 'firm1.png', 'sello.png', 'firm2.png'];
    const resultados = await Promise.all(archivosRequeridos.map(file => verificarYCargarImagen(file)));
    const getImg = (name) => resultados.find(r => r.name === name || (r.img && r.img.src.includes(name)))?.img;

    // INICIO PDF
    const imgLogo = getImg('log.png');
    if(imgLogo) doc.addImage(imgLogo, 'PNG', 15, 12, 25, 25);

    // ENCABEZADO
    doc.setFont("times", "normal").setTextColor(azulMarino[0], azulMarino[1], azulMarino[2]).setFontSize(14);
    doc.text("Instituto Profesional de Técnicas Comerciales Especializadas", 115, 15, { align: "center" });
    doc.setFont("times", "bold").setFontSize(20);
    doc.text("Colegio IPTCE", 115, 23, { align: "center" });
    doc.setFont("times", "normal").setFontSize(9).setTextColor(80, 80, 80);
    doc.text("7a. Av. 3-40 Zona 1 Tels.: 2232-0733  2220-1851  2220-1852  42026779", 115, 29, { align: "center" });
    doc.text("https://www.colegioiptce.edu.gt   Email: iptce@hotmail.com", 115, 34, { align: "center" });
    doc.setDrawColor(azulMarino[0], azulMarino[1], azulMarino[2]).setLineWidth(0.8).line(15, 39, 195, 39);

    // DATOS ESTUDIANTE
    const gradoTextoRaw = matrizDatos[0][0] || "";
    doc.setTextColor(0).setFont("helvetica", "bold").setFontSize(11);
    doc.text("Alumno:", 20, 48);
    doc.setFont("helvetica", "normal").text(nombreAlumno, 40, 48);
    doc.setFont("helvetica", "bold").text("Grado:", 20, 54);
    doc.setFont("helvetica", "normal").text(gradoTextoRaw.replace(/GRADO:/i, "").trim(), 40, 54);
    doc.setFont("helvetica", "bold").text("Ciclo:", 150, 48);
    doc.setFont("helvetica", "normal").text("2026", 175, 48);

    // --- PROCESAMIENTO DE DATOS ---
    const encabezados = matrizDatos[2];
    const filaProfesores = matrizDatos[0];
    
    // Filtramos la lista de bimestres a procesar según la selección (4 o 5)
    const todosBimestres = ["1 BIM", "2 BIM", "3 BIM", "4 BIM", "5 BIM"];
    const bimestres = todosBimestres.slice(0, numBimestres);
    
    let datosTabla = []; // Tabla académica
    let datosAsistencia = []; // Tabla de asistencia detallada
    let promediosBimestrales = new Array(numBimestres).fill(0); 
    let materiasEvaluadasPorBimestre = new Array(numBimestres).fill(0); // Contadores verticales
    let conteoMaterias = 0;

    // Recorremos las columnas (materias)
    encabezados.forEach((materia, colIdx) => {
        if (colIdx > 0 && materia && !materia.toString().toUpperCase().includes("PROMEDIO")) {
            const nombreMateria = materia.toString().trim();
            // Identificamos si es el curso de Asistencia
            const esAsistencia = nombreMateria.toUpperCase().includes("ASISTENCIA");

            let sumaNotasMateria = 0;
            let bimestresEvaluadosMateria = 0; // Contador horizontal (Omitirá ceros y vacíos)
            let notasMateria = []; // Para la tabla principal

            // Si es Asistencia, preparamos un objeto para guardar el detalle por bimestre
            let detalleAsistenciaCurso = {
                nombre: nombreMateria,
                bimestres: [] 
            };

            bimestres.forEach((bim, bIdx) => {
                // Buscamos la fila donde empieza este bimestre
                let fInicio = matrizDatos.findIndex(f => f[0] && f[0].toString().trim() === bim);
                let fAlu = -1;
                
                // Buscamos la fila del alumno dentro de ese bimestre
                if(fInicio !== -1) {
                    for(let k = fInicio + 2; k < matrizDatos.length; k++){
                        if(matrizDatos[k][0] === nombreAlumno){ fAlu = k; break; }
                    }
                }

                // Extraemos el dato crudo (puede ser fórmula o número)
                let rawData = (fAlu !== -1) ? matrizDatos[fAlu][colIdx] : 0;
                
                // --- LÓGICA DE EXTRACCIÓN ---
                let valorNumerico = 0;

                if (esAsistencia) {
                    // Si es Asistencia, aplicamos el "Desempaquetado"
                    let punteo = 0, faltas = 0, tardes = 0, unif = 0;

                    if (typeof rawData === 'string' && rawData.toString().startsWith('=')) {
                         const partes = rawData.replace('=','').split('+');
                         punteo = Number(partes[0]) || 0;
                         const extraer = (txt) => {
                             if (!txt) return 0;
                             const match = txt.match(/\(0\*(\d+)\)/); 
                             return match ? Number(match[1]) : 0;
                         };
                         faltas = extraer(partes[1]);
                         tardes = extraer(partes[2]);
                         unif   = extraer(partes[3]);
                    } else {
                        punteo = Number(rawData) || 0;
                    }
                    
                    detalleAsistenciaCurso.bimestres.push({ p: punteo, f: faltas, t: tardes, u: unif });

                } else {
                    // Lógica Materia Normal
                    if (typeof rawData === 'string' && rawData.startsWith('=')) {
                        const partes = rawData.replace('=','').split('+');
                        valorNumerico = (Number(partes[0]) || 0) + (Number(partes[1]) || 0); 
                    } else {
                        valorNumerico = Number(rawData) || 0;
                    }

                    // --- NUEVA REGLA > 0 PARA EL PROMEDIO DE LA BOLETA ---
                    if (valorNumerico > 0) {
                        notasMateria.push(valorNumerico);
                        sumaNotasMateria += valorNumerico;
                        bimestresEvaluadosMateria++;
                        
                        // Acumuladores verticales por bimestre
                        promediosBimestrales[bIdx] += valorNumerico;
                        materiasEvaluadasPorBimestre[bIdx]++;
                    } else {
                        notasMateria.push("-");
                    }
                }
            });

            if (esAsistencia) {
                datosAsistencia.push(detalleAsistenciaCurso);
            } else {
                conteoMaterias++;
                // Promedio horizontal (Suma / Bimestres realmente evaluados)
                let promMateria = bimestresEvaluadosMateria > 0 ? (sumaNotasMateria / bimestresEvaluadosMateria) : 0;
                datosTabla.push([
                    conteoMaterias, 
                    nombreMateria, 
                    ...notasMateria, 
                    promMateria > 0 ? promMateria.toFixed(3) : "-", 
                    filaProfesores[colIdx] || "---"
                ]);
            }
        }
    });

    // --- FILA DE PROMEDIOS GENERALES ---
    let filaPromsV = ["", "PROMEDIOS POR BIMESTRE"];
    let sumaPromsBim = 0;
    let bimestresConPromedio = 0;

    promediosBimestrales.forEach((sum, bIdx) => {
        let cantMateriasBim = materiasEvaluadasPorBimestre[bIdx];
        let pB = cantMateriasBim > 0 ? (sum / cantMateriasBim) : 0;
        
        if (pB > 0) {
            filaPromsV.push(pB.toFixed(3));
            sumaPromsBim += pB;
            bimestresConPromedio++;
        } else {
            filaPromsV.push("-");
        }
    });

    // Promedio Final General
    const granPromedioFinal = bimestresConPromedio > 0 ? (sumaPromsBim / bimestresConPromedio).toFixed(3) : "-";
    
    // Insertamos el granPromedioFinal en la columna correspondiente
    filaPromsV.push(granPromedioFinal, ""); 
    
    datosTabla.push(filaPromsV);

    // Encabezados y estilos dinámicos según el número de bimestres
    const cabeceraBimestres = bimestres.map(b => b.replace(" ", ""));
    const headTablaAcademica = [['No.', 'NOMBRE DEL CURSO', ...cabeceraBimestres, 'PROM', 'CATEDRÁTICO']];
    const colPromIndice = numBimestres + 2;
    const colCatedraticoIndice = numBimestres + 3;

    let columnStylesDinamicos = { 
        0: { halign: 'center', cellWidth: 10 },
        1: { cellWidth: numBimestres === 4 ? 58 : 50, fontStyle: 'bold' }
    };
    columnStylesDinamicos[colPromIndice] = { halign: 'center', fontStyle: 'bold', fillColor: [235, 245, 255] };
    columnStylesDinamicos[colCatedraticoIndice] = { cellWidth: numBimestres === 4 ? 45 : 40, fontSize: 6.5 };

    // --- 1. TABLA ACADÉMICA ---
    doc.autoTable({
        startY: 60,
        head: headTablaAcademica,
        body: datosTabla,
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2, font: 'helvetica' },
        headStyles: { fillColor: azulMarino, textColor: [255, 255, 255], halign: 'center' },
        columnStyles: columnStylesDinamicos,
        didParseCell: (data) => {
            // Estilo para la fila de promedios (última fila)
            if (data.row.index === datosTabla.length - 1) {
                data.cell.styles.fillColor = [220, 220, 220];
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.textColor = azulMarino;
            }
        }
    });

    // --- 2. TABLA DE ASISTENCIA DETALLADA ---
    const finalY = doc.lastAutoTable.finalY + 10;
    
    if (datosAsistencia.length > 0) {
        doc.setFontSize(10).setTextColor(azulMarino[0], azulMarino[1], azulMarino[2]).setFont("helvetica", "bold").text("REPORTE DE ASISTENCIA Y CONDUCTA:", 20, finalY);
        
        let asis = datosAsistencia[0]; 
        
        const rowFaltas = ["Inasistencias", ...asis.bimestres.map(b => b.f)];
        const rowTardes = ["Llegadas Tarde", ...asis.bimestres.map(b => b.t)];
        const rowUnif   = ["Uniforme Incompleto", ...asis.bimestres.map(b => b.u)];
        const rowPunteo = ["PUNTEO CONDUCTUAL", ...asis.bimestres.map(b => b.p)];

        doc.autoTable({
            startY: finalY + 3,
            head: [['CONCEPTO', ...bimestres]],
            body: [rowFaltas, rowTardes, rowUnif, rowPunteo],
            theme: 'grid',
            styles: { fontSize: 8, halign: 'center' },
            headStyles: { fillColor: azulMarino, textColor: 255 },
            columnStyles: { 0: { halign: 'left', fontStyle: 'bold', cellWidth: 60 } },
            didParseCell: (data) => {
                if (data.row.index === 3) { 
                    data.cell.styles.fillColor = [220, 252, 231]; 
                    data.cell.styles.fontStyle = 'bold';
                    data.cell.styles.textColor = [21, 128, 61]; 
                }
            },
            tableWidth: numBimestres === 4 ? 115 : 130,
            margin: { left: 20 }
        });
    }

    // --- AVISO DE PUNTOS ---
    const avisoX = 155;
    const avisoY = finalY + 5; 
    const avisoTexto = "Cada bimestre, a su hijo(a) se le asignan 10 puntos de apreciación objetiva en cada asignatura, los cuales consideran principalmente la puntualidad, la asistencia y el uso correcto del uniforme.\n\nEl incumplimiento de alguno de estos aspectos afecta la asignación de dichos puntos.";

    doc.setFontSize(7).setTextColor(80, 80, 80).setFont("helvetica", "normal");
    doc.text(avisoTexto, avisoX, avisoY, { maxWidth: 45, align: "left" });

    // --- FIRMAS ---
    const tablaAsisY = doc.lastAutoTable.finalY || finalY;
    const yImagenes = tablaAsisY + 10; 
    
    const f1 = getImg('firm1.png');
    const sl = getImg('sello.png');
    const f2 = getImg('firm2.png');

    if(f1) doc.addImage(f1, 'PNG', 20, yImagenes, 45, 20);
    if(sl) doc.addImage(sl, 'PNG', 85, yImagenes - 5, 30, 30);
    if(f2) doc.addImage(f2, 'PNG', 140, yImagenes, 45, 20);

    ocultarLoader();
    doc.save(`Boleta_${nombreAlumno.replace(/ /g,"_")}.pdf`);
}

function mostrarLoader(msg) { document.getElementById('loaderMsg').innerText = msg; document.getElementById('loader').classList.remove('hidden'); }
function ocultarLoader() { document.getElementById('loader').classList.add('hidden'); }