const sb = window.nexusSupabase;

export async function fetchRecentMessages(room = "general", limit = 50) {
  const { data: rows, error } = await sb
    .from("messages")
    .select("id, room, sender_id, content, created_at")
    .eq("room", room)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;

  const messages = (rows || []).reverse();
  const senderIds = [...new Set(messages.map((m) => m.sender_id))];

  let profilesMap = new Map();
  if (senderIds.length > 0) {
    const { data: profiles } = await sb
      .from("profiles")
      .select("id, username, avatar_url")
      .in("id", senderIds);

    profilesMap = new Map((profiles || []).map((p) => [p.id, p]));
  }

  return messages.map((m) => ({
    ...m,
    sender: profilesMap.get(m.sender_id) || { username: "usuario", avatar_url: null }
  }));
}

export async function sendMessage({ room = "general", senderId, content }) {
  if (!senderId) {
    throw new Error("Tienes que iniciar sesión para mandar mensajes, quillo.");
  }

  const cleanContent = String(content || "").trim();
  if (!cleanContent) {
    throw new Error("No puedes mandar un mensaje vacío.");
  }
  if (cleanContent.length > 1000) {
    throw new Error("El mensaje no puede pasar de 1000 caracteres.");
  }

  const { data, error } = await sb
    .from("messages")
    .insert({
      room,
      sender_id: senderId,
      content: cleanContent
    })
    .select("id, room, sender_id, content, created_at")
    .single();

  if (error) throw error;
  return data;
}

export function subscribeToRoomMessages(room = "general", onNewMessage) {
  const channel = sb
    .channel(`room:${room}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `room=eq.${room}`
      },
      async (payload) => {
        const msg = payload.new;
        const { data: profile } = await sb
          .from("profiles")
          .select("id, username, avatar_url")
          .eq("id", msg.sender_id)
          .maybeSingle();

        onNewMessage({
          ...msg,
          sender: profile || { username: "usuario", avatar_url: null }
        });
      }
    )
    .subscribe();

  return () => {
    sb.removeChannel(channel);
  };
}