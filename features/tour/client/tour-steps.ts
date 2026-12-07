import type { Role } from "@/shared/auth/permissions"

// Pasos del recorrido de ayuda, por página y por rol.
// Cada paso señala un elemento marcado con data-tour="…"; si no está visible (por ejemplo, el menú
// de escritorio en el teléfono) se salta. Un paso sin `target` sale centrado, como bienvenida.

export type TourPage = "inicio" | "alabanzas" | "editor" | "servicios" | "en-curso" | "proyectar"

export type TourStep = {
  target?: string
  title: string
  description: string
}

const MENU_STEP: TourStep = {
  target: "menu",
  title: "Menú",
  description: "Desde aquí te mueves entre las secciones de la app."
}

const HELP_STEP: TourStep = {
  target: "usuario",
  title: "Tour en cada página",
  description: "En cualquier página, \"Tour guiado\" en tu menú de usuario te muestra cómo usarla."
}

// Proyectar: igual para proyección y para el dirigente o el master que la abran
const PROJECTOR_STEPS: TourStep[] = [
  {
    title: "Proyectar",
    description: "La letra sale grande, blanca sobre negro y sin acordes. Pon el navegador en la pantalla del templo."
  },
  {
    target: "proyectar-seguir",
    title: "Seguir al dirigente",
    description:
      "Viene apagado: tú decides qué se proyecta. Enciéndelo si quieres que la pantalla pase sola a la alabanza del dirigente " +
      "y a las peticiones o los anuncios cuando él los abre. Tú pasas las páginas."
  },
  {
    target: "proyectar-negro",
    title: "Pantalla en negro",
    description: "Para los momentos sin letra. También con la tecla B; cualquier página nueva la vuelve a mostrar."
  },
  {
    target: "proyectar-completa",
    title: "Pantalla completa",
    description: "Solo se ve la letra. Pasa las páginas con las flechas, la barra espaciadora o un control de presentaciones."
  }
]

const LEADER_STEPS: Record<TourPage, TourStep[]> = {
  inicio: [
    {
      title: "¡Bienvenido a Chord Church!",
      description: "Te mostramos en pocos pasos cómo preparar y dirigir cada servicio."
    },
    MENU_STEP,
    {
      target: "atajos",
      title: "Atajos",
      description: "Alabanzas para el cancionero, Servicios para armar cada fecha y En curso para dirigir en vivo."
    },
    {
      target: "proximos",
      title: "Próximos servicios",
      description: "Los servicios que vienen, con sus alabanzas en orden. El primero es el siguiente en llegar."
    },
    {
      target: "tarjeta-menu",
      title: "Acciones del servicio",
      description: "Edita o elimina el servicio desde este menú."
    },
    {
      target: "abrir-en-vivo",
      title: "Abrir en vivo",
      description: "Abre el servicio en En curso para dirigirlo el día del culto."
    },
    HELP_STEP
  ],
  alabanzas: [
    {
      target: "nueva-alabanza",
      title: "Nueva alabanza",
      description: "Agrega una alabanza con su letra, acordes y tono."
    },
    {
      target: "lista-alabanzas",
      title: "Cancionero",
      description: "Las alabanzas separadas en Júbilo y Adoración, con el inicio de la letra, el tono y sus etiquetas."
    },
    {
      target: "buscar-alabanza",
      title: "Buscar",
      description: "Escribe parte del nombre de la alabanza; no importan los acentos."
    },
    {
      target: "ver-alabanza",
      title: "Vista previa",
      description: "Toca una alabanza para ver su letra con acordes como en En curso, en el tono que quieras."
    },
    {
      target: "alabanza-menu",
      title: "Editar o eliminar",
      description: "Cada alabanza tiene su menú para corregirla o quitarla."
    }
  ],
  editor: [
    {
      title: "La hoja de la alabanza",
      description: "Cada sección (Verso, Coro, Puente…) es un bloque. Escribe directo en él: los acordes van en el renglón de arriba de la letra."
    },
    {
      target: "editor-bloque",
      title: "Mueve los bloques",
      description: "Arrastra cada bloque de su barra. El número es el orden en que se toca: el de más arriba va primero."
    },
    {
      target: "editor-mover",
      title: "Cambia el orden",
      description: "También puedes subir o bajar un bloque un lugar con las flechas."
    },
    {
      target: "editor-acorde",
      title: "Acomoda los acordes",
      description: "Arrastra cada acorde de lado hasta la sílaba donde se toca. Si lo tocas sin arrastrar, escribes ahí."
    },
    {
      target: "editor-agregar",
      title: "Agrega secciones",
      description: "Crea un bloque nuevo con su sección ya escrita, listo para escribir."
    },
    {
      target: "editor-pegar",
      title: "Pega la alabanza completa",
      description: "Si ya la tienes escrita, pégala con los acordes arriba de la letra: se corta en bloques sola y los acordes en Do, Re, Mi pasan a C, D, E."
    },
    {
      target: "editor-deshacer",
      title: "Deshacer",
      description: "Si moviste o quitaste algo por error, deshazlo aquí o con Cmd+Z (Ctrl+Z en Windows)."
    },
    {
      target: "editor-vista",
      title: "Vista previa",
      description: "Mira la alabanza tal como se verá en \"En curso\" antes de guardarla."
    }
  ],
  servicios: [
    {
      target: "agregar-evento",
      title: "Nuevo servicio",
      description: "Abre un panel para elegir fecha y hora y armar el orden de júbilo, adoración y ofrenda. Las flechas cambian el orden y te avisa de las repetidas."
    },
    {
      target: "lista-servicios",
      title: "Próximos y anteriores",
      description: "En Anteriores puedes usar de nuevo un servicio pasado para no armarlo desde cero."
    },
    {
      target: "tarjeta-menu",
      title: "Acciones del servicio",
      description: "Editar, eliminar o, en los anteriores, usar de nuevo."
    }
  ],
  "en-curso": [
    {
      target: "elegir-servicio",
      title: "Servicio",
      description: "Elige qué servicio vas a dirigir."
    },
    {
      target: "lista-en-curso",
      title: "Orden de las alabanzas",
      description: "Toca cualquiera para saltar a ella. Antes de la ofrenda aparecen la oración y los anuncios, si el servicio los tiene."
    },
    {
      target: "vista-dirigente",
      title: "Vista del dirigente",
      description: "Júbilo, adoración y ofrenda con su tono en una sola pantalla; toca una alabanza para ponerla en curso. " +
        "Con Siguiente pasas a las Peticiones y luego a los Anuncios, cada uno en su pantalla. \"Ver letras\" cambia a la letra."
    },
    {
      target: "pantalla-completa",
      title: "Pantalla completa",
      description: "Para el escenario: todo en grande sobre un fondo oscuro, con varios temas de color. Pasa el mouse o toca cada botón de arriba para ver qué hace."
    },
    {
      target: "navegacion",
      title: "Avanzar",
      description: "Pasa a la siguiente página o alabanza. También puedes deslizar la letra con el dedo o usar las flechas del teclado."
    }
  ],
  proyectar: PROJECTOR_STEPS
}

const MUSICIAN_STEPS: Partial<Record<TourPage, TourStep[]>> = {
  inicio: [
    {
      title: "¡Bienvenido a Chord Church!",
      description: "Aquí ves los servicios que vienen y sigues las letras con acordes en vivo."
    },
    MENU_STEP,
    {
      target: "proximos",
      title: "Próximos servicios",
      description: "Las alabanzas de cada servicio en orden, con su tono. Toca una para ensayarla con su letra y acordes."
    },
    {
      target: "abrir-en-vivo",
      title: "En vivo",
      description: "El día del servicio, ábrelo aquí para seguir las letras y los acordes."
    },
    HELP_STEP
  ],
  alabanzas: [
    {
      target: "lista-alabanzas",
      title: "Cancionero",
      description: "Todas las alabanzas, separadas en Júbilo y Adoración, con su tono y sus etiquetas."
    },
    {
      target: "buscar-alabanza",
      title: "Buscar",
      description: "Escribe parte del nombre de la alabanza; no importan los acentos."
    },
    {
      target: "ver-alabanza",
      title: "Ensayar",
      description: "Toca una alabanza para ver su letra con acordes. Sube o baja el tono con ♭ y ♯ u oculta los acordes; solo cambia en tu pantalla."
    }
  ],
  "en-curso": [
    {
      target: "elegir-servicio",
      title: "Servicio",
      description: "Elige qué servicio vas a tocar."
    },
    {
      target: "lista-en-curso",
      title: "Orden de las alabanzas",
      description: "Toca cualquiera para saltar a ella."
    },
    {
      target: "seguir-dirigente",
      title: "Seguir al dirigente",
      description:
        "Viene apagado: tu pantalla no cambia cuando el dirigente cambia. Enciéndelo si quieres que pase sola a la alabanza " +
        "en la que va él; las páginas las pasas tú (en el teléfono está en ⋯)."
    },
    {
      target: "herramientas",
      title: "Tono y letra",
      description: "Sube o baja medio tono con ♭ y ♯, muestra u oculta los acordes y cambia el tamaño de la letra con A− y A+. Solo cambia en tu pantalla."
    },
    {
      target: "pantalla-completa",
      title: "Pantalla completa",
      description: "Para el atril: la letra ocupa toda la pantalla, con fondo oscuro. Pasa el mouse o toca cada botón de arriba para ver qué hace."
    },
    {
      target: "navegacion",
      title: "Avanzar",
      description: "Pasa a la siguiente página o alabanza. También puedes deslizar la letra con el dedo o usar las flechas del teclado."
    }
  ]
}

const PROJECTION_STEPS: Partial<Record<TourPage, TourStep[]>> = {
  proyectar: PROJECTOR_STEPS,
  inicio: [
    {
      title: "¡Bienvenido a Chord Church!",
      description: "Aquí tienes las alabanzas de cada servicio, en el orden en que se proyectan."
    },
    {
      target: "proximos",
      title: "Próximos servicios",
      description: "Cada servicio con su fecha y sus alabanzas en orden. Con \"Proyectar\" abres la letra para la pantalla del templo."
    },
    HELP_STEP
  ]
}

const PAGE_BY_PATH: Record<string, TourPage> = {
  "/dashboard": "inicio",
  "/alabanzas": "alabanzas",
  "/alabanzas/nueva": "editor",
  "/alabanzas/editar": "editor",
  "/servicios": "servicios",
  "/en-curso": "en-curso",
  "/proyectar": "proyectar"
}

// Solo las páginas principales y el editor de alabanzas tienen recorrido
export const tourPageFor = (pathname: string): TourPage | null => PAGE_BY_PATH[pathname] ?? null

// Un rol nuevo tiene que agregarse aquí (TypeScript lo pide), aunque sea con su recorrido vacío
const STEPS_BY_ROLE: Record<Role, Partial<Record<TourPage, TourStep[]>>> = {
  // Ve y hace lo mismo que el dirigente
  master: LEADER_STEPS,
  leader: LEADER_STEPS,
  musico: MUSICIAN_STEPS,
  proyeccion: PROJECTION_STEPS
}

export const tourStepsFor = (page: TourPage, role: Role): TourStep[] => STEPS_BY_ROLE[role][page] ?? []
