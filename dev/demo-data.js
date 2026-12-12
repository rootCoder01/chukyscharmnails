/**
 * dev/demo-data.js — DATOS DE PRUEBA (solo modo demo).
 *
 * Tienen la MISMA forma que usa la app del personal y que devolverá el servidor:
 *   settings  → Estudio → Ajustes (bloques, días, servicios, anticipo)
 *   artists   → Equipo (artistas activas, foto y especialidades)
 *   demoBusy  → bloques ocupados = las mismas citas de prueba de la app (sin datos de clientas)
 *   demoWaivers → códigos sin cobro de prueba (ligados a celular+correo, o independientes)
 *
 * ⚠ Esta carpeta NO se publica cuando la web use el servidor: los códigos de prueba
 *   quedarían a la vista de cualquiera. En producción los códigos solo los conoce el servidor.
 */
const DEMO_DATA = {
  // Igual que Estudio → Ajustes en la app
  settings: {
    workDays: [1, 2, 3, 4, 5, 6],            // 0 = domingo … 6 = sábado
    blocks: [                                 // cada bloque admite UNA cita por artista
      { id: 'blk1', start: '10:00', end: '13:00' },
      { id: 'blk2', start: '13:00', end: '15:00' },
      { id: 'blk3', start: '17:00', end: '20:00' }
    ],
    services: [
      { id: 's1', name: 'Gel (Semi) Permanente',   price: 380, durationMinutes: 60,  description: 'Diseño/color sobre uña natural' },
      { id: 's2', name: 'Rubber Balance',          price: 450, durationMinutes: 60,  description: 'Base protectora con acabado de gel' },
      { id: 's3', name: 'Extensión Acrílica',      price: 650, durationMinutes: 90,  description: 'Alargamiento de uña natural' },
      { id: 's4', name: 'Gel + Extensión',         price: 750, durationMinutes: 120, description: 'Combo gel sobre extensión acrílica' },
      { id: 's5', name: 'Retiro',                  price: 150, durationMinutes: 30,  description: 'Eliminación de cualquier material aplicado' },
      { id: 's6', name: 'Retiro + Servicio Nuevo', price: 450, durationMinutes: 90,  description: 'Retiro e inmediata aplicación' }
    ],
    depositAmount: 100
  },

  // Artistas activas (Equipo en la app). photoUrl: archivo de la foto en la carpeta de la web.
  artists: [
    // animation (opcional): video del frente de la card con fondo transparente.
    //   webm → Android/Chrome · mp4 (color arriba + máscara abajo) → iPhone/Safari. photoUrl es la imagen fija.
    { id: 'u1', name: 'Pamela León',   photoUrl: 'assets/img/Pamela_Leon_card.png', specialties: ['Gel semipermanente', 'Nail art', 'Diseño 3D'],
      animation: { webm: 'assets/video/Pamela_Leon.webm', mp4: 'assets/video/Pamela_Leon.mp4' } },
    { id: 'u2', name: 'Fátima García', photoUrl: 'assets/img/Fatima_Garcia.png', specialties: ['Acrílico', 'Rubber balance', 'French'] }
  ],

  // Bloques ocupados de prueba: son LAS MISMAS citas de prueba que ve la app.
  // dayOffset = días a partir de hoy (si cae en día cerrado, pasa al siguiente día abierto);
  // block = posición del bloque en el día (0 = primero). Sin datos de las clientas.
  demoBusy: [
    { artistId: 'u1', dayOffset: 0, block: 0 }, { artistId: 'u1', dayOffset: 0, block: 1 },
    { artistId: 'u1', dayOffset: 0, block: 2 }, { artistId: 'u1', dayOffset: 1, block: 1 },
    { artistId: 'u1', dayOffset: 2, block: 0 }, { artistId: 'u1', dayOffset: 2, block: 2 },
    { artistId: 'u1', dayOffset: 4, block: 0 }, { artistId: 'u1', dayOffset: 7, block: 1 },
    { artistId: 'u1', dayOffset: 9, block: 2 },
    { artistId: 'u2', dayOffset: 0, block: 0 }, { artistId: 'u2', dayOffset: 0, block: 2 },
    { artistId: 'u2', dayOffset: 1, block: 0 }, { artistId: 'u2', dayOffset: 1, block: 2 },
    { artistId: 'u2', dayOffset: 3, block: 1 }, { artistId: 'u2', dayOffset: 5, block: 0 },
    { artistId: 'u2', dayOffset: 8, block: 2 }
  ],

  // Códigos sin cobro de PRUEBA (en la nube se validan en el servidor, nunca en la página).
  // Todos son de un solo uso.
  //   binding 'client' → solo para esa clienta: deben coincidir celular Y correo.
  //   binding 'open'   → independiente: funciona sin revisar ningún dato.
  demoWaivers: [
    { code: 'CHK-AAAA', binding: 'client', clientName: 'Alejandro Osorio', email: 'alejandroyahir.72@gmail.com', phone: '55 6226 4236' },
    { code: 'CHK-7Q4M', binding: 'client', clientName: 'Mariana López',    email: 'mariana.lopez@gmail.com',     phone: '55 8765 4321' },
    { code: 'CHK-H3RT-9KWP', binding: 'open', label: 'Sorteo de Instagram' }
  ],

  // Cards de la portada que Pamela edita en la app (Estudio → Página web).
  // El orden de cada lista es el orden en la web; visible:false = guardada pero oculta.
  // En políticas, {anticipo} se cambia por el anticipo actual.
  landing: {
    services: [
      { id: 'lc-s1', title: 'GEL (SEMI) PERMANENTE', text: 'Diseño/Color en Gel sobre uñita natural. Duración de 2 a 3 semanas.', visible: true },
      { id: 'lc-s2', title: 'RUBBER BALANCE', text: 'Base protectora de alto impacto con acabado gel. Fortalece y protege la uña natural.', visible: true },
      { id: 'lc-s3', title: 'EXTENSIÓN ACRÍLICA', text: 'Técnica en la cual se alarga la uñita natural. Duración de 3 a 4 semanas.', visible: true },
      { id: 'lc-s4', title: 'RETIRO', text: 'Proceso de eliminación de cualquier material aplicado en las uñitas de forma segura.', visible: true }
    ],
    policies: [
      { id: 'lc-p1', title: 'Cancelaciones', text: 'Cancela o reprograma hasta 24 horas antes sin penalización. Con menos de 24 hrs el anticipo no es reembolsable — ese tiempo estaba reservado solo para ti.', visible: true },
      { id: 'lc-p2', title: 'Anticipos', text: 'El anticipo de {anticipo} confirma tu cita. Sin él el espacio sigue disponible para otras clientas. Se descuenta del total el día del servicio.', visible: true },
      { id: 'lc-p3', title: 'Puntualidad', text: 'Tolerancia máxima de 15 minutos. Pasado ese tiempo la cita puede cancelarse sin reembolso. Si llegas tarde el diseño podría simplificarse para no afectar la siguiente cita.', visible: true }
    ]
  }
};

export default DEMO_DATA;
