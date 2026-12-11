# Finanzas (Contabilidad → Finanzas, solo OWNER)

Cuadro de mando del box con los datos de OwlManage en vivo y el extracto del banco subido a mano.

## Qué muestra
- **KPIs del mes**: ingresos, gastos, resultado, margen y cuotas pendientes, comparados con el mes anterior.
- **Ingresos vs gastos (12 meses)**: pulsa un mes para verlo en detalle. También disponible como tabla.
- **Ingresos por programa** (CrossFit, Acrobacias, AcroKids, Halterofilia, Telas, The Nest Pilates/Barre, Clases sueltas, Caja, Otros) y **por método de pago**.
- **Gastos por categoría** (alquiler, suministros, Seguridad Social, impuestos…), detectada por palabras clave del concepto. Los pagos a empleados se pueden sumar con el check.
- **Cuotas pendientes**: atletas con la cuota del mes en "No pagado" y atletas que pagaron el mes anterior y aún no tienen registro este mes (pendientes o posibles bajas).
- **Conciliación con el banco**: cargos del banco sin gasto en OwlManage (con botón para registrarlo), gastos de OwlManage que no aparecen en el banco y comparación de cobros por método (tarjeta vs abonos TPV, Bizum/transferencias, domiciliaciones, efectivo vs ingresos en banco).

## Importar el extracto (una vez al mes)
1. Descarga los movimientos del banco en **Excel (.xlsx/.xls)**, **CSV** o **Norma 43 (Cuaderno 43)**.
2. En Finanzas pulsa **Importar extracto** y elige el archivo.
3. Las columnas (Fecha, Concepto, Importe o Cargo/Abono, Saldo) se detectan solas. Reimportar el mismo extracto, o uno que se solape, no duplica movimientos.
4. Puedes corregir la categoría de cualquier movimiento en "Ver los movimientos del banco".

Los movimientos se guardan en la colección `bank_movements`, que solo el OWNER puede leer o escribir (ver `firestore.rules`).

## Diferencias con "Resumen"
- Finanzas suma **Clases sueltas** (`athlete_singleclasses_months`), que el Resumen no incluye.
- Los pagos a empleados (`employee_payments`) solo cuentan como gasto si activas el check, para no duplicarlos si ya los registras en Gastos.

## Código
- `public/js/finance-core.mjs`: lógica pura (agregados, pendientes, parsers de extractos, conciliación). Tests en `tests/finance-core.test.mjs`.
- `public/js/finance.js`: carga de Firestore, render e importación.
- `public/css/finance.css`: estilos; paleta de gráficos validada para daltonismo en modo claro y oscuro.
