-- ============================================
-- MIGRACIÓN: permitir varias categorías por producto
-- Esquema real: productos.codigo (PK), productos.categoria_id (FK actual, un solo valor)
--               categorias.id (PK), categorias.nombre
-- Ejecuta esto en el SQL Editor de Supabase
-- ============================================

-- 1. Crear la tabla intermedia (relación muchos-a-muchos)
CREATE TABLE producto_categorias (
  producto_codigo text NOT NULL REFERENCES productos(codigo) ON DELETE CASCADE,
  categoria_id integer NOT NULL REFERENCES categorias(id) ON DELETE CASCADE,
  PRIMARY KEY (producto_codigo, categoria_id)
);

-- 2. Migrar lo que ya tienes: cada producto conserva su categoría actual
INSERT INTO producto_categorias (producto_codigo, categoria_id)
SELECT codigo, categoria_id
FROM productos
WHERE categoria_id IS NOT NULL;

-- 3. (Opcional, hazlo solo cuando confirmes que todo funciona bien)
--    Ya no necesitarías la columna vieja en productos:
-- ALTER TABLE productos DROP COLUMN categoria_id;


-- ============================================
-- Para agregar una segunda categoría a un producto de doble propósito
-- (ej. la bocina-lámpara), usa INSERT así:
-- ============================================
-- INSERT INTO producto_categorias (producto_codigo, categoria_id)
-- VALUES ('CODIGO_DEL_PRODUCTO', ID_DE_LA_OTRA_CATEGORIA);
--
-- Para ver el id de cada categoría:
-- SELECT * FROM categorias;

