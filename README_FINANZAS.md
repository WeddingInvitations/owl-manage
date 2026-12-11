# Finanzas (Contabilidad → Finanzas, solo OWNER)

Análisis del box basado **solo en los extractos del banco**. El banco es la única fuente de verdad: no se mezcla con los cobros y gastos registrados en OwlManage, así nada se cuenta dos veces ni se pierde.

## Qué muestra
- **Control de calidad** (arriba, en chips, y al final, en detalle):
  - **Descuadres de saldo**: el saldo de cada día debe ser el del día anterior más lo movido. Si no cuadra, falta o sobra algún movimiento.
  - **Huecos entre extractos** de más de 3 días, indicando si el saldo confirma que no hubo movimientos.
  - **Posibles duplicados**: mismo día e importe en archivos distintos, con botón para borrar una copia.
  - **Antigüedad del último movimiento**.
- **KPIs del mes**: entradas, salidas, resultado, saldo a fin de mes e importe sin categorizar.
- **Entradas vs salidas** de 12 meses y **saldo a fin de mes**.
- **Entradas por canal**: TPV, Bizum, transferencias, recibos, efectivo ingresado…
- **Salidas por categoría**, comparadas con la media de los 3 meses anteriores.
- **Gastos fijos detectados**: la misma contraparte en al menos 3 de los últimos 6 meses con importe parecido. Avisa si alguno no se ha cargado este mes.
- **Movimientos del mes**: con filtro, cambio de categoría y botón "+ regla".

## Reglas de categorización
1. Categoría puesta a mano en un movimiento.
2. Reglas propias ("si el concepto contiene X → categoría Y", para entradas, salidas o ambas). Gana la de texto más largo.
3. Reglas de serie (`BUILTIN_RULES` en `finance-core.mjs`).

Las categorías automáticas no se guardan: se recalculan al vuelo, así que una regla nueva se aplica también a lo ya importado.

Tipos de categoría: *ingreso*, *gasto* e *interno*. Los traspasos entre cuentas propias son internos y no cuentan en el resultado. Una devolución que entra en una categoría de gasto reduce el gasto, y un recibo devuelto reduce el ingreso.

## Importar el extracto (una vez al mes)
1. Descarga los movimientos de la cuenta en **Excel**, **CSV** o **Norma 43**. Mejor si incluye el **saldo**, porque así se verifica que no falte nada (Norma 43 lo calcula desde el saldo inicial).
2. Pulsa **Importar extracto**. Antes de guardar, te dice cuántos movimientos son nuevos, cuántos ya estaban y cuántos parecen duplicados de otro archivo. Estos últimos no se importan salvo que lo confirmes.
3. Reimportar el mismo extracto, o uno que se solape, no duplica nada.

Pensado para **una cuenta**. Si se importan varias cuentas, la comprobación de saldos dará descuadres.

## Datos (Firestore, solo OWNER)
- `bank_movements`: date, valueDate, description, amount, balance, seq, sourceFile, importBatch, category y categoryManual (solo si se cambia a mano).
- `bank_rules`: keyword, category, sign.
- `bank_imports`: file, from, to, count, added, alreadyImported, suspectedSkipped.

## Código
- `public/js/finance-core.mjs`: lógica pura. Tests en `tests/finance-core.test.mjs`.
- `public/js/finance.js`: carga, render e importación.
- `public/css/finance.css`: estilos. La paleta de gráficos está validada para daltonismo en modo claro y oscuro.
