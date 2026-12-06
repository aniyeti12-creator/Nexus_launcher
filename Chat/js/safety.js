const sb = window.nexusSupabase;

export async function getBlockedUserIds(userId) {
  if (!userId) return new Set();

  const { data, error } = await sb
    .from("blocks")
    .select("blocked_id")
    .eq("blocker_id", userId);

  if (error) throw error;
  return new Set((data || []).map((row) => row.blocked_id));
}

export async function blockUser({ blockerId, blockedId }) {
  if (!blockerId || !blockedId) {
    throw new Error("Faltan datos para bloquear al usuario.");
  }
  if (blockerId === blockedId) {
    throw new Error("No te puedes bloquear a ti mismo, quillo.");
  }

  const { error } = await sb
    .from("blocks")
    .upsert({ blocker_id: blockerId, blocked_id: blockedId }, { onConflict: "blocker_id,blocked_id" });

  if (error) throw error;
}

export async function unblockUser({ blockerId, blockedId }) {
  if (!blockerId || !blockedId) {
    throw new Error("Faltan datos para desbloquear al usuario.");
  }

  const { error } = await sb
    .from("blocks")
    .delete()
    .eq("blocker_id", blockerId)
    .eq("blocked_id", blockedId);

  if (error) throw error;
}

export async function reportUser({ reporterId, reportedUserId, messageId = null, reason }) {
  if (!reporterId || !reportedUserId) {
    throw new Error("Faltan datos para mandar la denuncia.");
  }
  if (reporterId === reportedUserId) {
    throw new Error("No te puedes denunciar a ti mismo, miarma.");
  }

  const cleanReason = String(reason || "").trim();
  if (cleanReason.length < 3 || cleanReason.length > 500) {
    throw new Error("Escribe un motivo entre 3 y 500 caracteres.");
  }

  const { error } = await sb
    .from("reports")
    .insert({
      reporter_id: reporterId,
      reported_user_id: reportedUserId,
      message_id: messageId,
      reason: cleanReason
    });

  if (error) throw error;
}