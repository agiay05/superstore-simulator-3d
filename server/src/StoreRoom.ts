import { Client, Room } from '@colyseus/core';

type Player = { sessionId: string; name: string; x: number; z: number; skin: string };
type Customer = {
  id: string;
  x: number;
  z: number;
  target: 'shelf' | 'till' | 'exit';
  phase: 'shopping' | 'queue' | 'leaving';
  wait: number;
  productId?: string;
};

const WHOLESALE_COST = 8;
const SELL_PRICE = 12;
const DELIVERY_UNITS = 6;
const PRODUCTS = [
  { id: 'vegetables-01', name: 'Картофель', price: 2 },
  { id: 'fruits-01', name: 'Яблоки', price: 2.5 },
  { id: 'dairy-01', name: 'Молоко', price: 3 },
  { id: 'bakery-01', name: 'Хлеб', price: 2 },
  { id: 'drinks-01', name: 'Вода', price: 1.5 },
  { id: 'snacks-01', name: 'Чипсы', price: 3.5 },
] as const;

export class StoreRoom extends Room {
  maxClients = 6;
  private players = new Map<string, Player>();
  private customers = new Map<string, Customer>();
  private cash = 40;
  private level = 1;
  private get maxStock() { return 24 + (this.level - 1) * 12; }
  private get upgradeCost() { return this.level * 60; }
  private inventory: Record<string, number> = Object.fromEntries(PRODUCTS.map((product) => [product.id, 0]));
  private get stock() { return Object.values(this.inventory).reduce((sum, amount) => sum + amount, 0); }
  private reserved(productId: string) {
    return [...this.customers.values()].filter((customer) => customer.phase === 'queue' && customer.productId === productId).length;
  }
  private availableProduct() {
    return PRODUCTS.find((product) => (this.inventory[product.id] ?? 0) - this.reserved(product.id) > 0);
  }
  private nextCustomer = 1;
  private elapsed = 0;

  private publishStore() {
    this.broadcast('store-update', {
      cash: this.cash,
      stock: this.stock,
      customers: this.customers.size,
      waiting: [...this.customers.values()].filter((customer) => customer.phase === 'queue').length,
      inventory: PRODUCTS.map((product) => ({ ...product, amount: this.inventory[product.id] ?? 0 })),
      level: this.level,
      maxStock: this.maxStock,
      upgradeCost: this.upgradeCost,
    });
  }

  private sendStore(client: Client) {
    client.send('store-update', {
      cash: this.cash,
      stock: this.stock,
      customers: this.customers.size,
      waiting: [...this.customers.values()].filter((customer) => customer.phase === 'queue').length,
      inventory: PRODUCTS.map((product) => ({ ...product, amount: this.inventory[product.id] ?? 0 })),
      level: this.level,
      maxStock: this.maxStock,
      upgradeCost: this.upgradeCost,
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
      const player = this.players.get(client.sessionId);
      if (!player) return;
      if (Math.hypot(player.x + 5, player.z - 3.8) > 3.4) {
        client.send('notice', { message: 'Подойди к зоне поставки.' });
        return;
      }
      if (this.stock >= this.maxStock) {
        client.send('notice', { message: 'Полка уже заполнена.' });
        return;
      }
      if (this.cash < WHOLESALE_COST) {
        client.send('notice', { message: 'Не хватает денег на поставку.' });
        return;
      }
      const units = Math.min(DELIVERY_UNITS, this.maxStock - this.stock);
      this.cash -= WHOLESALE_COST;
      for (let index = 0; index < units; index++) {
        const product = PRODUCTS[index % PRODUCTS.length];
        this.inventory[product.id] = (this.inventory[product.id] ?? 0) + 1;
      }
      client.send('notice', { message: 'Поставка принята: ' + units + ' разных товаров на полки.' });
      this.publishStore();
    });

    this.onMessage('upgrade', (client) => {
      const player = this.players.get(client.sessionId);
      if (!player) return;
      if (Math.hypot(player.x, player.z - 5) > 4) {
        client.send('notice', { message: 'Подойди к кассе, чтобы улучшить магазин.' });
        return;
      }
      if (this.cash < this.upgradeCost) {
        client.send('notice', { message: 'Для улучшения нужно $' + this.upgradeCost + '.' });
        return;
      }
      this.cash -= this.upgradeCost;
      this.level += 1;
      client.send('notice', { message: 'Магазин улучшен до уровня ' + this.level + '! Вместимость склада увеличена.' });
      this.publishStore();
    });

    this.onMessage('checkout', (client) => {
      const player = this.players.get(client.sessionId);
      if (!player) return;
      if (Math.hypot(player.x, player.z - 5) > 3.8) {
        client.send('notice', { message: 'Подойди к кассе, чтобы обслужить покупателя.' });
        return;
      }
      const customer = [...this.customers.values()].find((item) => item.phase === 'queue');
      if (!customer) {
        client.send('notice', { message: 'Покупатель ещё выбирает товары.' });
        return;
      }
      if (!customer.productId || (this.inventory[customer.productId] ?? 0) <= 0) {
        client.send('notice', { message: 'Этого товара уже нет в наличии.' });
        return;
      }
      const sold = PRODUCTS.find((product) => product.id === customer.productId);
      this.inventory[customer.productId] -= 1;
      this.cash += sold?.price ?? SELL_PRICE;
      this.customers.delete(customer.id);
      this.broadcast('customer-left', { id: customer.id });
      client.send('notice', { message: 'Продано: ' + (sold?.name ?? 'товар') + ' (+' + (sold?.price ?? SELL_PRICE) + '$).' });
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
    if (this.customers.size < Math.min(6, 3 + this.level) && this.elapsed >= Math.max(2.5, 5 - (this.level - 1) * 0.5)) {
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
          const product = this.availableProduct();
          if (product) {
            customer.productId = product.id;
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
      z: 7,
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
 + this.upgradeCost + '.' });
        return;
      }
      this.cash -= this.upgradeCost;
      this.level += 1;
      client.send('notice', { message: 'Магазин улучшен до уровня ' + this.level + '! Вместимость склада увеличена.' });
      this.publishStore();
    });

    this.onMessage('checkout', (client) => {
      const player = this.players.get(client.sessionId);
      if (!player) return;
      if (Math.hypot(player.x, player.z - 5) > 3.8) {
        client.send('notice', { message: 'Подойди к кассе, чтобы обслужить покупателя.' });
        return;
      }
      const customer = [...this.customers.values()].find((item) => item.phase === 'queue');
      if (!customer) {
        client.send('notice', { message: 'Покупатель ещё выбирает товары.' });
        return;
      }
      if (!customer.productId || (this.inventory[customer.productId] ?? 0) <= 0) {
        client.send('notice', { message: 'Этого товара уже нет в наличии.' });
        return;
      }
      const sold = PRODUCTS.find((product) => product.id === customer.productId);
      this.inventory[customer.productId] -= 1;
      this.cash += sold?.price ?? SELL_PRICE;
      this.customers.delete(customer.id);
      this.broadcast('customer-left', { id: customer.id });
      client.send('notice', { message: 'Продано: ' + (sold?.name ?? 'товар') + ' (+' + (sold?.price ?? SELL_PRICE) + '$).' });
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
          const product = this.availableProduct();
          if (product) {
            customer.productId = product.id;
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
      z: 7,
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
