#!/usr/bin/env bash
# F-526: versões leves das filmagens, usadas só na prévia ao vivo (o vídeo final usa o arquivo cheio).
cd "$(dirname "$0")/../../public/studio/efeitos" || exit 1
mkdir -p previa
um() { ffmpeg -v error -y -i "$1.mp4" -an -vf "scale='if(gt(iw,ih),640,-2)':'if(gt(iw,ih),-2,min(ih,960))',scale=trunc(iw/2)*2:trunc(ih/2)*2" \
  -c:v libx264 -profile:v main -pix_fmt yuv420p -bf 0 -g 5 -crf 28 -preset slow -tune fastdecode -movflags +faststart "previa/$1.mp4" || echo "FALHOU $1"; }
export -f um
ls *.mp4 | sed 's/\.mp4$//' | xargs -P 4 -I{} bash -c 'um {}'
