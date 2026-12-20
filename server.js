const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = new Server(server,{cors:{origin:"*"},pingInterval:10000,pingTimeout:20000});
app.use(express.static(path.join(__dirname,"public")));
app.get("/",(_,res)=>res.sendFile(path.join(__dirname,"public","index.html")));

const rooms=new Map();
const MAX_PLAYERS=4;
const START_CASH=25000;
function freshRoom(code,owner){
 return {code,owner,cash:START_CASH,stock:120,sales:0,day:1,items:[],players:{},createdAt:Date.now()};
}
function publicState(room){
 return {code:room.code,cash:room.cash,stock:room.stock,sales:room.sales,day:room.day,items:room.items,players:Object.values(room.players)};
}
function roomCode(){let s="";const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";for(let i=0;i<5;i++)s+=chars[Math.floor(Math.random()*chars.length)];return s;}
function safeName(value){return String(value||"Игрок").replace(/[<>]/g,"").trim().slice(0,16)||"Игрок";}
io.on("connection",socket=>{
 socket.emit("lobby:connected",{id:socket.id});
 socket.on("room:create",(payload={},ack=()=>{})=>{
  let code=roomCode();while(rooms.has(code))code=roomCode();
  const room=freshRoom(code,socket.id);
  room.players[socket.id]={id:socket.id,name:safeName(payload.name),x:0,z:10,yaw:0,role:"Владелец"};
  rooms.set(code,room);socket.join(code);socket.data.room=code;
  ack({ok:true,state:publicState(room),id:socket.id});
  io.to(code).emit("room:players",publicState(room).players);
 });
 socket.on("room:join",(payload={},ack=()=>{})=>{
  const code=String(payload.code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
  const room=rooms.get(code);
  if(!room)return ack({ok:false,error:"Комната не найдена. Проверьте код."});
  if(Object.keys(room.players).length>=MAX_PLAYERS)return ack({ok:false,error:"В комнате уже 4 игрока."});
  const player={id:socket.id,name:safeName(payload.name),x:Math.random()*2-1,z:10,yaw:0,role:"Сотрудник"};
  room.players[socket.id]=player;socket.join(code);socket.data.room=code;
  ack({ok:true,state:publicState(room),id:socket.id});
  io.to(code).emit("room:players",publicState(room).players);
  socket.to(code).emit("player:joined",player);
 });
 socket.on("player:update",state=>{
  const code=socket.data.room,room=rooms.get(code),p=room?.players[socket.id];if(!p)return;
  p.x=Number(state.x)||0;p.z=Number(state.z)||0;p.yaw=Number(state.yaw)||0;
  socket.to(code).emit("player:update",{...p});
 });
 socket.on("world:action",(action,ack=()=>{})=>{
  const code=socket.data.room,room=rooms.get(code);if(!room)return ack({ok:false});
  if(!action||typeof action!=="object")return ack({ok:false});
  if(action.type==="buy"){
   const cost=Math.max(0,Math.min(100000,Number(action.cost)||0));
   if(room.cash<cost)return ack({ok:false,error:"Недостаточно денег"});
   room.cash-=cost;
   const item={id:Date.now()+Math.random(),kind:String(action.kind||"shelf"),x:Math.max(-15,Math.min(15,Number(action.x)||0)),z:Math.max(-13,Math.min(13,Number(action.z)||0)),rotation:Number(action.rotation)||0};
   room.items.push(item);io.to(code).emit("world:event",{type:"furniture",item});room.sales=room.sales||0;
  }else if(action.type==="delivery"){
   if(room.cash<1000)return ack({ok:false,error:"Недостаточно денег"});
   room.cash-=1000;room.stock+=45;io.to(code).emit("world:event",{type:"state",state:publicState(room)});
  }else if(action.type==="restock"){
   const amount=Math.min(8,room.stock);if(!amount)return ack({ok:false,error:"На складе нет товаров"});
   room.stock-=amount;io.to(code).emit("world:event",{type:"restock",amount,state:publicState(room)});
  }else if(action.type==="sale"){
   if(room.stock<1)return ack({ok:false,error:"Товары закончились"});
   room.stock--;room.cash+=220;room.sales++;io.to(code).emit("world:event",{type:"state",state:publicState(room)});
  }
  ack({ok:true,state:publicState(room)});
 });
 socket.on("disconnect",()=>{
  const code=socket.data.room,room=rooms.get(code);if(!room)return;
  delete room.players[socket.id];socket.to(code).emit("player:left",socket.id);
  io.to(code).emit("room:players",Object.values(room.players));
  if(!Object.keys(room.players).length)rooms.delete(code);
 });
});
const port=process.env.PORT||3000;
server.listen(port,()=>console.log("Superstore online server listening on "+port));
