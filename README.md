# SIMTELE-RISK · Semana 2 

## Instalación en XAMPP (Windows)
1. Descomprimir la carpeta `SIMTELE_RISK_SEMANA_2` dentro de `C:\xampp\htdocs\`.
2. Iniciar **Apache** y **MySQL** en el panel XAMPP.
3. Abrir `http://localhost/phpmyadmin`, pestaña **Importar**, elegir `modelo_semana2.sql` y ejecutar.
4. Abrir `http://localhost/SIMTELE_RISK_SEMANA_2/` en el navegador.
5. Seleccionar módulo y escenario, pulsar **Ejecutar simulación** y después **Guardar en MySQL**.
6. Pulsar **Buscar historial**, cerrar y volver a abrir la página, buscar de nuevo y **Abrir** una ejecución. **Relanzar** recalcula usando los parámetros mostrados.

La configuración de `api/db.php` asume MySQL local, usuario `root` y contraseña vacía, habitual en XAMPP de desarrollo. Si tu MySQL tiene contraseña, editar ese archivo. **No publicar esa configuración en un servidor público**.

## Estructura
- `index.html`, `estilos.css`: interfaz, cuatro tarjetas, laboratorio y explicaciones.
- `app.js`: métodos de semana 1 **sin reemplazar** (Jacobi, Gauss-Seidel, LU y gradiente conjugado).
- `numericos.js`: RK2, RK4, trapecio, Simpson, Romberg, raíces e interpolaciones.
- `semana2.js`: escenarios, validaciones, gráficos, tablas, conclusiones e historial.
- `api/*.php`: guardado transaccional, listado y recuperación de ejecuciones.
- `modelo_semana2.sql`: seis entidades, claves y campos extra para reproducibilidad.
- `DER.md`: modelo entidad-relación y modelo relacional.

## Límites que deben explicarse en la entrega
- Son modelos y parámetros **sintéticos**. No usar para mantenimiento, frenado ni operación de teleféricos reales.
- La sección de sistemas lineales de semana 1 se conserva separada de los nuevos cálculos de deterioro. Para guardar resultados de esa sección original en la misma estructura se requiere una integración adicional.
- Los escenarios MAL CONDICIONADO de detención y oscilaciones son **exploratorios**: no incluyen todavía una demostración completa de número de condición o amplificación de perturbaciones. No presentarlos como evidencia cuantitativa definitiva.
- El error de referencia de oscilaciones forzadas usa RK4 refinado, no una solución independiente; se debe contrastar con una segunda implementación para una entrega rigurosa.
- Los resultados se guardan con la lista de métodos, iteraciones y datos de las dos gráficas. La base se recupera después de reiniciar la aplicación, mientras MySQL permanezca instalado y sus datos no se borren.
- No se ha verificado el funcionamiento de PHP/MySQL dentro de una instalación XAMPP real en este entorno. Ejecutar las pruebas de instalación antes de presentar.
- GitHub Pages no ejecuta PHP/MySQL. Para desplegar la persistencia en línea, usar un alojamiento con PHP y MySQL.


## Guía de uso de los campos

Cada campo de la web explica qué significa, para qué se usa y muestra un ejemplo. Selecciona un módulo y un escenario, ajusta los parámetros y pulsa **Ejecutar simulación**. Después puedes guardar y recuperar la prueba desde el historial.
