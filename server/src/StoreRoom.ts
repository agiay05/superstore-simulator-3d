import { Client, Room } from '@colyseus/core';

type Player = {
  sessionId: string;
  name: string;
  x: number;
  z: number;
  skin: string;
};

export class StoreRoom extends Room {
  maxClients = 6;
  private players = new Map<string, Player>();
  private cash = 40;

  onCreate(options: { code?: string }) {
    this.setMetadata({ code: (options.code ?? this.roomId).trim().toUpperCase() });
    this.onMessage('move', (client, position: { x?: number; z?: number }) => {
      const player = this.players.get(client.sessionId);
      if (!player) return;
      const x = Number(position?.x);
      const z = Number(position?.z);
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      player.x = Math.max(-7.8, Math.min(7.8, x));
      player.z = Math.max(-7.8, Math.min(7.8, z));
      this.broadcast('player-state', player);
    });

    this.onMessage('checkout', (client, payload: { amount?: number }) => {
      if (!this.players.has(client.sessionId)) return;
      const amount = Number(payload?.amount);
      if (!Number.isFinite(amount) || amount <= 0) return;
      this.cash += Math.min(100, amount);
      this.broadcast('store-update', { cash: this.cash });
    });
  }

  onJoin(client: Client, options: { name?: string; skin?: string }) {
    const player: Player = {
      sessionId: client.sessionId,
      name: (options.name ?? 'Игрок').slice(0, 18),
      x: 0,
      z: 3,
      skin: options.skin ?? 'moss',
    };
    this.players.set(client.sessionId, player);
    client.send('players', [...this.players.values()]);
    this.broadcast('player-state', player, { except: client });
    client.send('store-update', { cash: this.cash });
  }

  onLeave(client: Client) {
    this.players.delete(client.sessionId);
    this.broadcast('player-left', { sessionId: client.sessionId });
  }
}
