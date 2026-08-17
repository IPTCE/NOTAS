/**
 * MÓDULO DE CARGA MASIVA DE ALUMNOS
 * Función: Procesar texto pegado y añadirlo al arreglo global de script3.js
 * Dependencia: Requiere que script3.js esté cargado antes.
 */

document.getElementById('btnProcesarLista').addEventListener('click', procesarCargaMasiva);

function procesarCargaMasiva() {
    const textarea = document.getElementById('txtCargaMasiva');
    const rawText = textarea.value;

    // Validación simple
    if (!rawText.trim()) {
        alert("Por favor, pega una lista de nombres primero.");
        return;
    }

    // 1. Separar por saltos de línea (\n)
    // 2. Limpiar espacios en blanco (trim)
    // 3. Filtrar líneas vacías para no agregar espacios en blanco
    const nuevosAlumnos = rawText
        .split(/\n/)
        .map(nombre => nombre.trim())
        .filter(nombre => nombre.length > 0);

    let contadorAgregados = 0;

    // Inyectar en el arreglo global de script3.js
    nuevosAlumnos.forEach(nombre => {
        // Opcional: Evitar duplicados exactos si ya existen en la lista
        /* if (!listaAlumnosArray.includes(nombre)) { */
            listaAlumnosArray.push(nombre);
            contadorAgregados++;
        /* } */
    });

    if (contadorAgregados > 0) {
        // Llamar a la función de renderizado original de script3.js
        renderizarAlumnos();
        
        // Limpiar el área de texto
        textarea.value = "";
        
        // Feedback visual sutil (cambiar borde o color momentáneamente)
        textarea.style.borderColor = "#10b981"; // Verde esmeralda
        setTimeout(() => {
            textarea.style.borderColor = "#334155"; // Volver al gris original (slate-700)
        }, 1000);

        console.log(`Se integraron ${contadorAgregados} alumnos correctamente.`);
    } else {
        alert("No se encontraron nombres válidos en el texto pegado.");
    }
}
