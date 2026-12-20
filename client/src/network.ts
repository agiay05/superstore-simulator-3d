import { Client, Room } from 'colyseus.js';

export type StoreRoom = Room;

function getServerEndpoint() {
  const configured = import.meta.env.VITE_SERVER_URL as string | undefined;
  if (configured?.trim()) {
    const value = configured.trim().replace(/\/$/, '');
    if (value.startsWith('ws://') || value.startsWith('wss://')) return value;
    if (value.startsWith('https://')) return value.replace(/^https:/, 'wss:');
    if (value.startsWith('http://')) return value.replace(/^http:/, 'ws:');
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + value;
  }
  return location.protocol === 'https:'
    ? 'wss://' + location.host
    : 'ws://' + location.hostname + ':2567';
}

export async function connectStore(code: string, name: string, skin = 'moss') {
  const client = new Client(getServerEndpoint());
  return client.joinOrCreate('store', { code: code.trim().toUpperCase(), name, skin });
}
