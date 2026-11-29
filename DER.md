# DER y modelo relacional · SIMTELE-RISK

```mermaid
erDiagram
 caso_estudio ||--o{ escenario : tiene
 escenario ||--o{ simulacion : produce
 simulacion ||--o{ ejecucion_metodo : contiene
 ejecucion_metodo ||--o{ iteracion_resultado : registra
 ejecucion_metodo ||--o{ resultado_resumen : resume
```

**Modelo relacional** (PK = clave primaria, FK = clave foránea):

- `caso_estudio` (`id` PK, `codigo` UNIQUE, `nombre`, `modelo_version`)
- `escenario` (`id` PK, `caso_id` FK, `tipo`, `parametros_json`, `fuente_datos`)
- `simulacion` (`id` PK, `escenario_id` FK, `fecha`, `estado`, `parametros_ejecutados_json`, `resultado_completo_json`)
- `ejecucion_metodo` (`id` PK, `simulacion_id` FK, `metodo`, `tolerancia`, `paso`, `max_iter`, `convergio`, `tiempo_ms`)
- `iteracion_resultado` (`id` PK, `ejecucion_id` FK, `numero`, `aproximacion_json`, `residual`, `error_abs`, `error_rel`)
- `resultado_resumen` (`id` PK, `ejecucion_id` FK, `referencia`, `valor_json`, `metrica_error_json`, `interpretacion`)

`resultado_completo_json` conserva los datos exactos de las curvas, resultados y configuración para mostrar un histórico sin recalcular. Las tablas normalizadas permiten consultar métodos e iteraciones por separado.
