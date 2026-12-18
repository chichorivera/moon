# Audio del sintetizador

Mientras estos archivos no existan, la web usa un sintetizador generado en el navegador.

## Base de fondo
- `fondo.mp3`: suena en loop mientras el teclado está en pantalla. Debe ser una grabación propia de la banda.

## Notas del teclado (37 archivos, de C3 a C6)
Guárdalos en `notas/` con estos nombres (la "s" reemplaza al sostenido #):

C3 Cs3 D3 Ds3 E3 F3 Fs3 G3 Gs3 A3 As3 B3
C4 Cs4 D4 Ds4 E4 F4 Fs4 G4 Gs4 A4 As4 B4
C5 Cs5 D5 Ds5 E5 F5 Fs5 G5 Gs5 A5 As5 B5
C6

Ejemplo: `notas/Cs4.mp3` es el Do sostenido de la cuarta octava (Do central = C4).
Con que exista `notas/C4.mp3` la web pasa a usar los mp3; si falta alguna nota, esa nota la toca el sintetizador.
Recomendado: notas de 3 a 4 segundos, mono, 128 kbps, sin silencio al inicio.

## Base y pads
- `fondo.mp3`: cama del teclado (wine-glasses). Se repite sola con un cruce de 3 s entre el final y el comienzo.
- `fx1.mp3` y `fx2.mp3`: los dos pads del teclado. Un toque reproduce el audio completo y otro toque lo apaga.
  Para cambiarlos, reemplaza los archivos manteniendo el nombre.

## Notas del Moog (notas/)
Archivos `C3.mp3` … `B5.mp3` (36). Falta `C6.mp3`: esa tecla usa el sintetizador hasta que exista.
Mientras la tecla esté apretada, el sitio encadena trozos de distintos puntos del sostenido de la muestra,
con fundidos largos, así la nota no se oye en ciclo. El comienzo se recorta 12 ms y entra con un ataque
suave y un filtro que se abre, al estilo Moog.
