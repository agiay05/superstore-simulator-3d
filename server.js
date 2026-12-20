const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, "public")));
app.get("/", (_, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
io.on("connection", socket => {
  socket.emit("welcome", { id: socket.id });
  socket.on("player:update", state => socket.broadcast.emit("player:update", { id: socket.id, ...state }));
  socket.on("disconnect", () => socket.broadcast.emit("player:left", socket.id));
});
const port = process.env.PORT || 3000;
server.listen(port, () => console.log("Superstore server listening on " + port));
