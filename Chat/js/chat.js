function getSb() {
  const client = window.nexusSupabase || window.supabaseClient;
  if (!client || typeof client.from !== "function") {
    throw new Error("El cliente de Supabase no está inicializado todavía. Recarga con Ctrl + F5.");
  }
  return client;
}

export function slugifyRoomName(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export async function fetchRooms() {
  const sb = getSb();
  const { data, error } = await sb
    .from("rooms")
    .select("slug, name, description, created_by, is_default, created_at")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message || "No se pudieron cargar las salas.");
  }

  return data || [];
}

export async function createRoom({ name, description = "", createdBy }) {
  const sb = getSb();
  const cleanName = String(name || "").trim().slice(0, 32);
  const cleanDesc = String(description || "").trim().slice(0, 120);
  const slug = slugifyRoomName(cleanName);

  if (!createdBy) {
    throw new Error("Sesión no válida para crear una sala.");
  }
  if (cleanName.length < 2 || slug.length < 2) {
    throw new Error("El nombre de la sala debe tener al menos 2 caracteres válidos.");
  }

  const { data, error } = await sb
    .from("rooms")
    .insert({
      slug,
      name: cleanName,
      description: cleanDesc,
      created_by: createdBy,
      is_default: false
    })
    .select("slug, name, description, created_by, is_default, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Ya existe una sala con ese nombre o código.");
    }
    throw new Error(error.message || "No se pudo crear la sala.");
  }

  return data;
}

export async function deleteRoom({ slug }) {
  const sb = getSb();
  if (!slug) throw new Error("Falta el identificador de la sala.");

  const { error } = await sb
    .from("rooms")
    .delete()
    .eq("slug", slug)
    .eq("is_default", false);

  if (error) {
    throw new Error(error.message || "No se pudo eliminar la sala.");
  }
}

export async function fetchReactionsForMessages(messageIds = []) {
  const sb = getSb();
  const cleanIds = [...new Set((messageIds || []).filter(Boolean))];
  if (cleanIds.length === 0) return [];

  const { data, error } = await sb
    .from("message_reactions")
    .select("id, message_id, user_id, emoji, created_at")
    .in("message_id", cleanIds);

  if (error) {
    throw new Error(error.message || "No se pudieron cargar las reacciones.");
  }

  return data || [];
}

export async function toggleMessageReaction({ messageId, userId, emoji }) {
  const sb = getSb();
  if (!messageId || !userId || !emoji) {
    throw new Error("Faltan datos para reaccionar al mensaje.");
  }

  const { data: existing, error: selectErr } = await sb
    .from("message_reactions")
    .select("id")
    .eq("message_id", messageId)
    .eq("user_id", userId)
    .eq("emoji", emoji)
    .maybeSingle();

  if (selectErr) {
    throw new Error(selectErr.message || "No se pudo comprobar la reacción.");
  }

  if (existing?.id) {
    const { error: delErr } = await sb
      .from("message_reactions")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", userId);

    if (delErr) {
      throw new Error(delErr.message || "No se pudo quitar la reacción.");
    }
    return { active: false, emoji };
  }

  const { error: insErr } = await sb
    .from("message_reactions")
    .insert({
      message_id: messageId,
      user_id: userId,
      emoji
    });

  if (insErr) {
    throw new Error(insErr.message || "No se pudo añadir la reacción.");
  }
  return { active: true, emoji };
}

export async function fetchRecentMessages(room = "general", limit = 50) {
  const sb = getSb();

  const { data: messages, error } = await sb
    .from("messages")
    .select("id, room, sender_id, content, image_url, reply_to_id, reply_preview, created_at, edited_at")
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

  const reactions = await fetchReactionsForMessages(rows.map((m) => m.id));
  const reactionsByMessageId = new Map();
  reactions.forEach((r) => {
    const list = reactionsByMessageId.get(r.message_id) || [];
    list.push(r);
    reactionsByMessageId.set(r.message_id, list);
  });

  return rows.map((m) => ({
    ...m,
    sender: profilesById.get(m.sender_id) || null,
    reactions: reactionsByMessageId.get(m.id) || []
  }));
}

export async function sendMessage({
  room = "general",
  senderId,
  content,
  imageUrl = null,
  replyToId = null,
  replyPreview = null
}) {
  const sb = getSb();
  const cleanContent = String(content || "").trim();
  const cleanImage = imageUrl ? String(imageUrl).trim() : null;
  const cleanReplyPreview = replyPreview ? String(replyPreview).trim().slice(0, 140) : null;

  if (!senderId) {
    throw new Error("Sesión no válida para enviar mensajes.");
  }
  if (!cleanContent && !cleanImage) {
    throw new Error("Escribe una palabra, un mensaje o adjunta una foto.");
  }

  const { data, error } = await sb
    .from("messages")
    .insert({
      room,
      sender_id: senderId,
      content: cleanContent || (cleanImage ? "[Foto]" : ""),
      image_url: cleanImage,
      reply_to_id: replyToId || null,
      reply_preview: cleanReplyPreview
    })
    .select("id, room, sender_id, content, image_url, reply_to_id, reply_preview, created_at, edited_at")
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
    sender: profile || null,
    reactions: []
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
    .select("id, room, sender_id, content, image_url, reply_to_id, reply_preview, created_at, edited_at")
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
            sender,
            reactions: []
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
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "message_reactions"
      },
      (payload) => {
        const row = payload?.new;
        if (row && typeof callbacks.onReactionInsert === "function") {
          callbacks.onReactionInsert(row);
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "DELETE",
        schema: "public",
        table: "message_reactions"
      },
      (payload) => {
        const oldRow = payload?.old;
        if (oldRow && typeof callbacks.onReactionDelete === "function") {
          callbacks.onReactionDelete(oldRow);
        }
      }
    )
    .subscribe();

  return () => {
    sb.removeChannel(channel);
  };
}