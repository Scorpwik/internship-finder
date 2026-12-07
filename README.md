# Planeta

Buscador de pasantías con un globo 3D: cruza los requisitos de dos perfiles con empresas e instituciones y muestra la distancia entre las opciones.

La interfaz está en español. Los destinos del tablero son Medellín, Bogotá y Santiago. Los nombres de cada perfil se editan en la app.

## Capturas

### Planeta

![Globo 3D con las opciones de dos perfiles](docs/capturas/planeta.png)

### Mapa de ciudad

![Mapa con los lugares geocodificados](docs/capturas/mapa.png)

### Pares

![Combinaciones ordenadas por distancia](docs/capturas/pares.png)

### Vista móvil

![Globo en la pantalla de un teléfono](docs/capturas/planeta-movil.png)

### Inicio, papeles, ofertas y vivienda

![Inicio con los próximos pasos](docs/capturas/inicio.png)

![Trámites con casillas](docs/capturas/papeles.png)

![Ofertas públicas](docs/capturas/ofertas.png)

![Vivienda y búsquedas](docs/capturas/vivienda.png)

## Características

- **Inicio.** Próximos pasos de cada perfil y el destino activo.
- **Planeta.** Globo nocturno y mapa de ciudad. Los arcos unen los pares más cercanos. Se puede trazar una línea entre dos puntos (empresa, sede, barrio o aviso propio) y ver la distancia en línea recta y el tiempo en auto cuando OSRM responde.
- **Ofertas.** Avisos de APIs públicas. Se marcan como nuevos si no se habían visto en ese navegador. Con la ciudad reconocida, el centro urbano se dibuja en el globo.
- **Pares.** Combinaciones que cumplen los requisitos de ambos perfiles, de la más cercana a la más lejana.
- **Papeles.** Listas guiadas por perfil, con avance guardado. Cada frase dice si se leyó en una fuente pública (`[OFICIAL]`) o si falta confirmar (`[NO CONFIRMADO]`).
- **Vivienda.** Enlaces a buscadores, centros de barrio aproximados y un ordenador de parejas de avisos que la persona agrega.
- **Asistente.** Preguntas sobre ofertas, lugares, papeles y vivienda. Si el dato no está en la app, lo dice.
- **Chile.** Santiago está en el selector. Empresas, clínicas y arriendos concretos de Chile entran por `data/chile/places.json` cuando existan. Hasta entonces la ficha de migración no inventa requisitos.

## Stack

- Next.js 16 (App Router) y TypeScript
- React 19
- Tailwind CSS 4 y componentes shadcn/ui
- react-globe.gl y MapLibre GL
- Supabase, opcional, para el tablero compartido
- Vercel AI SDK, con el AI Gateway, para el asistente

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

### Variables de entorno

Sin variables, los datos quedan en el `localStorage` de ese navegador. Para sincronizarlos, copiar `env.example` a `.env.local`.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` sirve si el proyecto solo entrega la clave anónima anterior.

El asistente, en Vercel, usa el token OIDC del proyecto. No hay que commitear una clave. En local es opcional:

```bash
AI_GATEWAY_API_KEY=
AI_GATEWAY_MODEL=google/gemini-2.5-flash-lite
```

Ese modelo es la tarifa estándar de Gemini 2.5 Flash Lite en el AI Gateway: admite herramientas y no es la variante de pago `fast`. Si `AI_GATEWAY_MODEL` termina en `-fast`, la ruta lo ignora y usa el id base. El razonamiento queda en `none` para no gastar tokens extra.

Si no hay clave ni token, el panel explica que el asistente no está configurado.

`CRON_SECRET`, si se define, obliga a que el cron envíe `Authorization: Bearer <valor>`.

### Supabase (opcional)

1. Crear un proyecto en [Supabase](https://supabase.com).
2. Ejecutar `supabase/schema.sql` en el editor SQL. Crea la tabla `workspace`, activa RLS y la agrega a Realtime.
3. Copiar la URL y la publishable key a `.env.local` y, en Vercel, a Environment Variables.

La clave llega al navegador. Quien la tenga puede leer el tablero. No guarda contraseñas.

## Datos

`data/seed.json` se arma con:

```bash
python3 scripts/build_seed.py
python3 scripts/build_seed.py --geocode
```

`data/geocodes.json` guarda el resultado del geocodificador. `data/opciones.csv` es la plantilla de importación. En Perfiles se importa CSV o JSON y se exporta el tablero.

`data/chile/places.json` empieza vacío. Ahí entran los lugares de Chile con la misma forma que el resto de lugares, sin datos personales nuevos.

## Ofertas y cron

`GET /api/ofertas` junta, con caché de un día:

- Get on Board (`/api/v0/search/jobs`)
- Remotive (`/api/remote-jobs?category=software-dev`)
- Ashby de Addi, Greenhouse de BTG Pactual, SmartRecruiters de Endava y Workable de Globant

Si un tablero falla o no trae avisos del filtro, los demás siguen y la respuesta lo dice. No hay claves en el repositorio.

`vercel.json` llama a `/api/cron/ofertas` una vez al día (`0 13 * * *`), dentro del límite del plan Hobby. Esa ruta vuelve a pedir las fuentes y revalida `/api/ofertas`.

## Despliegue

```bash
npx vercel
```

O conectar el repositorio en Vercel. Las rutas `/api/geocode` y `/api/ruta` corren en el servidor. La primera usa Nominatim y, si no responde, ArcGIS. La segunda pregunta a OSRM solo hasta 450 km en línea recta.

## Estructura

```text
src/app            Inicio, planeta, ofertas, papeles, vivienda y API
src/components     Interfaz
src/lib            Destinos, papeles, vivienda, ofertas y almacenamiento
data               Semilla, geocódigos y el hueco de Chile
supabase           Esquema SQL
docs/capturas      Capturas
```

## Aviso

Las fichas de papeles no son asesoría legal. Una frase sin fuente no se presenta como requisito. Los precios de arriendo solo aparecen si quien usa la app pega un aviso.
