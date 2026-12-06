function getSb() {
  const client = window.nexusSupabase || window.supabaseClient;
  if (!client || typeof client.from !== "function") {
    throw new Error("El cliente de Supabase no está inicializado todavía. Recarga con Ctrl + F5.");
  }
  return client;
}

export async function getMyProfile(userId) {
  if (!userId) return null;
  const sb = getSb();

  const { data, error } = await sb
    .from("profiles")
    .select("id, username, avatar_url, updated_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "No se pudo cargar tu perfil.");
  }

  return data;
}

export async function updateMyProfile({ userId, username, avatarUrl }) {
  if (!userId) {
    throw new Error("Tienes que iniciar sesión para editar tu perfil.");
  }
  const sb = getSb();
  const cleanUsername = String(username || "").trim();

  if (cleanUsername.length < 3 || cleanUsername.length > 24) {
    throw new Error("El nombre de usuario debe tener entre 3 y 24 caracteres.");
  }

  const payload = {
    id: userId,
    username: cleanUsername,
    updated_at: new Date().toISOString()
  };

  if (avatarUrl !== undefined) {
    payload.avatar_url = avatarUrl ? String(avatarUrl).trim() : null;
  }

  const { data, error } = await sb
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select("id, username, avatar_url, updated_at")
    .single();

  if (error) {
    throw new Error(error.message || "No se pudo actualizar el perfil.");
  }

  return data;
}