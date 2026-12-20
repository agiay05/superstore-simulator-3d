import {Client,Room} from 'colyseus.js';
export type StoreRoom=Room;
const endpoint=(import.meta.env.VITE_SERVER_URL as string|undefined)??(location.protocol==='https:'?'wss://'+location.host:'ws://'+location.hostname+':2567');
export async function connectStore(code:string,name:string,skin='moss'){const client=new Client(endpoint);return client.joinOrCreate('store',{code:code.trim().toUpperCase(),name,skin});}
