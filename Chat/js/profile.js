const sb = window.nexusSupabase;

export function sanitizeUsername(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
}

export function sanitizeAvatarUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return null;

  try {
    const parsed = new URL(value);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getMyProfile(userId) {
  if (!userId) return null;

  const { data, error } = await sb
    .from("profiles")
    .select("id, username, avatar_url, status, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateMyProfile({ userId, username, avatarUrl }) {
  if (!userId) {
    throw new Error("No hay sesión activa para actualizar el perfil.");
  }

  const cleanUsername = sanitizeUsername(username);
  if (cleanUsername.length < 3 || cleanUsername.length > 24) {
    throw new Error("El nombre de usuario debe tener entre 3 y 24 caracteres válidos.");
  }

  const rawAvatar = String(avatarUrl || "").trim();
  const cleanAvatar = sanitizeAvatarUrl(rawAvatar);
  if (rawAvatar && !cleanAvatar) {
    throw new Error("La URL del avatar no es válida. Usa un enlace que empiece por https://");
  }

  const { data: taken } = await sb
    .from("profiles")
    .select("id")
    .eq("username", cleanUsername)
    .neq("id", userId)
    .maybeSingle();

  if (taken) {
    throw new Error("Ese nombre de usuario ya lo tiene otro colega, miarma.");
  }

  const { data, error } = await sb
    .from("profiles")
    .update({
      username: cleanUsername,
      avatar_url: cleanAvatar
    })
    .eq("id", userId)
    .select("id, username, avatar_url, status, created_at")
    .single();

  if (error) throw error;
  return data;
}