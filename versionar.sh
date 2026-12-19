#!/bin/sh
# Actualiza los ?v= de las páginas (index.html, fiestas-privadas.html…) con la fecha
# de modificación de cada archivo, para que el navegador descargue de nuevo el CSS,
# JS o imagen que cambiaste.
# Uso: sh versionar.sh   (antes de subir a GitHub/Railway)
cd "$(dirname "$0")" || exit 1
for page in *.html; do
  perl -pi -e 's{((?:assets/)[^"\x27()\s?]+)\?v=\d+}{ my $f=$1; my $t=(stat $f)[9]; defined $t ? "$f?v=$t" : "$f?v=1" }ge' "$page"
  echo "Listo: $(grep -o '?v=[0-9]*' "$page" | wc -l | tr -d ' ') archivos versionados en $page"
done
