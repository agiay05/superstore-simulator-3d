import { Client, Room } from '@colyseus/core';

type Player = { sessionId: string; name: string; x: number; z: number; skin: string };
type Customer = {
  id: string;
  x: number;
  z: number;
  target: 'shelf' | 'till' | 'exit';
  phase: 'shopping' | 'queue' | 'leaving';
  wait: number;
};

const WHOLESALE_COST = 8;
const SELL_PRICE = 12;
const MAX_STOCK = 24;
const DELIVERY_UNITS = 6;

export class StoreRoom extends Room {
  maxClients = 6;
  private players = new Map<string, Player>();
  private customers = new Map<string, Customer>();
  private cash = 40;
  private stock = 0;
  private nextCustomer = 1;
  private elapsed = 0;

  private publishStore() {
    this.broadcast('store-update', {
      cash: this.cash,
      stock: this.stock,
      customers: this.customers.size,
      waiting: [...this.customers.values()].filter((customer) => customer.phase === 'queue').length,
    });
  }

  private sendStore(client: Client) {
    client.send('store-update', {
      cash: this.cash,
      stock: this.stock,
      customers: this.customers.size,
      waiting: [...this.customers.values()].filter((customer) => customer.phase === 'queue').length,
    });
  }

  onCreate(options: { code?: string }) {
    this.setMetadata({ code: (options.code ?? this.roomId).trim().toUpperCase() });
    this.onMessage('sync', (client) => {
      client.send('customers', [...this.customers.values()]);
      this.sendStore(client);
    });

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

    this.onMessage('restock', (client) => {
      if (!this.players.has(client.sessionId)) return;
      if (this.stock >= MAX_STOCK) {
        client.send('notice', { message: 'Полка уже заполнена.' });
        return;
      }
      if (this.cash < WHOLESALE_COST) {
        client.send('notice', { message: 'Не хватает денег на поставку.' });
        return;
      }
      const units = Math.min(DELIVERY_UNITS, MAX_STOCK - this.stock);
      this.cash -= WHOLESALE_COST;
      this.stock += units;
      client.send('notice', { message: 'Поставка принята: +' + units + ' товаров.' });
      this.publishStore();
    });

    this.onMessage('checkout', (client) => {
      if (!this.players.has(client.sessionId)) return;
      const customer = [...this.customers.values()].find((item) => item.phase === 'queue');
      if (!customer) {
        client.send('notice', { message: 'Покупатель ещё выбирает товары.' });
        return;
      }
      if (this.stock <= 0) {
        client.send('notice', { message: 'На полке закончился товар — закажи поставку.' });
        return;
      }
      this.stock -= 1;
      this.cash += SELL_PRICE;
      this.customers.delete(customer.id);
      this.broadcast('customer-left', { id: customer.id });
      client.send('notice', { message: 'Покупка пробита: +$12.' });
      this.publishStore();
    });

    this.clock.setInterval(() => this.simulateCustomers(), 250);
  }

  private removeCustomer(customer: Customer) {
    this.customers.delete(customer.id);
    this.broadcast('customer-left', { id: customer.id });
    this.publishStore();
  }

  private simulateCustomers() {
    this.elapsed += 0.25;
    if (this.customers.size < 4 && this.elapsed >= 5) {
      this.elapsed = 0;
      const id = 'customer-' + this.nextCustomer++;
      const customer: Customer = {
        id,
        x: 7,
        z: -4,
        target: 'shelf',
        phase: 'shopping',
        wait: 0,
      };
      this.customers.set(id, customer);
      this.broadcast('customer-state', customer);
      this.publishStore();
    }

    let queueIndex = 0;
    for (const customer of [...this.customers.values()]) {
      if (customer.phase === 'shopping') {
        customer.x += (3.4 - customer.x) * 0.08;
        customer.z += (-1.7 - customer.z) * 0.08;
        if (Math.abs(customer.x - 3.4) < 0.18 && Math.abs(customer.z + 1.7) < 0.18) {
          customer.wait += 0.25;
          if (this.stock > 0) {
            customer.phase = 'queue';
            customer.target = 'till';
            customer.wait = 0;
          } else if (customer.wait > 10) {
            customer.phase = 'leaving';
            customer.target = 'exit';
          }
        }
      } else if (customer.phase === 'queue') {
        const queueX = 0.45 + queueIndex * 0.55;
        queueIndex += 1;
        customer.x += (queueX - customer.x) * 0.08;
        customer.z += (4.1 - customer.z) * 0.08;
        customer.wait += 0.25;
        if (customer.wait > 24) {
          customer.phase = 'leaving';
          customer.target = 'exit';
        }
      } else {
        customer.x += (8.5 - customer.x) * 0.08;
        customer.z += (-4 - customer.z) * 0.08;
        if (customer.x > 7.8) {
          this.removeCustomer(customer);
          continue;
        }
      }
      this.broadcast('customer-state', customer);
    }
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
    client.send('customers', [...this.customers.values()]);
    this.sendStore(client);
  }

  onLeave(client: Client) {
    this.players.delete(client.sessionId);
    this.broadcast('player-left', { sessionId: client.sessionId });
  }
}
