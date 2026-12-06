function getSb() {
  const client = window.nexusSupabase || window.supabaseClient;
  if (!client || typeof client.from !== "function") {
    throw new Error("El cliente de Supabase no está inicializado todavía. Recarga con Ctrl + F5.");
  }
  return client;
}

export async function getBlockedUserIds(userId) {
  if (!userId) return new Set();
  const sb = getSb();

  const { data, error } = await sb
    .from("blocks")
    .select("blocked_id")
    .eq("blocker_id", userId);

  if (error) {
    throw new Error(error.message || "No se pudo cargar la lista de bloqueados.");
  }

  return new Set((data || []).map((row) => row.blocked_id).filter(Boolean));
}

export async function blockUser({ blockerId, blockedId }) {
  if (!blockerId || !blockedId) {
    throw new Error("Faltan datos para bloquear al usuario.");
  }
  if (blockerId === blockedId) {
    throw new Error("No puedes bloquearte a ti mismo.");
  }

  const sb = getSb();
  const { error } = await sb
    .from("blocks")
    .upsert(
      {
        blocker_id: blockerId,
        blocked_id: blockedId
      },
      { onConflict: "blocker_id,blocked_id" }
    );

  if (error) {
    throw new Error(error.message || "No se pudo bloquear al usuario.");
  }
}

export async function reportUser({ reporterId, reportedUserId, messageId = null, reason }) {
  const cleanReason = String(reason || "").trim();
  if (!reporterId || !reportedUserId) {
    throw new Error("Faltan datos para enviar la denuncia.");
  }
  if (cleanReason.length < 3) {
    throw new Error("Escribe un motivo de al menos 3 caracteres.");
  }

  const sb = getSb();
  const { error } = await sb.from("reports").insert({
    reporter_id: reporterId,
    reported_user_id: reportedUserId,
    message_id: messageId,
    reason: cleanReason
  });

  if (error) {
    throw new Error(error.message || "No se pudo enviar la denuncia.");
  }
}