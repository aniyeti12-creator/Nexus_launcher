function getSb() {
  const client = window.nexusSupabase || window.supabaseClient;
  if (!client || !client.auth || typeof client.from !== "function") {
    throw new Error("El cliente de Supabase no está inicializado todavía. Recarga con Ctrl + F5.");
  }
  return client;
}

export async function signUpWithUsername({ username, email, password }) {
  const sb = getSb();
  const cleanUsername = String(username || "").trim();
  const cleanEmail = String(email || "").trim();

  if (cleanUsername.length < 3 || cleanUsername.length > 24) {
    throw new Error("El nombre de usuario debe tener entre 3 y 24 caracteres.");
  }

  const { data: existing, error: lookupError } = await sb
    .from("profiles")
    .select("id")
    .ilike("username", cleanUsername)
    .maybeSingle();

  if (lookupError) {
    throw new Error(lookupError.message || "No se pudo comprobar el nombre de usuario.");
  }
  if (existing) {
    throw new Error("Ese nombre de usuario ya está pillado, quillo.");
  }

  const { data: authData, error: signUpError } = await sb.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        username: cleanUsername
      }
    }
  });

  if (signUpError) {
    throw new Error(signUpError.message || "Error al crear la cuenta.");
  }

  const user = authData?.user;
  if (user && authData?.session) {
    const { error: profileError } = await sb
      .from("profiles")
      .upsert(
        {
          id: user.id,
          username: cleanUsername
        },
        { onConflict: "id" }
      );

    if (profileError) {
      throw new Error(profileError.message || "La cuenta se creó, pero falló al guardar el perfil.");
    }
  }

  return authData;
}

export async function signInWithEmail({ email, password }) {
  const sb = getSb();
  const { data, error } = await sb.auth.signInWithPassword({
    email: String(email || "").trim(),
    password
  });

  if (error) {
    throw new Error(error.message || "No se pudo iniciar sesión.");
  }

  return data;
}

export async function signOutUser() {
  const sb = getSb();
  const { error } = await sb.auth.signOut();
  if (error) {
    throw new Error(error.message || "Error al cerrar sesión.");
  }
}

export async function getCurrentSession() {
  const sb = getSb();
  const { data, error } = await sb.auth.getSession();
  if (error) {
    throw new Error(error.message || "Error al leer la sesión.");
  }
  return data.session;
}

export function onAuthChanged(callback) {
  const sb = getSb();
  const { data } = sb.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return data.subscription;
}