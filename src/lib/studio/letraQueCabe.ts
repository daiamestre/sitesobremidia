/** Tamanho da letra (px) para a linha mais comprida caber no campo: 16 quando já cabe, nunca menor que 9 (F-498). */
export const letraQueCabe = (espaco: number, texto: number) =>
  espaco <= 0 || texto <= espaco ? 16 : Math.max(9, Math.floor((160 * 0.97 * espaco) / texto) / 10);
