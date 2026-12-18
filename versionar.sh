#!/bin/sh
# Actualiza los ?v= de index.html con la fecha de modificación de cada archivo,
# para que el navegador descargue de nuevo el CSS, JS o imagen que cambiaste.
# Uso: sh versionar.sh   (antes de subir a Railway)
cd "$(dirname "$0")" || exit 1
perl -pi -e 's{((?:assets/)[^"\x27()\s?]+)\?v=\d+}{ my $f=$1; my $t=(stat $f)[9]; defined $t ? "$f?v=$t" : "$f?v=1" }ge' index.html
echo "Listo: $(grep -o '?v=[0-9]*' index.html | wc -l | tr -d ' ') archivos versionados en index.html"
