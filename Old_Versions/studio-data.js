/* ═══════════════════════════════════════════════════════════════
   Chucky's Charm Studio — datos del estudio para la web de reservas
   ─────────────────────────────────────────────────────────────────
   La página ya NO tiene estos datos escritos dentro del HTML: los lee de aquí.

   ▸ CCS_CONFIG.apiUrl
       ''  (vacío)  → MODO DEMO: usa CCS_DEMO_DATA de este archivo.
       'https://…'  → MODO NUBE: lee todo del servidor (los mismos datos que
                      Pamela edita en la app del personal → Estudio → Ajustes).

   ▸ CCS_DEMO_DATA tiene la MISMA forma que usa la app del personal
     (StudioSettings, artistas, bloques ocupados), así el cambio a la nube
     no obliga a tocar la página.

   Contrato del servidor (endpoints públicos, sin datos de clientas):
     GET  /public/studio                          → { settings, artists }
     GET  /public/availability?artistId=&from=&to= → { busy: [{ date:'YYYY-MM-DD', blockId }] }
     POST /public/payment-waivers/validate         { code, email, phone } → { valid, reason?, clientName? }
     POST /public/bookings                         { … , waiverCode? }    → { folio }
   ═══════════════════════════════════════════════════════════════ */

window.CCS_CONFIG = {
  apiUrl: '' // ej. 'https://api.chuckyscharm.mx' cuando exista el servidor
};

window.CCS_DEMO_DATA = {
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
    { id: 'u1', name: 'Pamela León',   photoUrl: 'Pamela_Leon.jpeg',  specialties: ['Gel semipermanente', 'Nail art', 'Diseño 3D'] },
    { id: 'u2', name: 'Fátima García', photoUrl: 'Fatima_Garcia.png', specialties: ['Acrílico', 'Rubber balance', 'French'] }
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
  // Un solo uso; solo para la clienta registrada (mismo correo o mismo celular).
  demoWaivers: [
    { code: 'CHK-AAAA', clientName: 'Alejandro Osorio', email: 'alejandroyahir.72@gmail.com', phone: '55 6226 4236' },
    { code: 'CHK-7Q4M', clientName: 'Mariana López', email: 'mariana.lopez@gmail.com', phone: '55 8765 4321' },
    { code: 'CHK-H3RT', clientName: 'Lucía Herrera', email: '',                        phone: '55 3344 5566' }
  ]
};
