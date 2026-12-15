/**
 * handle-password-reset — DESATIVADA (F-422).
 * O fluxo antigo dependia da tabela password_reset_tokens, que não existe; respondia 500 só quando o
 * e-mail tinha conta, o que deixava descobrir quem é cliente. A recuperação de senha do site usa o
 * Supabase Auth (resetPasswordForEmail). Esta função agora responde sempre igual e não faz nada.
 */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve((req: Request): Response => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  return new Response(
    JSON.stringify({ ok: true, message: "Se o e-mail existir, você receberá instruções." }),
    { status: 200, headers: { ...CORS, "Content-Type": "application/json" } },
  );
});
