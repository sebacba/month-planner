// Verifica que el build de producción no incluya la fecha simulada (?hoy=), que existe
// solo en los builds de desarrollo y de test (plan de construcción DT-7, arquitectura ADR-13).
// Uso: npm run build && npm run verificar:build
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const CARPETA = 'dist/month-planner/browser';
const MARCA = 'month-planner:reloj-simulado';

const archivosJs = (carpeta) =>
  readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) return archivosJs(ruta);
    return ruta.endsWith('.js') ? [ruta] : [];
  });

let archivos;
try {
  archivos = archivosJs(CARPETA);
} catch {
  console.error(`No existe ${CARPETA}. Corré primero "npm run build".`);
  process.exit(1);
}
if (archivos.length === 0) {
  console.error(`No hay archivos .js en ${CARPETA}.`);
  process.exit(1);
}

const conMarca = archivos.filter((ruta) => readFileSync(ruta, 'utf8').includes(MARCA));
if (conMarca.length > 0) {
  console.error(`El build de producción incluye el reloj simulado en: ${conMarca.join(', ')}`);
  process.exit(1);
}
console.log(`Build de producción sin reloj simulado (${archivos.length} archivos .js revisados).`);
