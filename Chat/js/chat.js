function getSb() {
  const client = window.nexusSupabase || window.supabaseClient;
  if (!client || typeof client.from !== "function") {
    throw new Error("El cliente de Supabase no está inicializado todavía. Recarga con Ctrl + F5.");
  }
  return client;
}

export async function fetchRecentMessages(room = "general", limit = 50) {
  const sb = getSb();

  const { data: messages, error } = await sb
    .from("messages")
    .select("id, room, sender_id, content, image_url, created_at, edited_at")
    .eq("room", room)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error(error.message || "No se pudieron cargar los mensajes.");
  }

  const rows = messages || [];
  const senderIds = [...new Set(rows.map((m) => m.sender_id).filter(Boolean))];
  let profilesById = new Map();

  if (senderIds.length > 0) {
    const { data: profiles } = await sb
      .from("profiles")
      .select("id, username, avatar_url, role")
      .in("id", senderIds);

    (profiles || []).forEach((p) => {
      profilesById.set(p.id, p);
    });
  }

  return rows.map((m) => ({
    ...m,
    sender: profilesById.get(m.sender_id) || null
  }));
}

export async function sendMessage({ room = "general", senderId, content, imageUrl = null }) {
  const sb = getSb();
  const cleanContent = String(content || "").trim();
  const cleanImage = imageUrl ? String(imageUrl).trim() : null;

  if (!senderId) {
    throw new Error("Sesión no válida para enviar mensajes.");
  }
  if (!cleanContent && !cleanImage) {
    throw new Error("Escribe un mensaje o adjunta una foto.");
  }

  const { data, error } = await sb
    .from("messages")
    .insert({
      room,
      sender_id: senderId,
      content: cleanContent || (cleanImage ? "[Foto]" : ""),
      image_url: cleanImage
    })
    .select("id, room, sender_id, content, image_url, created_at, edited_at")
    .single();

  if (error) {
    throw new Error(error.message || "No se pudo enviar el mensaje.");
  }

  const { data: profile } = await sb
    .from("profiles")
    .select("id, username, avatar_url, role")
    .eq("id", senderId)
    .maybeSingle();

  return {
    ...data,
    sender: profile || null
  };
}

export async function updateMessage({ messageId, senderId, content }) {
  const sb = getSb();
  const cleanContent = String(content || "").trim();

  if (!messageId || !senderId) {
    throw new Error("Faltan datos para editar el mensaje.");
  }
  if (!cleanContent) {
    throw new Error("El mensaje editado no puede estar vacío.");
  }

  const { data, error } = await sb
    .from("messages")
    .update({
      content: cleanContent,
      edited_at: new Date().toISOString()
    })
    .eq("id", messageId)
    .eq("sender_id", senderId)
    .select("id, room, sender_id, content, image_url, created_at, edited_at")
    .single();

  if (error) {
    throw new Error(error.message || "No se pudo editar el mensaje.");
  }

  return data;
}

export async function deleteMessage({ messageId }) {
  const sb = getSb();

  if (!messageId) {
    throw new Error("Falta el identificador del mensaje.");
  }

  const { error } = await sb
    .from("messages")
    .delete()
    .eq("id", messageId);

  if (error) {
    throw new Error(error.message || "No se pudo eliminar el mensaje.");
  }
}

export function subscribeToRoomMessages(room = "general", handlers = {}) {
  const sb = getSb();
  const callbacks = typeof handlers === "function" ? { onInsert: handlers } : handlers;

  const channel = sb
    .channel(`room-${room}-${Date.now()}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `room=eq.${room}`
      },
      async (payload) => {
        const row = payload?.new;
        if (!row) return;

        let sender = null;
        if (row.sender_id) {
          const { data: profile } = await sb
            .from("profiles")
            .select("id, username, avatar_url, role")
            .eq("id", row.sender_id)
            .maybeSingle();
          sender = profile || null;
        }

        if (typeof callbacks.onInsert === "function") {
          callbacks.onInsert({
            ...row,
            sender
          });
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "messages",
        filter: `room=eq.${room}`
      },
      (payload) => {
        const row = payload?.new;
        if (row && typeof callbacks.onUpdate === "function") {
          callbacks.onUpdate(row);
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "DELETE",
        schema: "public",
        table: "messages"
      },
      (payload) => {
        const oldRow = payload?.old;
        if (oldRow?.id && typeof callbacks.onDelete === "function") {
          callbacks.onDelete(oldRow.id);
        }
      }
    )
    .subscribe();

  return () => {
    sb.removeChannel(channel);
  };
}