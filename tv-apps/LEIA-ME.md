# Apps de TV (Samsung Tizen e LG webOS)

O mesmo player leve de `public/tv/` (ES5, roda em Chromium 47+) empacotado como app instalável.
O site também serve o player em `https://<site>/tv/` para abrir direto no navegador da TV.

Gerar os pacotes (lê o endereço e a chave pública do `.env`; nada é baixado):

    node scripts/tv/empacotar.mjs

Saída em `tv-apps/saida/` (fora do git, porque leva a chave pública):

- `sobremidia-tv-<versão>.wgt` — Samsung. **Precisa ser assinado** com o certificado Samsung no Tizen Studio
  (`tizen package -t wgt -s <perfil> -- tv-apps/saida/tizen`) antes de instalar na TV.
- `br.com.sobremidia.playertv_<versão>_all.ipk` — LG. Instala pelo modo desenvolvedor:
  `ares-install -d <tv> <arquivo.ipk>`.

Na TV: o app mostra um código de 6 dígitos; cadastre-o no painel (Telas → parear).
Botão vermelho do controle (ou F9) esquece a tela e volta ao código.
