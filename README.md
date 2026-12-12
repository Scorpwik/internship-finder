# internship-finder · Planeta

**Planeta** es el nombre de la app; el repositorio se llama `internship-finder`. Es un buscador de pasantías con un globo 3D: cruza los requisitos de dos perfiles con empresas e instituciones y muestra la distancia entre las opciones, para ver qué opciones quedan cerca unas de otras.

[![Demo en vivo](https://img.shields.io/badge/Demo-en%20vivo-2ea44f?style=for-the-badge)](https://internship-finder-woad.vercel.app) &nbsp; [internship-finder-woad.vercel.app](https://internship-finder-woad.vercel.app) (público, sin login)

<table>
  <tr>
    <td><img src="docs/capturas/mapa-escritorio.png" alt="Globo 3D con las opciones de los dos perfiles" width="420"></td>
    <td><img src="docs/capturas/oportunidades-escritorio.png" alt="Lista de lugares con filtros" width="420"></td>
    <td><img src="docs/capturas/mapa-movil.png" alt="Globo 3D en el celular" width="170"></td>
  </tr>
  <tr>
    <td align="center">Mapa: globo 3D</td>
    <td align="center">Oportunidades</td>
    <td align="center">Mapa (celular)</td>
  </tr>
</table>

<details>
<summary>Más capturas</summary>

![Inicio con los próximos pasos de cada perfil](docs/capturas/inicio-escritorio.png)

![Papeles y trámites con casillas](docs/capturas/papeles-escritorio.png)

</details>

## Autor y uso

Proyecto personal de **Joshua Lozada**. La interfaz está en español. El menú tiene seis secciones: Inicio, Mapa, Oportunidades, Ofertas, Vivienda y Papeles. Las ciudades se eligen con pastillas y quedan en la dirección de la página (`?ciudad=`). Los nombres de cada perfil se editan en Oportunidades, vista Perfiles.

## Características

- **Inicio.** Resumen y próximos pasos de cada perfil.
- **Mapa.** Globo y mapa de ciudad, con filtro de ciudad. Los arcos unen pares. Se puede trazar una línea entre dos puntos y ver la distancia y el tiempo en auto cuando OSRM responde. `/planeta` redirige aquí.
- **Oportunidades.** Lugares, pares y perfiles en una página. Filtros de perfil, país, ciudad, tipo, estado y distancia máxima. `/lugares`, `/pares` y `/perfiles` redirigen aquí.
- **Ofertas.** Avisos de APIs públicas, en grilla, con ciudad y remoto. Se marcan como nuevos si no se habían visto en ese navegador.
- **Papeles.** Acordeones por tema: PASEM, migración a Colombia, migración a Chile y práctica veterinaria. Cada frase dice si se leyó en una fuente (`[OFICIAL]`) o si falta confirmar (`[NO CONFIRMADO]`).
- **Vivienda.** Medianas y avisos con precio en moneda local, USD solo cuando la fuente lo trae, fecha de consulta y advertencias. El ordenador de parejas usa esas fichas y los avisos que se agregan. Una ficha marcada no entra en el orden.
- **Asistente.** Preguntas sobre ofertas, lugares, papeles y vivienda, con el modelo estándar `google/gemini-2.5-flash-lite` (sin la variante `fast`). Si el dato no está en la app, lo dice.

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

`data/chile/places.json` trae 133 lugares (89 del perfil de desarrollo y 44 del perfil veterinario) en Santiago, Valparaíso, Viña del Mar, Concepción, Valdivia y otras ciudades. Cada fila guarda el tipo (práctica abierta, programa, empresa sin práctica publicada, vencida u otro), el enlace, y las marcas de coordenadas aproximadas o de extranjero no confirmado. `data/housing/catalog.json` trae las fichas de arriendo de Colombia y Chile. Los precios en pesos colombianos pueden mostrar un USD aproximado citado en la fuente; los de Chile no, porque el paquete no incluye tasa de cambio.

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
