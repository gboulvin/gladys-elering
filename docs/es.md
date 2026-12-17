# Elering

Precios de electricidad de Estonia (mercado diario de Nord Pool) a partir de los datos abiertos de Elering. Acceso en la nube, sin cuenta ni clave de API.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Elering** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

- **Zona de precio**: Estonia, Letonia, Lituania o Finlandia.
- **IVA (%)**: se añade al precio de mercado (Estonia: 24 %).
- **Precio barato hasta / Precio caro desde (EUR/kWh)**: umbrales, IVA incluido, que definen el nivel de precio.

El botón **Probar la conexión con Elering** comprueba que los precios se pueden cargar.

## Uso

Cree el dispositivo **Electricity price (Elering)** desde la pestaña Descubrimiento. Publica, en EUR/kWh con IVA: el precio actual, el siguiente, y el precio medio, mínimo y máximo del día (hora de Estonia). Los valores se actualizan cada minuto; los precios se recargan desde Elering cada 30 minutos y se conservan si Elering no responde.

## Escenas y paneles

- **Disparador «Nivel del precio de la electricidad modificado»**: se activa cuando el precio cambia entre barato, normal y caro. Filtro por nuevo nivel; variables: `level`, `previous_level`, `price`.
- **Acción «Actualizar los precios de la electricidad»**: recarga los precios ahora. Salida: `price`.
- **Acción «Encontrar la hora más barata»**: mira de 1 a 48 horas hacia delante. Salidas: `found`, `price`, `start_time` (hora de Tallin), `hours_from_now`.
- **Widget «Precio de la electricidad»**: precio actual en directo, nivel, tramos más barato y más caro del día y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-elering/issues).
