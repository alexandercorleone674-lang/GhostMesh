from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from typing import List

app = FastAPI(title="Ghost Mesh Signaling")

class ConnectionManager:
    def __init__(self):
        # Lista de sockets activos (gente esperando conectar)
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"👻 [GHOST] Nuevo nodo conectado. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)
        print(f"❌ [GHOST] Nodo desconectado. Total: {len(self.active_connections)}")

    async def broadcast(self, message: str, sender: WebSocket):
        """
        Envía el mensaje (señal WebRTC) a TODOS los demás, menos al que lo envió.
        En un chat real, filtraríamos por 'Sala ID', pero para esta demo,
        todos se conectan con todos.
        """
        for connection in self.active_connections:
            if connection != sender:
                await connection.send_text(message)

manager = ConnectionManager()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Esperamos señales (Offer, Answer, ICE Candidates)
            data = await websocket.receive_text()
            
            # Rebotamos la señal a los otros pares
            # El servidor NO mira el contenido, solo lo retransmite.
            await manager.broadcast(data, websocket)
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)