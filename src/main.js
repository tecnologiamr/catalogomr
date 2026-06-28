import './style.css'
import { createClient } from '@supabase/supabase-js'

// ============================
// CONFIGURACIÓN
// ============================
const supabaseUrl = 'https://wgepnapzanrdgwwezlkk.supabase.co'
const supabaseKey = 'sb_publishable_JZyvzX2CK643GqmZwhfLcA_atNOiJNs'
const supabase = createClient(supabaseUrl, supabaseKey)

// Número de WhatsApp para cotizar (formato internacional, sin + ni espacios)
// Ejemplo: 521234567890
const WHATSAPP_NUMERO = '521234567890' // <-- CAMBIA ESTO por tu número real

// Imagen de respaldo si un producto no tiene foto o la URL está rota
const IMAGEN_RESPALDO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <rect width="200" height="200" fill="#f0f0f0"/>
      <text x="50%" y="50%" font-size="14" fill="#999" text-anchor="middle" dy=".3em">Sin imagen</text>
    </svg>`
  )

// ============================
// ESTADO
// ============================
let todosLosProductos = []
let terminoBusqueda = ''
let categoriaSeleccionada = 'todas'

// ============================
// REFERENCIAS DOM
// ============================
const contenedor = document.getElementById('catalogo-grid')
const estadoCarga = document.getElementById('estado-carga')
const estadoVacio = document.getElementById('estado-vacio')
const inputBuscador = document.getElementById('buscador')
const selectCategoria = document.getElementById('filtro-categoria')

const modalOverlay = document.getElementById('modal-overlay')
const modalImg = document.getElementById('modal-img')
const modalTitulo = document.getElementById('modal-titulo')
const modalCategoria = document.getElementById('modal-categoria')
const modalPrecio = document.getElementById('modal-precio')
const modalDescripcion = document.getElementById('modal-descripcion')
const modalWhatsapp = document.getElementById('modal-whatsapp')
const modalCerrar = document.getElementById('modal-cerrar')

// ============================
// UTILIDADES
// ============================
function formatearPrecio(valor) {
  const numero = Number(valor)
  if (Number.isNaN(numero)) return 'Precio no disponible'
  return numero.toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
  })
}

function escaparHTML(texto) {
  const div = document.createElement('div')
  div.textContent = texto ?? ''
  return div.innerHTML
}

function obtenerCategorias(articulo) {
  return (articulo.producto_categorias || [])
    .map((pc) => pc.categorias?.nombre)
    .filter(Boolean)
}

function obtenerImagen(articulo) {
  return articulo.imagen_url && articulo.imagen_url.trim() !== ''
    ? articulo.imagen_url
    : IMAGEN_RESPALDO
}

// ============================
// CARGA DE DATOS
// ============================
async function cargarCatalogo() {
  estadoCarga.style.display = 'block'
  estadoVacio.style.display = 'none'
  contenedor.innerHTML = ''

  const { data: inventario, error } = await supabase
    .from('productos')
    .select('*, producto_categorias(categorias(id, nombre))')
    .order('producto', { ascending: true })

  estadoCarga.style.display = 'none'

  if (error) {
    console.error('Error al traer los datos:', error)
    contenedor.innerHTML = `<p class="estado-mensaje estado-error">
      No se pudo cargar el catálogo. Intenta de nuevo más tarde.
    </p>`
    return
  }

  todosLosProductos = inventario || []
  poblarCategorias(todosLosProductos)
  aplicarFiltros()
}

function poblarCategorias(productos) {
  const categorias = new Set(
    productos.flatMap((p) => obtenerCategorias(p))
  )

  selectCategoria.innerHTML = '<option value="todas">Todas las categorías</option>'
  categorias.forEach((cat) => {
    const opt = document.createElement('option')
    opt.value = cat
    opt.textContent = cat
    selectCategoria.appendChild(opt)
  })
}

// ============================
// FILTRADO
// ============================
function aplicarFiltros() {
  let resultado = todosLosProductos

  if (categoriaSeleccionada !== 'todas') {
    resultado = resultado.filter((p) =>
      obtenerCategorias(p).includes(categoriaSeleccionada)
    )
  }

  if (terminoBusqueda.trim() !== '') {
    const termino = terminoBusqueda.toLowerCase()
    resultado = resultado.filter((p) =>
      (p.producto || '').toLowerCase().includes(termino)
    )
  }

  mostrarProductos(resultado)
}

// ============================
// RENDERIZADO
// ============================
function mostrarProductos(inventario) {
  contenedor.innerHTML = ''

  if (!inventario || inventario.length === 0) {
    estadoVacio.style.display = 'block'
    return
  }
  estadoVacio.style.display = 'none'

  inventario.forEach((articulo) => {
    const card = document.createElement('div')
    card.className = 'producto-card'

    card.innerHTML = `
      <div class="img-container">
        <img src="${obtenerImagen(articulo)}" alt="${escaparHTML(articulo.producto)}" loading="lazy" decoding="async">
      </div>
      <div class="info-container">
        <h3 class="producto-titulo">${escaparHTML(articulo.producto)}</h3>
        <p class="producto-precio">${formatearPrecio(articulo.precio_menudeo)}</p>
        <button class="btn-detalles">Ver detalles</button>
      </div>
    `

    card.querySelector('.btn-detalles').addEventListener('click', () => abrirModal(articulo))
    contenedor.appendChild(card)
  })
}

// ============================
// MODAL DE DETALLES
// ============================
function abrirModal(articulo) {
  modalImg.src = obtenerImagen(articulo)
  modalImg.alt = articulo.producto || ''
  modalTitulo.textContent = articulo.producto || 'Producto'
  const listaCategorias = obtenerCategorias(articulo).join(', ')
  modalCategoria.textContent = listaCategorias
  modalCategoria.style.display = listaCategorias ? 'block' : 'none'
  modalPrecio.textContent = formatearPrecio(articulo.precio_menudeo)
  modalDescripcion.textContent = articulo.descripcion || ''
  modalDescripcion.style.display = articulo.descripcion ? 'block' : 'none'

  const mensaje = encodeURIComponent(
    `Hola, me interesa cotizar este producto: ${articulo.producto}`
  )
  modalWhatsapp.href = `https://wa.me/${WHATSAPP_NUMERO}?text=${mensaje}`

  modalOverlay.style.display = 'flex'
  document.body.style.overflow = 'hidden'
}

function cerrarModal() {
  modalOverlay.style.display = 'none'
  document.body.style.overflow = ''
}

modalCerrar.addEventListener('click', cerrarModal)
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) cerrarModal()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cerrarModal()
})

// ============================
// EVENTOS DE FILTRO/BÚSQUEDA
// ============================
let debounceTimer
inputBuscador.addEventListener('input', (e) => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    terminoBusqueda = e.target.value
    aplicarFiltros()
  }, 250)
})

selectCategoria.addEventListener('change', (e) => {
  categoriaSeleccionada = e.target.value
  aplicarFiltros()
})

// ============================
// INICIO
// ============================
cargarCatalogo()
