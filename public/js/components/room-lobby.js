export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function createRoom({ name, game, config = {} }) {
  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, game, config }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not create room');
  return data;
}

export async function joinRoom({ code, name }) {
  const res = await fetch('/api/rooms/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not join room');
  return data;
}

export async function fetchRoomState({ code, playerId }) {
  const res = await fetch(`/api/rooms/state?code=${encodeURIComponent(code)}&playerId=${encodeURIComponent(playerId)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Room error');
  return data.state;
}

export async function sendRoomAction({ code, playerId, action, ...rest }) {
  const res = await fetch('/api/rooms/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, playerId, action, ...rest }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Action failed');
  return data.state;
}
