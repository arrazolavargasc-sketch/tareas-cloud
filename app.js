// IMPORTANTE: Reemplazar con tus credenciales de Supabase
const SUPABASE_URL = 'https://krhtkppmokvsfabkwhjt.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtyaHRrcHBtb2t2c2ZhYmt3aGp0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0ODI1NTksImV4cCI6MjA5NzA1ODU1OX0.fHOlbRJbTKLdWbzuTgWtQY1X0qU9tvYEzU30YsI1ySU';

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Cargar tareas al iniciar
async function cargarTareas() {
    const { data, error } = await db
        .from('tareas')
        .select('*')
        .order('created_at', { ascending: true });

    if (error) {
        console.error('Error cargando tareas:', error);
        return;
    }
    renderTareas(data);
}

// Suscripción en tiempo real
db.channel('tareas-canal')
    .on(
        'postgres_changes',
        {
            event: '*',
            schema: 'public',
            table: 'tareas'
        },
        () => {
            cargarTareas();
        }
    )
    .subscribe();

// Agregar tarea nueva
async function agregarTarea() {
    const titulo = document.getElementById('titulo').value.trim();
    const responsable = document.getElementById('responsable').value.trim();

    if (!titulo || !responsable) {
        alert('Completa todos los campos');
        return;
    }

    const { error } = await db.from('tareas').insert([
        { titulo, responsable, completada: false }
    ]);

    if (error) {
        console.error('Error agregando tarea:', error);
        alert('Error al agregar tarea');
        return;
    }

    document.getElementById('titulo').value = "";
    document.getElementById('responsable').value = "";
}

// Cambiar estado (pendiente ↔ completada)
async function toggleEstado(id, estadoActual) {
    const { error } = await db
        .from('tareas')
        .update({ completada: !estadoActual })
        .eq('id', id);

    if (error) {
        console.error('Error actualizando estado:', error);
    }
}

// Eliminar tarea
async function eliminarTarea(id) {
    if (confirm('¿Eliminar esta tarea?')) {
        const { error } = await db
            .from('tareas')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error eliminando tarea:', error);
        }
    }
}

// Renderizar lista de tareas
function renderTareas(tareas) {
    const contenedor = document.getElementById('tareas-container');
    const contador = document.getElementById('contador');
    
    contador.textContent = `(${tareas.length})`;

    if (tareas.length === 0) {
        contenedor.innerHTML = '<p class="vacio">🎉 No hay tareas aún. ¡Crea una!</p>';
        return;
    }

    contenedor.innerHTML = tareas.map(t => `
        <div class="tarea ${t.completada ? 'completada' : ''}">
            <div class="tarea-info">
                <strong>${escapeHtml(t.titulo)}</strong>
                <span>👤 ${escapeHtml(t.responsable)}</span>
            </div>
            <div class="tarea-acciones">
                <button onclick="toggleEstado('${t.id}', ${t.completada})">
                    ${t.completada ? '✅ Reabrir' : '⬜ Completar'}
                </button>
                <button class="btn-eliminar" onclick="eliminarTarea('${t.id}')">
                    🗑️ Eliminar
                </button>
            </div>
        </div>
    `).join('');
}

// Función simple para evitar XSS
function escapeHtml(str) {
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Inicializar
cargarTareas();