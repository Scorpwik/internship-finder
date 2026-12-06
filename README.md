# Planeta

Joshua y Tifa usan esta app para ver, en el verano de 2027, dónde puede hacer cada quien la práctica y qué tan cerca quedan esos lugares.

Joshua estudia Diseño de Medios Interactivos en la USFQ (Quito) y busca desarrollo web y de apps, no diseño gráfico, en una pasantía PASEM de mayo a agosto de 2027. Tifa estudia medicina veterinaria y necesita 8 semanas (o dos de 4) bajo un veterinario, de preferencia en un hospital universitario. Sus referencias confirmadas son el CVZ de la Universidad CES, en Envigado, y la clínica de la Universidad Nacional en Bogotá.

La interfaz está en español. En el teléfono se puede instalar como aplicación.

## Correrla

Hace falta Node 22.

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run build
```

`npm test` comprueba la distancia, el orden de los pares, el filtro de diseño gráfico y la lectura de CSV.

## Cómo se usa

- **Planeta.** Un globo de noche con los lugares de Joshua en cian y los de Tifa en coral. Los arcos unen los pares más cercanos. Acercar el globo baja al mapa de la ciudad (o usa el botón Mapa). Alejar el mapa vuelve al planeta.
- **Pares.** Combinaciones que cumplen los requisitos de los dos, de la más cercana a la más lejana. La distancia es en línea recta. El tiempo en carro viene de OSRM y el de vuelo es una estimación: ninguno es un itinerario.
- **Lugares.** Alta, edición y borrado. Lo que no tiene coordenadas está en **Sin ubicación** y no aparece en el globo.
- **Perfiles.** Campo, tipo de práctica, duración, fechas, ciudades, modalidad, pago, idioma, distancia máxima y notas. Arriba a la derecha se elige quién está usando el teléfono. Una clave compartida es opcional y solo tapa la pantalla.

Los filtros de encaje, Next.js, diseño y convocatorias cerradas viven en el planeta, en pares y en lugares.

## De dónde salen los lugares

La semilla está en `data/seed.json`. Se arma con:

```bash
python3 scripts/build_seed.py
python3 scripts/build_seed.py --geocode
```

`data/empresas_medellin_bogota.csv` es la lista investigada el 6 de diciembre de 2026 (100 empresas). El script le suma Holcim ABS y las oficinas oficiales de Accenture en Medellín y Bogotá, que venían de la investigación anterior, y las dos clínicas de Tifa.

Solo se pone un punto si hay una dirección con número y el geocodificador la acepta dentro de Colombia. El punto cae sobre la calle, no sobre el techo, salvo las dos clínicas: esas coordenadas están confirmadas (CVZ `6.14496, -75.56156` y la clínica de la UNAL `4.6387, -74.0852`). Lo demás que no se pudo ubicar queda en Sin ubicación, marcado **por confirmar** cuando la fuente no es la página de la empresa.

`data/geocodes.json` guarda el resultado del geocodificador para no volver a pedirlo. `data/opciones.csv` es la plantilla vacía para importar.

En **Perfiles → Importar CSV** sirven dos formatos:

1. El de la app, con columnas `persona,nombre,tipo,ciudad,direccion,lat,lng,web,enlace_empleo,etiqueta_empleo,modalidad,pago,idiomas,duracion_semanas_min,duracion_semanas_max,fecha_limite,estado,encaje,stack,requisitos,notas,confianza_ubicacion,especie,hospital_universitario`.
2. El de la investigación (`empresa`, `encaje`, `ciudad`, `direccion`, …). Esas filas entran sin coordenadas, salvo que el CSV ya traiga `lat` y `lng`.

También se puede exportar e importar todo el tablero en JSON.

## Dónde se guardan los datos

Sin variables de entorno, todo queda en `localStorage` de ese navegador. Para pasarlo al otro teléfono: **Perfiles → Exportar JSON** y luego importarlo.

Si existen `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `NEXT_PUBLIC_SUPABASE_ANON_KEY`), la app usa Supabase y escucha cambios en vivo. Copia `env.example` a `.env.local`.

### Conectar Supabase

1. Crea un proyecto en [Supabase](https://supabase.com).
2. En el SQL editor, corre `supabase/schema.sql`. Crea la tabla `workspace` (un solo JSON), activa RLS y deja que la clave anónima lea y escriba esa tabla. También la agrega a la publicación de Realtime.
3. En Project Settings → API copia la URL y la publishable key (o la anon key).
4. En local:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://TU_PROYECTO.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=tu_clave
   ```

5. En Vercel, las mismas variables en Project Settings → Environment Variables, y vuelve a desplegar.

Esa clave viaja al navegador. No es una cuenta de usuario: quien tenga la URL del proyecto y la clave puede leer el tablero. No guardes contraseñas ni documentos sensibles. La clave compartida de la app solo evita que alguien que abra el teléfono vea la pantalla; no protege la base.

Si Supabase falla, la app sigue con la copia local y lo dice en Perfiles.

## Publicar en Vercel

El proyecto es Next.js (App Router).

```bash
npx vercel
```

O conecta el repositorio en el tablero de Vercel y despliega. No hace falta configuración extra. Las rutas `/api/geocode` y `/api/ruta` corren en el servidor: la primera prueba Nominatim y, si no responde, ArcGIS; la segunda pregunta a OSRM solo para distancias de hasta 450 km en línea recta.

Nominatim pide un uso moderado. La ruta de geocodificación espera cerca de un segundo entre búsquedas.

## Instalarla en el teléfono

Hay `manifest` y un service worker en la raíz. En Chrome o Safari: compartir o el menú del navegador → **Añadir a la pantalla de inicio** / **Instalar aplicación**. El icono es el planeta con los dos puntos, cian y coral.

## Aviso sobre las vacantes

Nadie fue contactado. Casi todas las prácticas en Colombia piden aval de la universidad, y que acepten a un estudiante extranjero o una práctica más corta que un contrato de aprendizaje está **por confirmar**. El encaje (1, 2 o 3), el stack, el enlace de empleo y las notas `[NO CONFIRMADO]` se ven en cada lugar. El orden de los pares es por cercanía, no por calendario: las fechas de mayo a agosto de 2027 casi nunca están publicadas.
