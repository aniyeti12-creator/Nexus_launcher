const sb = window.nexusSupabase;

export async function checkMessageSafety(content) {
  const clean = String(content || "").trim();
  if (!clean) {
    return { allowed: false, reason: "No puedes mandar un mensaje vacío." };
  }

  const { data: sessionData } = await sb.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) {
    return { allowed: false, reason: "Tienes que tener sesión iniciada." };
  }

  const { data, error } = await sb.functions.invoke("moderate-message", {
    body: { content: clean },
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (error) {
    return {
      allowed: false,
      reason: "No se ha podido comprobar la seguridad del mensaje ahora mismo."
    };
  }

  if (!data?.allowed) {
    return {
      allowed: false,
      reason: data?.reason || "Mensaje bloqueado por las normas de seguridad."
    };
  }

  return { allowed: true };
}