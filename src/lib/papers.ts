export type ClaimBadge = "oficial" | "no-confirmado"

export interface Claim {
  text: string
  badge: ClaimBadge
  sourceLabel: string
  sourceUrl?: string
  verified: string
}

export interface CheckStep {
  id: string
  title: string
  detail: string
  claims: Claim[]
}

export interface PaperRoute {
  id: string
  audience: "perfil-a" | "perfil-b" | "ambos" | "chile"
  title: string
  summary: string
  highlight?: boolean
  steps: CheckStep[]
}

const PASEM = "https://estudusfqedu.sharepoint.com/sites/PASEM"
const DECRETO = "https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=272856"
const R5488 = "https://cancilleria.gov.co/sites/default/files/Normograma/docs/resolucion_minrelaciones_5488_2022.htm"
const R5477 = "https://cancilleria.gov.co/normograma/compilacion/docs/resolucion_minrelaciones_5477_2022.htm"
const CES = "https://www.ces.edu.co/internacional/soy-estudiante-externo/"
const UNAL = "https://dre.unal.edu.co/index.php/movilidad/movilidad-entrante"
const MIGRACION = "https://www.migracioncolombia.gov.co/"
const CHILE = "https://tramites.extranjeria.gob.cl/"
const D6 = "2026-12-06"
const D7 = "2026-12-07"

function oficial(text: string, sourceLabel: string, sourceUrl: string, verified = D7): Claim {
  return { text, badge: "oficial", sourceLabel, sourceUrl, verified }
}

function abierto(text: string, sourceLabel: string, sourceUrl?: string): Claim {
  return { text, badge: "no-confirmado", sourceLabel, sourceUrl, verified: D7 }
}

export const PAPERS: PaperRoute[] = [
  {
    id: "reglas",
    audience: "perfil-a",
    title: "Reglas generales del PASEM",
    summary: "Lo que el sitio de PASEM pide para que las horas cuenten, sea cual sea la ruta.",
    steps: [
      {
        id: "pasem-horas",
        title: "Juntar 240 horas, en máximo 2 organizaciones",
        detail: "Cada organización debe sumar al menos 40 horas. Las funciones tienen que ser de la carrera. Vale en Ecuador o en el extranjero.",
        claims: [oficial("Mínimo 240 horas, máximo 2 organizaciones, mínimo 40 horas en cada una, en Ecuador o en el extranjero. Horas válidas desde 6.º semestre o con 75 créditos aprobados.", "Documentos del sitio PASEM", PASEM, D6)],
      },
      {
        id: "pasem-pdf",
        title: "Subir un solo PDF al workflow",
        detail: "El registro va por ProcessMaker. La evidencia es un único archivo PDF. Si la empresa no está en el listado, hay que pedir que la registren.",
        claims: [oficial("Evidencia siempre en PDF, un solo archivo. Si la empresa no está en el listado se pide registrarla (cerca de 24 horas hábiles).", "Documentos del sitio PASEM", PASEM, D6)],
      },
      {
        id: "pasem-respaldo",
        title: "Guardar copias antes de graduarse",
        detail: "La universidad no vuelve a entregar esos documentos después de la graduación.",
        claims: [oficial("La universidad no entrega documentos tras graduarse: guardar respaldos.", "Documentos del sitio PASEM", PASEM, D6)],
      },
    ],
  },
  {
    id: "internacional",
    audience: "perfil-a",
    title: "Internacional independiente",
    summary: "Es la ruta pensada para una práctica en Colombia u otro país, por cuenta del estudiante. Hay que preaprobar antes de empezar.",
    highlight: true,
    steps: [
      {
        id: "preaprobacion",
        title: "Preaprobación firmada por el coordinador de carrera, antes de empezar",
        detail: "El formulario pide empresa, cargo, horas, fechas y la descripción del proyecto y de las funciones. Lo firma el coordinador o la coordinadora de carrera.",
        claims: [oficial("Antes de empezar: formulario de preaprobación firmado por el coordinador o la coordinadora de carrera (empresa, cargo, horas, fechas, descripción y funciones).", "Formulario de preaprobación PASEM, sitio PASEM", PASEM, D6)],
      },
      {
        id: "paquete-pdf",
        title: "Armar un solo PDF: preaprobación, horas y carta",
        detail: "Entran la preaprobación, el formulario de registro de horas (inglés o español, según el país) y el certificado laboral o la carta de aceptación.",
        claims: [oficial("Requisitos: preaprobación + formulario de registro de horas (EN/ES) + certificado laboral o carta de aceptación, en un solo PDF. Revisión de 24 a 48 horas hábiles.", "Ruta internacional independiente, sitio PASEM", PASEM, D6)],
      },
      {
        id: "supervisor-firma",
        title: "Pedir al supervisor que llene y firme el certificado de horas",
        detail: "Lo llena quien supervisa: tipo de organización, funciones, fechas, horas, evaluación de siete competencias y una recomendación. Firma electrónica, o sello y firma.",
        claims: [oficial("El supervisor completa el certificado: tipo de empresa (incluye INTERNACIONAL), responsable, funciones, fechas, horas, evaluación y firma.", "Formulario de registro de horas EN/ES, sitio PASEM", PASEM, D6)],
      },
      {
        id: "clase",
        title: "Bajar el certificado del sistema y subirlo a la clase",
        detail: "Después de la aprobación llega un correo. Se descarga el certificado y se sube a la clase de PASEM.",
        claims: [oficial("Tras la aprobación se descarga el certificado del sistema y se sube a la clase de PASEM.", "Pasos de registro, sitio PASEM", PASEM, D6)],
      },
    ],
  },
  {
    id: "nacional",
    audience: "perfil-a",
    title: "Nacional, fuera de la USFQ",
    summary: "Práctica en una organización en Ecuador. El convenio con la USFQ se pide solo para empresas nacionales.",
    steps: [
      {
        id: "nacional-flujo",
        title: "Registrar horas, datos de quien dirige y fechas",
        detail: "La persona que dirige aprueba. Luego se descarga el certificado.",
        claims: [oficial("Ruta nacional fuera de la USFQ: workflow, datos de quien dirige, fechas y horas; esa persona aprueba; se obtiene el certificado.", "Sitio PASEM", PASEM, D6)],
      },
      {
        id: "convenio",
        title: "Revisar si hace falta convenio",
        detail: "El sitio dice que solo firman convenios con empresas nacionales. Si no hay convenio, se llena la solicitud y las horas igual pueden valer. Si la organización está en Colombia, confirma por escrito con Contacto Empresarial: el formulario público limita los convenios a organizaciones nacionales.",
        claims: [
          oficial("Convenio requerido solo para empresas nacionales. Si no hay convenio se llena la solicitud y las horas valen igual.", "Sitio PASEM", PASEM, D6),
          abierto("No está confirmado que la USFQ firme un convenio con una empresa en Colombia. Hay que preguntarlo por escrito a contactoempresarial@usfq.edu.ec.", "Cruce entre el sitio PASEM y el formulario de convenios", "https://forms.gle/5ubDQH3GC6Rvxpwr8"),
        ],
      },
    ],
  },
  {
    id: "remoto",
    audience: "perfil-a",
    title: "Trabajo fijo o remoto",
    summary: "Si la práctica es un trabajo ya existente o es remota.",
    steps: [
      {
        id: "remoto-docs",
        title: "Formulario de horas y certificado membretado",
        detail: "El certificado debe traer nombres, cédula, cargo, fecha de inicio y funciones. La fecha de fin es la fecha en que emiten el certificado.",
        claims: [oficial("Trabajo fijo o remoto: formulario de horas más certificado laboral membretado (nombres, cédula, cargo, fecha de inicio, funciones). La fecha de fin es la de emisión del certificado.", "Sitio PASEM", PASEM, D6)],
      },
    ],
  },
  {
    id: "programas",
    audience: "perfil-a",
    title: "Programas USFQ y GAIAS",
    summary: "Rutas que ya pasan por un programa de la universidad, no por una empresa que el estudiante consigue solo.",
    steps: [
      {
        id: "programas-usfq",
        title: "Global Internship: carta de aceptación y certificado",
        detail: "El sitio nombra IAESTE, Absolute Internship y Capital Placement. Se sube la carta de aceptación y el certificado o el formulario, en un solo PDF.",
        claims: [oficial("Programas USFQ (IAESTE, Absolute Internship, Capital Placement): carta de aceptación más certificado o formulario.", "Sitio PASEM", PASEM, D6)],
      },
      {
        id: "gaias",
        title: "GAIAS Europa: certificado del programa y formulario",
        detail: "No aplica a CHAT, Veterinaria ni Odontología. Se elige la organización «horas aprobadas GAIAS EUROPA».",
        claims: [oficial("Programa GAIAS Europa: certificado GAIAS más formulario. No aplica a CHAT, Veterinaria ni Odontología.", "Sitio PASEM", PASEM, D6)],
      },
    ],
  },
  {
    id: "dentro",
    audience: "perfil-a",
    title: "Dentro de la USFQ",
    summary: "Horas hechas en la propia universidad. No es la ruta de Colombia, pero conviene tenerla a la vista.",
    steps: [
      {
        id: "dentro-tipos",
        title: "Elegir el tipo y cumplir el requisito de RR. HH. o Decanato",
        detail: "Pasantía remunerada: 240 horas, desde 6.º semestre, por Recursos Humanos. Práctica no remunerada: 120 horas y GPA mínimo 3,50, con carta. Ayudante de investigación: 240 horas, GPA mínimo 3,20, por Decanato.",
        claims: [oficial("Dentro de la USFQ: pasantía remunerada 240 h (RR. HH., 6.º semestre); práctica no remunerada 120 h (GPA ≥ 3,50 y carta); ayudante de investigación 240 h (GPA ≥ 3,20, Decanato).", "Requisitos dentro de la USFQ, sitio PASEM", PASEM, D6)],
      },
    ],
  },
  {
    id: "viaje-co",
    audience: "ambos",
    title: "Viaje Ecuador → Colombia",
    summary: "Información leída en normas públicas. No es asesoría legal ni migratoria. Confirma con Cancillería y Migración Colombia antes de comprar pasajes.",
    steps: [
      {
        id: "exencion",
        title: "Revisar si la entrada corta y sin pago cabe en la exención de visa",
        detail: "Ecuador está en la lista de pasaportes que pueden entrar sin visa para una estancia corta, si la actividad no genera pagos por servicios, salario o sueldo en Colombia. Corta estancia: menos de 90 días, extensible hasta 180 en los casos que diga la norma. El permiso concreto lo otorga Migración Colombia.",
        claims: [oficial("Artículo 3 de la Resolución 5488 de 2022: los pasaportes de los Estados listados (incluye Ecuador) pueden ingresar, permanecer y salir sin visa para tránsito o corta estancia, siempre que no generen pagos por servicios, salario o sueldo en Colombia. Corta estancia: menos de 90 días, extensible hasta 180. Migración Colombia otorga el permiso que corresponda.", "Resolución 5488 de 2022, Cancillería", R5488)],
      },
      {
        id: "permiso",
        title: "Entender el Permiso de Ingreso frente a la visa",
        detail: "La Resolución 5477 dice que la autorización para entrar y permanecer se expresa con un Permiso de Ingreso o con una visa. En esta lectura no aparece la sigla PIP. No confirmé una dirección vigente de Check-MIG: las URLs que probé el 7 de diciembre de 2026 respondieron 404. El sitio de Migración Colombia sí abrió.",
        claims: [
          oficial("La autorización de ingreso y permanencia se expresa mediante un Permiso de Ingreso o mediante una visa. Para estancias cortas y no remuneradas, Migración Colombia puede autorizar el ingreso con el permiso que corresponda.", "Resolución 5477 de 2022, Cancillería", R5477),
          abierto("No confirmé la sigla PIP ni una URL vigente de Check-MIG el 7 de diciembre de 2026. Usa el sitio institucional de Migración Colombia.", "Prueba de enlaces", MIGRACION),
        ],
      },
      {
        id: "visa-v",
        title: "Si la práctica es remunerada o pasa de 180 días, mirar la visa V",
        detail: "La visa V Estudiante cubre prácticas estudiantiles. Quien tenga pasaporte de un país exento no la tramita si se queda 180 días o menos. Si hay práctica, remunerada o no, piden comunicación de la institución que la avale y una póliza de salud con cobertura en Colombia. La visa V Práctica laboral pide contrato de aprendizaje o pasantía firmado por la persona jurídica en Colombia y una carta del representante legal que se haga cargo de la seguridad social y de la salida del país. Dura hasta un año. Cuál de las dos corresponde a un caso concreto no lo decide esta app.",
        claims: [
          oficial("Artículo 36, visa V Estudiante: incluye prácticas estudiantiles. Pasaportes exentos no tramitan esta visa si la permanencia no pasa de 180 días. Para prácticas, remuneradas o no: comunicación de la institución que avale y señale la duración, y póliza de salud con cobertura en Colombia.", "Resolución 5477 de 2022, art. 36", R5477),
          oficial("Artículo 53, visa V Práctica laboral: contrato de aprendizaje o pasantía laboral suscrito por la persona jurídica en Colombia, y carta del representante legal que se responsabiliza de la seguridad social y de la salida del país. Vigencia hasta un año.", "Resolución 5477 de 2022, art. 53", R5477),
        ],
      },
      {
        id: "decreto",
        title: "Leer qué pide Colombia para una práctica de una persona extranjera",
        detail: "El Decreto 223 de 2026 pide situación migratoria que permita la actividad; matrícula activa en una institución educativa de Colombia o, si no la hay, un convenio entre la universidad del exterior y el lugar de la práctica; y formalizar por contrato de aprendizaje o vinculación formativa. La empresa reporta el contrato en el RUTEC. La vinculación formativa no es una relación de trabajo. El auxilio de práctica, si se pacta, no es salario. En vinculación formativa hay que tener afiliación a riesgos laborales. Quién paga esa afiliación en un caso concreto hay que leerlo en el convenio: el decreto remite a otra norma y no lo resumí aquí.",
        claims: [
          oficial("Artículo 2.2.6.3.1.13: situación migratoria que permita la actividad; matrícula en una institución nacional o, si no existe, convenio entre la institución del exterior y el escenario de práctica; formalizar por contrato de aprendizaje o vinculación formativa.", "Decreto 223 de 2026, Función Pública", DECRETO),
          oficial("Artículo 2.2.6.3.1.14, parágrafo 1: la empresa reporta el contrato de aprendizaje o la vinculación formativa de estudiantes extranjeros en el RUTEC. La vinculación formativa no constituye relación de trabajo.", "Decreto 223 de 2026", DECRETO),
          oficial("Artículo 2.2.6.3.2.8: el auxilio de práctica, si se pacta, no es salario. Artículo 2.2.6.3.2.9: en vinculación formativa el estudiante debe contar con afiliación y cotización a riesgos laborales.", "Decreto 223 de 2026", DECRETO),
        ],
      },
    ],
  },
  {
    id: "ces",
    audience: "perfil-b",
    title: "Universidad CES (Medellín)",
    summary: "La página vigente de estudiante externo describe un intercambio académico, no una lista de vacunas ni un precio de rotación. Eso último no lo confirmé en la página actual.",
    steps: [
      {
        id: "ces-plazo",
        title: "Escribir a movilidad con un semestre de anticipación",
        detail: "Primer semestre del año: contactar en junio del año anterior. Segundo semestre: en diciembre del año anterior. El contacto publicado es movilidadacademica@ces.edu.co.",
        claims: [oficial("Hay que hacer el trámite con un semestre de anticipación. Primer semestre: contactar en junio del año anterior. Segundo semestre: en diciembre. Contacto: movilidadacademica@ces.edu.co.", "Soy estudiante externo, Universidad CES", CES)],
      },
      {
        id: "ces-pasos",
        title: "Formulario IncluCES, pasaporte y permisos migratorios",
        detail: "La página pide asesoría, el formulario en línea de IncluCES, renovar el pasaporte si hace falta y, si la persona es extranjera, tramitar los permisos migratorios. No publica en esa página la lista de documentos de una rotación veterinaria ni un valor.",
        claims: [
          oficial("Pasos publicados: asesoría, formulario en IncluCES, pasaporte y, para estudiante extranjero, permisos migratorios. Durante la estancia piden certificado de intercambio y notas.", "Soy estudiante externo, Universidad CES", CES),
          abierto("No encontré en la página actual de estudiante externo los requisitos de una rotación veterinaria (duración, vacunas o costo). Una guía antigua de terceros no se usa aquí como fuente.", "Página CES revisada el 2026-12-07", CES),
        ],
      },
    ],
  },
  {
    id: "unal",
    audience: "perfil-b",
    title: "Universidad Nacional de Colombia",
    summary: "Movilidad entrante, leída en la página de la Dirección de Relaciones Exteriores el 7 de diciembre de 2026. Incluye prácticas y pasantías entre las actividades posibles.",
    steps: [
      {
        id: "unal-requisitos",
        title: "Cumplir los seis requisitos que publica la UNAL",
        detail: "Ser estudiante de una institución reconocida en el país de origen; registrar la solicitud con documentos completos; que la institución de origen presente formalmente; asumir desplazamiento y sostenimiento; español B1 si la lengua materna no es el español; y una carta de invitación de un tutor UNAL.",
        claims: [oficial("La página de movilidad entrante lista esos seis requisitos, incluida la carta de invitación de un tutor y, si la lengua materna no es español, nivel B1.", "Movilidad entrante, DRE UNAL", UNAL)],
      },
      {
        id: "unal-docs",
        title: "Reunir los documentos que la misma página nombra",
        detail: "Carta de presentación de la universidad de origen, carta de motivación, certificado de notas, invitación del tutor y copia del pasaporte si la nacionalidad no es colombiana. La página sigue con más documentos: ábrelos ahí y no des por cerrada la lista.",
        claims: [oficial("Documentos leídos en la página: carta de presentación, carta de motivación, certificado de notas, invitación del tutor y copia del pasaporte para quien no es colombiano.", "Movilidad entrante, DRE UNAL", UNAL)],
      },
      {
        id: "unal-vet",
        title: "Confirmar con la Facultad de Medicina Veterinaria",
        detail: "La página de movilidad habla de prácticas y pasantías en general, y de rotación médica para estudiantes de medicina. No leí en esa página un instructivo propio de la clínica veterinaria de Bogotá. Hay que preguntarlo a la facultad.",
        claims: [abierto("No confirmé en la página de movilidad entrante un trámite distinto para la Facultad de Medicina Veterinaria y Zootecnia.", "Movilidad entrante, DRE UNAL", UNAL)],
      },
    ],
  },
  {
    id: "general",
    audience: "ambos",
    title: "Pasaporte, seguro, dinero y vivienda",
    summary: "Estas casillas las llena quien viaja. La app no trae precios ni teléfonos inventados.",
    steps: [
      {
        id: "pasaporte",
        title: "Pasaporte vigente de las dos personas",
        detail: "Anota la fecha de vencimiento en el calendario de esta sección. No hay un mínimo de vigencia que haya confirmado en las normas leídas hoy, salvo lo que pida la visa si hace falta tramitarla.",
        claims: [abierto("No extraje de las normas leídas un número mínimo de meses de vigencia del pasaporte para la exención de corta estancia.", "Lectura del 2026-12-07")],
      },
      {
        id: "seguro",
        title: "Seguro de salud que cubra el tiempo en el país",
        detail: "La visa V Estudiante, si se tramita, pide póliza de salud con cobertura en Colombia. Anota la aseguradora y el costo en los campos de dinero: el monto lo pones tú.",
        claims: [oficial("Si se tramita la visa V Estudiante para una práctica, uno de los requisitos es una póliza de salud con cobertura en el territorio nacional.", "Resolución 5477 de 2022, art. 36", R5477)],
      },
      {
        id: "dinero",
        title: "Anotar pasajes, arriendo y comida",
        detail: "Los campos de abajo empiezan vacíos a propósito. No hay una tarifa oficial cargada en la app.",
        claims: [],
      },
    ],
  },
  {
    id: "chile",
    audience: "chile",
    title: "Chile",
    summary: "El destino ya está en la app. El detalle de empresas, clínicas, arriendos y trámites de Chile llega en un paquete aparte. Hasta entonces no hay una lista de requisitos migratorios.",
    steps: [
      {
        id: "chile-portal",
        title: "Abrir el portal oficial de extranjería de Chile",
        detail: "El 7 de diciembre de 2026 respondió el portal de trámites. No leí ahí los requisitos para una práctica de una persona ecuatoriana, así que no los repito.",
        claims: [
          oficial("El portal de trámites de extranjería de Chile respondió el 7 de diciembre de 2026. Sirve como entrada pública.", "Servicio Nacional de Migraciones, trámites", CHILE),
          abierto("Los requisitos de visa o permiso para una práctica en Chile no están cargados. No uses esta pantalla como lista migratoria de Chile.", "Paquete de Chile aún no integrado"),
        ],
      },
    ],
  },
]

export const GLOSSARY: { term: string; plain: string }[] = [
  { term: "PASEM", plain: "La práctica preprofesional de la USFQ. En los documentos del sitio son 240 horas como mínimo para graduarse." },
  { term: "Convenio", plain: "Acuerdo entre la universidad y la organización que recibe la práctica. En la USFQ, el sitio dice que el convenio se firma con organizaciones nacionales. Para una empresa en Colombia está sin confirmar." },
  { term: "Preaprobación", plain: "El visto bueno del coordinador de carrera antes de empezar una práctica internacional independiente." },
  { term: "Visa V", plain: "Tipo de visa de la Resolución 5477 de 2022. Hay una de estudiante (incluye prácticas) y otra de práctica laboral. No son lo mismo." },
  { term: "Permiso de Ingreso", plain: "La Resolución 5477 lo nombra así: la forma en que Migración Colombia puede autorizar una entrada sin visa. En esta lectura no aparece la sigla PIP." },
  { term: "Vinculación formativa", plain: "Una forma de formalizar la práctica en Colombia. El Decreto 223 de 2026 dice que no es una relación de trabajo. El auxilio, si se pacta, no es salario." },
  { term: "Contrato de aprendizaje", plain: "La otra forma de formalizar la práctica en ese decreto. Es distinta de la vinculación formativa." },
  { term: "RUTEC", plain: "Registro de trabajadores extranjeros del Ministerio del Trabajo. La empresa reporta ahí el contrato de una persona extranjera." },
  { term: "ARL", plain: "Aseguradora de riesgos laborales. En vinculación formativa el decreto exige afiliación. Quién la paga se define en el convenio, no en esta app." },
  { term: "Perfil A y Perfil B", plain: "Las dos personas del tablero. Perfil A es quien hace la práctica de desarrollo. Perfil B es quien hace la práctica veterinaria. Los nombres se pueden cambiar en Perfiles." },
]

export function paperProgress(checks: Record<string, boolean>, audience?: PaperRoute["audience"]): { done: number; total: number } {
  const steps = PAPERS.filter((route) => !audience || route.audience === audience).flatMap((route) => route.steps)
  const done = steps.filter((step) => checks[step.id]).length
  return { done, total: steps.length }
}

export function findSteps(query: string): { route: string; step: CheckStep }[] {
  const needle = query.trim().toLowerCase()
  if (needle.length < 2) return []
  return PAPERS.flatMap((route) =>
    route.steps
      .filter((step) => `${step.title} ${step.detail} ${route.title}`.toLowerCase().includes(needle))
      .map((step) => ({ route: route.title, step })),
  ).slice(0, 8)
}
