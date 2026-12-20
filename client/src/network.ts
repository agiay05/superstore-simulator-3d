import { STARTING_CASH } from '@marketverse/shared';

type Product = { id: string; name: string; price: number; amount: number };
type StoreState = { cash:number; stock:number; customers:number; waiting:number; inventory:Product[]; level:number; maxStock:number; upgradeCost:number; sales:number; revenue:number; rating:number; served:number; lost:number };
type Customer = { id:string; x:number; z:number; phase:'shopping'|'queue'|'leaving'; wait:number; productId?:string };
type Handler = (data:any)=>void;

const PRODUCTS: Product[] = [
 {id:'vegetables-01',name:'Картофель',price:2,amount:0},{id:'vegetables-02',name:'Морковь',price:2.2,amount:0},
 {id:'fruits-01',name:'Яблоки',price:2.5,amount:0},{id:'fruits-02',name:'Бананы',price:3.2,amount:0},
 {id:'dairy-01',name:'Молоко',price:3,amount:0},{id:'dairy-02',name:'Сыр',price:4.5,amount:0},
 {id:'bakery-01',name:'Хлеб',price:2,amount:0},{id:'bakery-02',name:'Круассаны',price:3.8,amount:0},
 {id:'drinks-01',name:'Вода',price:1.5,amount:0},{id:'drinks-02',name:'Сок',price:2.8,amount:0},
 {id:'snacks-01',name:'Чипсы',price:3.5,amount:0},{id:'snacks-02',name:'Печенье',price:2.6,amount:0},
];
class LocalStoreRoom {
 sessionId='local-player';
 private handlers=new Map<string,Handler[]>();
 private customers=new Map<string,Customer>();
 private cash=STARTING_CASH; private level=1; private sales=0; private revenue=0; private served=0; private lost=0; private next=1; private elapsed=0; private deliveryCursor=0;
 private inventory=PRODUCTS.map(p=>({...p,amount:2}));
 onMessage(type:string,handler:Handler){const list=this.handlers.get(type)??[];list.push(handler);this.handlers.set(type,list);}
 private emit(type:string,data:any){for(const handler of this.handlers.get(type)??[])handler(data);}
 private get stock(){return this.inventory.reduce((n,p)=>n+p.amount,0);}
 private get maxStock(){return 24+(this.level-1)*12;}
 private publish(){const waiting=[...this.customers.values()].filter(c=>c.phase==='queue').length;this.emit('store-update',{cash:this.cash,stock:this.stock,customers:this.customers.size,waiting,inventory:this.inventory.map(p=>({...p})),level:this.level,maxStock:this.maxStock,upgradeCost:this.level*60,sales:this.sales,revenue:this.revenue,rating:this.served+this.lost?Math.max(1,Math.min(5,5-this.lost/(this.served+this.lost)*3)):5,served:this.served,lost:this.lost});}
 send(type:string,_data?:unknown){if(type==='sync'){this.emit('customers',[...this.customers.values()]);this.publish();return;}
 if(type==='restock'){if(this.stock>=this.maxStock){this.emit('notice',{message:'Полки уже заполнены.'});return;}if(this.cash<8){this.emit('notice',{message:'Не хватает денег на поставку.'});return;}const units=Math.min(6,this.maxStock-this.stock);this.cash-=8;for(let i=0;i<units;i++){this.inventory[(this.deliveryCursor+i)%this.inventory.length].amount++;}this.deliveryCursor=(this.deliveryCursor+units)%this.inventory.length;this.emit('notice',{message:'Поставка принята: '+units+' товаров.'});this.publish();return;}
 if(type==='upgrade'){const cost=this.level*60;if(this.cash<cost){this.emit('notice',{message:'Для улучшения нужно $'+cost+'.'});return;}this.cash-=cost;this.level++;this.emit('notice',{message:'Магазин улучшен до уровня '+this.level+'!'});this.publish();return;}
 if(type==='checkout'){const customer=[...this.customers.values()].find(c=>c.phase==='queue');if(!customer){this.emit('notice',{message:'Покупатель ещё выбирает товары.'});return;}const product=this.inventory.find(p=>p.id===customer.productId);if(!product||product.amount<=0){this.emit('notice',{message:'Товара нет в наличии.'});return;}product.amount--;this.cash+=product.price;this.sales++;this.revenue=Math.round((this.revenue+product.price)*100)/100;this.served++;this.customers.delete(customer.id);this.emit('customer-left',{id:customer.id});this.emit('notice',{message:'Продано: '+product.name+' (+'+product.price+'$).'});this.publish();}}
 start(){window.setInterval(()=>this.tick(),250);}
 private tick(){this.elapsed+=.25;if(this.customers.size<Math.min(6,3+this.level)&&this.elapsed>=Math.max(2.5,5-(this.level-1)*.5)){this.elapsed=0;const customer:Customer={id:'customer-'+this.next++,x:7,z:-4,phase:'shopping',wait:0};this.customers.set(customer.id,customer);this.emit('customer-state',customer);this.publish();}
 let q=0;for(const c of [...this.customers.values()]){if(c.phase==='shopping'){c.x+=(3.4-c.x)*.08;c.z+=(-1.7-c.z)*.08;if(Math.abs(c.x-3.4)<.18&&Math.abs(c.z+1.7)<.18){c.wait+=.25;const p=this.inventory.find(p=>p.amount>0);if(p){c.productId=p.id;c.phase='queue';c.wait=0;}else if(c.wait>10){c.phase='leaving';this.lost++;}}}else if(c.phase==='queue'){c.x+=(.45+q++*.55-c.x)*.08;c.z+=(4.1-c.z)*.08;c.wait+=.25;if(c.wait>24){c.phase='leaving';this.lost++;}}else{c.x+=(8.5-c.x)*.08;c.z+=(-4-c.z)*.08;if(c.x>7.8){this.customers.delete(c.id);this.emit('customer-left',{id:c.id});continue;}}this.emit('customer-state',{...c});}}
}
export type StoreRoom = LocalStoreRoom;
export async function connectStore(_code:string,_name:string){const room=new LocalStoreRoom();room.start();return room;}
