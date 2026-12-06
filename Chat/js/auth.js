const sb = window.nexusSupabase;

function normalizeUsername(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
}

export async function signUpWithEmail({ email, password, username }) {
  const cleanUsername = normalizeUsername(username);
  if (cleanUsername.length < 3) {
    throw new Error("El nombre de usuario debe tener al menos 3 caracteres válidos (letras, números, punto, guion o guion bajo).");
  }

  const { data: existing } = await sb
    .from("profiles")
    .select("id")
    .eq("username", cleanUsername)
    .maybeSingle();

  if (existing) {
    throw new Error("Ese nombre de usuario ya está pillado, miarma. Prueba otro.");
  }

  const { data, error } = await sb.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { username: cleanUsername }
    }
  });

  if (error) throw error;
  return data;
}

export async function signInWithEmail({ email, password }) {
  const { data, error } = await sb.auth.signInWithPassword({
    email: email.trim(),
    password
  });

  if (error) throw error;
  return data;
}

export async function signOutUser() {
  const { error } = await sb.auth.signOut();
  if (error) throw error;
}

export async function sendPasswordReset(email) {
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { data, error } = await sb.auth.resetPasswordForEmail(email.trim(), {
    redirectTo
  });

  if (error) throw error;
  return data;
}

export async function updatePassword(newPassword) {
  const { data, error } = await sb.auth.updateUser({ password: newPassword });
  if (error) throw error;
  return data;
}

export async function getCurrentSession() {
  const { data, error } = await sb.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthStateChange(callback) {
  return sb.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
}