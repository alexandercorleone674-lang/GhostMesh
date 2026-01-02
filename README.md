# 🕸️ Ghost Mesh - P2P Encrypted Chat

**Ghost Mesh** is a serverless, peer-to-peer (P2P) communication tool designed for censorship resistance. It establishes a direct data tunnel between clients using **WebRTC**, ensuring that messages never persist on a central server.

![Status](https://img.shields.io/badge/Status-Operational-success)
![Tech](https://img.shields.io/badge/Protocol-WebRTC-orange)

## ⚡ Architecture

1.  **Signaling (Python FastAPI):** A lightweight WebSocket server used *only* to exchange connection metadata (SDP/ICE). It does not handle or store messages.
2.  **The Tunnel (WebRTC):** Once connected, the server is dropped. Clients communicate directly via `RTCDataChannel`.
3.  **Interface (React + Vite):** Cyberpunk-themed terminal interface for command & control.

## 🚀 Usage

1.  Start the Signaling Server: `uvicorn backend.signaling:app`
2.  Start the Client: `npm run dev`
3.  Open two tabs. Click **"INICIAR TÚNEL"**.
4.  Chat off-the-record.

---
*Developed for Educational Research on Decentralized Networks.*