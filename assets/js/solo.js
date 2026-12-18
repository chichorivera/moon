/* MOON · solo para el botón Demo
   Transcrito del audio borrador/moog-lead.mp3 (solo de Moog tocado por la banda).
   Cada nota: [nota, inicio, duración]. Con bpm 60, un pulso = 1 segundo: los tiempos están
   en segundos, tal como se tocó, sin cuadrar a una grilla.
   - nota: C3 a C6, con "b" o "#" para alteraciones: "G4", "Bb4", "F#5"
   - si una nota empieza justo cuando termina la anterior, se ligan (legato): la nueva entra sin
     ataque, como en un Moog monofónico.
   Revisado el 2026-12-18 contra los ataques de la grabación.
   Para corregir: cambia la nota, el inicio o la duración, guarda y recarga la página.
   El comentario de cada línea es solo una ayuda: no hace falta actualizarlo. */
window.MOON_SOLO = {
  bpm: 60,
  notes: [
    ['G4', 0.0, 1.78],  // Sol4  a los 0:00.00, dura 1.78 s
    ['D5', 1.78, 3.76],  // Re5   a los 0:01.78, dura 3.76 s
    ['G4', 5.54, 0.23],  // Sol4  a los 0:05.54, dura 0.23 s
    ['C5', 5.85, 3.02],  // Do5   a los 0:05.85, dura 3.02 s
    ['D5', 8.87, 2.72],  // Re5   a los 0:08.87, dura 2.72 s
    ['Bb4', 11.59, 0.38],  // Si♭4  a los 0:11.59, dura 0.38 s
    ['A4', 11.97, 0.38],  // La4   a los 0:11.97, dura 0.38 s
    ['G4', 12.35, 5.69],  // Sol4  a los 0:12.35, dura 5.69 s
    ['A4', 18.14, 1.48],  // La4   a los 0:18.14, dura 1.48 s
    ['Bb4', 19.62, 2.74],  // Si♭4  a los 0:19.62, dura 2.74 s
    ['Bb4', 22.36, 0.95],  // Si♭4  a los 0:22.36, dura 0.95 s
    ['A4', 23.31, 0.16],  // La4   a los 0:23.31, dura 0.16 s
    ['Bb4', 23.47, 2.21],  // Si♭4  a los 0:23.47, dura 2.21 s
    ['C5', 25.68, 1.58],  // Do5   a los 0:25.68, dura 1.58 s
    ['Bb4', 27.26, 0.16],  // Si♭4  a los 0:27.26, dura 0.16 s
    ['C5', 27.42, 0.37],  // Do5   a los 0:27.42, dura 0.37 s
    ['Bb4', 27.79, 0.14],  // Si♭4  a los 0:27.79, dura 0.14 s
    ['D5', 27.93, 5.97],  // Re5   a los 0:27.93, dura 5.97 s
    ['D5', 33.9, 0.46],  // Re5   a los 0:33.90, dura 0.46 s
    ['G4', 35.61, 1.21],  // Sol4  a los 0:35.61, dura 1.21 s
    ['D5', 36.82, 2.21],  // Re5   a los 0:36.82, dura 2.21 s
    ['C5', 39.03, 2.54],  // Do5   a los 0:39.03, dura 2.54 s
    ['F5', 41.57, 0.77],  // Fa5   a los 0:41.57, dura 0.77 s
    ['F5', 42.34, 0.81],  // Fa5   a los 0:42.34, dura 0.81 s
    ['C5', 43.15, 0.3],  // Do5   a los 0:43.15, dura 0.30 s
    ['D5', 43.45, 2.91],  // Re5   a los 0:43.45, dura 2.91 s
    ['C5', 46.36, 2.66],  // Do5   a los 0:46.36, dura 2.66 s
    ['F5', 49.02, 1.27],  // Fa5   a los 0:49.02, dura 1.27 s
    ['F5', 50.29, 0.2],  // Fa5   a los 0:50.29, dura 0.20 s
    ['C5', 50.49, 0.18],  // Do5   a los 0:50.49, dura 0.18 s
    ['D5', 50.67, 3.53],  // Re5   a los 0:50.67, dura 3.53 s
    ['Bb4', 54.2, 0.4],  // Si♭4  a los 0:54.20, dura 0.40 s
    ['A4', 54.6, 0.13],  // La4   a los 0:54.60, dura 0.13 s
    ['G4', 54.73, 3.43],  // Sol4  a los 0:54.73, dura 3.43 s
    ['C5', 58.16, 2.61],  // Do5   a los 0:58.16, dura 2.61 s
    ['A4', 60.77, 0.19],  // La4   a los 1:00.77, dura 0.19 s
    ['F4', 60.96, 0.46],  // Fa4   a los 1:00.96, dura 0.46 s
    ['D4', 61.42, 5.92],  // Re4   a los 1:01.42, dura 5.92 s
    ['Bb4', 68.89, 2.28],  // Si♭4  a los 1:08.89, dura 2.28 s
    ['A4', 71.17, 0.3],  // La4   a los 1:11.17, dura 0.30 s
    ['Bb4', 71.47, 0.14],  // Si♭4  a los 1:11.47, dura 0.14 s
    ['G4', 71.61, 1.39],  // Sol4  a los 1:11.61, dura 1.39 s
    ['D4', 73.0, 1.85],  // Re4   a los 1:13.00, dura 1.85 s
    ['Bb3', 74.8, 2.53],  // Si♭3  a los 1:14.80, dura 2.53 s
    ['G4', 77.33, 8.19],  // Sol4  a los 1:17.33, dura 8.19 s
  ],
};
