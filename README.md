# Planeta

Buscador de pasantías con un globo 3D: cruza los requisitos de dos perfiles con empresas e instituciones y muestra la distancia entre las opciones.

La interfaz está en español y se puede instalar como aplicación en el teléfono.

## Capturas

### Planeta

![Globo 3D con las opciones de dos perfiles](docs/capturas/planeta.png)

### Mapa de ciudad

![Mapa con los lugares geocodificados](docs/capturas/mapa.png)

### Pares

![Combinaciones ordenadas por distancia](docs/capturas/pares.png)

### Vista móvil

![Globo en la pantalla de un teléfono](docs/capturas/planeta-movil.png)

## Características

- **Planeta.** Globo nocturno con las opciones de un perfil en cian y las del otro en coral. Los arcos unen los pares más cercanos. Acercar la vista abre el mapa de la ciudad; alejarla vuelve al globo. El control Mapa cambia de vista sin usar el zoom.
- **Pares.** Combinaciones que cumplen los requisitos de ambos perfiles, de la más cercana a la más lejana. La distancia es en línea recta. El tiempo en automóvil proviene de OSRM y el de vuelo es una estimación; ninguno de los dos es un itinerario.
- **Lugares.** Alta, edición y eliminación de empresas e instituciones. Las fichas sin coordenadas quedan en **Sin ubicación** y no aparecen en el globo.
- **Perfiles.** Cada perfil define campo, tipo de práctica, duración, fechas, ciudades, modalidad, remuneración, idioma, distancia máxima y notas. El selector de la esquina superior indica el perfil activo. Una clave compartida es opcional y solo oculta la pantalla en ese dispositivo.
- **Filtros.** El encaje, el stack, el diseño gráfico y las convocatorias cerradas se filtran en el planeta, en pares y en lugares.
- **Aplicación instalable.** Incluye manifiesto web y un service worker. En Chrome o Safari: menú del navegador → **Añadir a la pantalla de inicio** o **Instalar aplicación**.

## Stack

- Next.js 16 (App Router) y TypeScript
- React 19
- Tailwind CSS 4 y componentes shadcn/ui
- [react-globe.gl](https://github.com/vasturiano/react-globe.gl) para el globo y [MapLibre GL](https://maplibre.org/) para el mapa
- [Supabase](https://supabase.com), opcional, para un tablero compartido en tiempo real

## Puesta en marcha

Node.js 22.

```bash
npm install
npm run dev
```

La aplicación queda en [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run build
```

`npm test` comprueba la distancia, el orden de los pares, la distancia máxima, las exclusiones del perfil y la lectura de CSV.

### Variables de entorno

Sin variables, los datos permanecen en el `localStorage` de ese navegador. Para sincronizarlos, copiar `env.example` a `.env.local`:

```bash
cp env.example .env.local
```

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Si el proyecto de Supabase solo entrega la clave anónima anterior, usar `NEXT_PUBLIC_SUPABASE_ANON_KEY` en su lugar.

### Supabase (opcional)

1. Crear un proyecto en [Supabase](https://supabase.com).
2. En el editor SQL, ejecutar `supabase/schema.sql`. El script crea la tabla `workspace` (un único documento JSON), activa RLS, permite lectura y escritura con la clave anónima y añade la tabla a la publicación de Realtime.
3. En Project Settings → API, copiar la URL del proyecto y la publishable key (o la anon key) a `.env.local`.
4. En Vercel, definir las mismas variables en Project Settings → Environment Variables y volver a desplegar.

La clave llega al navegador. No identifica usuarios: quien tenga la URL del proyecto y la clave puede leer y escribir el tablero. No almacenar contraseñas ni documentos sensibles. La clave de la aplicación solo oculta la interfaz en el dispositivo; no protege la base de datos.

Si Supabase no responde, la aplicación sigue con la copia local e informa del fallo en Perfiles.

## Datos

La semilla de lugares está en `data/seed.json`. Se genera a partir de `data/empresas_medellin_bogota.csv` y de la caché `data/geocodes.json`:

```bash
python3 scripts/build_seed.py
python3 scripts/build_seed.py --geocode
```

Sin argumentos, el script no usa la red. `--geocode` consulta el geocodificador solo para direcciones que aún no constan como aceptadas en `data/geocodes.json`. Un lugar recibe coordenadas solo cuando hay una dirección con número y el resultado cae dentro de Colombia. El punto queda sobre la calle. Lo que no se puede ubicar permanece en Sin ubicación y se marca **por confirmar** cuando la fuente no es el sitio de la organización.

`data/opciones.csv` es la plantilla vacía de importación.

En **Perfiles → Importar CSV** se aceptan dos formatos:

1. El de la aplicación, con las columnas de `data/opciones.csv` (`persona`, `nombre`, `tipo`, `ciudad`, `direccion`, `lat`, `lng` y el resto de campos de la ficha).
2. El de investigación (`empresa`, `encaje`, `ciudad`, `direccion`, …). Esas filas entran sin coordenadas, salvo que el archivo ya incluya `lat` y `lng`.

El tablero completo se exporta e importa en JSON desde Perfiles. Sin Supabase, ese archivo es la forma de llevar los datos a otro navegador.

## Despliegue

El proyecto se despliega en Vercel.

```bash
npx vercel
```

También se puede conectar el repositorio en el panel de Vercel. No requiere configuración adicional. Las rutas `/api/geocode` y `/api/ruta` se ejecutan en el servidor: la primera consulta Nominatim y, si no hay respuesta, ArcGIS; la segunda consulta OSRM solo para distancias de hasta 450 km en línea recta.

Nominatim pide un uso moderado. La ruta de geocodificación espera cerca de un segundo entre búsquedas.

## Estructura

```text
src/app            Rutas de la interfaz y de la API
src/components     Globo, mapa, pares, lugares, perfiles y UI
src/lib            Tipos, emparejamiento, CSV y almacenamiento
data               Semilla, geocódigos y CSV de origen
scripts            Generación de data/seed.json
supabase           Esquema SQL del tablero compartido
docs/capturas      Capturas de la interfaz
tests              Pruebas de la lógica de emparejamiento
public             Iconos, texturas y service worker
```

## Aviso sobre las vacantes

Las fichas describen convocatorias públicas. No implican contacto con la organización ni una plaza confirmada. El encaje (1, 2 o 3), el stack, el enlace y las notas `[NO CONFIRMADO]` se muestran en cada lugar. El orden de los pares es por cercanía, no por calendario.
