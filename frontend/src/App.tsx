import { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';

// CONFIGURACIÓN
const SIGNALING_SERVER = 'ws://127.0.0.1:8000/ws';
// ID único temporal para este navegador
const MY_ID = uuidv4().substring(0, 5); 

interface Message { sender: string; text: string; }

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('🔴 Desconectado (Offline)');
  const [p2pActive, setP2pActive] = useState(false);

  // Referencias para no perder conexión al renderizar
  const socket = useRef<WebSocket | null>(null);
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const dataChannel = useRef<RTCDataChannel | null>(null);

  useEffect(() => {
    connectToSignaling();
    return () => { socket.current?.close(); };
  }, []);

  // 1. CONEXIÓN AL SERVIDOR DE SEÑALES
  const connectToSignaling = () => {
    socket.current = new WebSocket(SIGNALING_SERVER);

    socket.current.onopen = () => setStatus('🟡 Conectado a Señalización (Listo)');
    
    socket.current.onmessage = async (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Alguien nos llama (Oferta)
        if (data.type === 'offer') {
          setStatus('🔵 Recibiendo llamada...');
          await handleOffer(data.offer);
        } 
        // Alguien contestó (Respuesta)
        else if (data.type === 'answer') {
          await peerConnection.current?.setRemoteDescription(new RTCSessionDescription(data.answer));
        } 
        // Rutas de red (Candidatos ICE)
        else if (data.type === 'candidate') {
          if (peerConnection.current) {
            await peerConnection.current.addIceCandidate(new RTCIceCandidate(data.candidate));
          }
        }
      } catch (e) { }
    };
  };

  // 2. PREPARAR WEB RTC (La conexión directa)
  const setupPeerConnection = () => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] // Servidor público de Google para hallar IP
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.current?.send(JSON.stringify({ type: 'candidate', candidate: event.candidate }));
      }
    };

    pc.ondatachannel = (event) => {
      setupDataChannel(event.channel);
    };

    peerConnection.current = pc;
    return pc;
  };

  const setupDataChannel = (channel: RTCDataChannel) => {
    dataChannel.current = channel;
    channel.onopen = () => {
      setStatus('🟢 TÚNEL P2P ENCRIPTADO ACTIVO');
      setP2pActive(true);
      addMsg('SYSTEM', 'Conexión directa establecida. Servidor eliminado de la ecuación.');
    };
    channel.onmessage = (e) => addMsg('Peer', e.data);
  };

  // 3. INICIAR CONEXIÓN (Llamar)
  const startConnection = async () => {
    const pc = setupPeerConnection();
    const channel = pc.createDataChannel("ghost-chat");
    setupDataChannel(channel);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socket.current?.send(JSON.stringify({ type: 'offer', offer }));
    setStatus('RTT: Buscando víctima...');
  };

  // 4. RESPONDER CONEXIÓN (Contestar)
  const handleOffer = async (offer: RTCSessionDescriptionInit) => {
    if (p2pActive) return;
    const pc = setupPeerConnection();
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    
    socket.current?.send(JSON.stringify({ type: 'answer', answer }));
  };

  const sendMessage = () => {
    if (!input || !dataChannel.current) return;
    dataChannel.current.send(input);
    addMsg('Me', input);
    setInput('');
  };

  const addMsg = (sender: string, text: string) => {
    setMessages(prev => [...prev, { sender, text }]);
  };

  return (
    <div style={{ backgroundColor: '#050505', color: '#0f0', minHeight: '100vh', padding: '20px', fontFamily: 'Courier New', display: 'flex', flexDirection: 'column' }}>
      <header style={{borderBottom: '1px solid #333', paddingBottom: '10px', marginBottom: '20px'}}>
        <h1 style={{margin: 0}}>🕸️ GHOST MESH <span style={{fontSize:'0.4em', border:'1px solid #0f0', padding:'2px 5px', borderRadius:'3px'}}>P2P v1.0</span></h1>
        <div style={{fontSize: '0.8em', color: '#666', marginTop: '5px'}}>NODE ID: {MY_ID}</div>
      </header>
      
      <div style={{ padding: '10px', border: '1px solid #333', marginBottom: '20px', backgroundColor: '#111', color: p2pActive ? '#0f0' : '#ffff00' }}>
        STATUS: {status}
      </div>

      {!p2pActive && (
        <button onClick={startConnection} style={{padding: '15px', background: '#0f0', color: 'black', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '1.2em', marginBottom: '20px'}}>
          🔗 INICIAR TÚNEL
        </button>
      )}

      <div style={{ flex: 1, border: '1px solid #333', marginBottom: '20px', padding: '15px', background: '#000', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {messages.map((m, i) => (
          <div key={i} style={{ alignSelf: m.sender === 'Me' ? 'flex-end' : 'flex-start', maxWidth: '70%' }}>
            <div style={{fontSize: '0.7em', color: '#666', marginBottom: '2px', textAlign: m.sender === 'Me' ? 'right' : 'left'}}>{m.sender}</div>
            <div style={{ background: m.sender === 'Me' ? '#0f0' : '#222', color: m.sender === 'Me' ? 'black' : '#0f0', padding: '8px 12px', borderRadius: '4px' }}>
              {m.text}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <input 
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          placeholder={p2pActive ? "Mensaje cifrado..." : "Esperando conexión..."}
          style={{ flex: 1, padding: '15px', background: '#111', border: '1px solid #333', color: 'white', fontFamily: 'Courier New', outline: 'none' }}
          disabled={!p2pActive}
        />
        <button onClick={sendMessage} disabled={!p2pActive} style={{padding: '0 30px', background: '#333', color: 'white', border: 'none', cursor: p2pActive ? 'pointer' : 'not-allowed'}}>SEND</button>
      </div>
    </div>
  );
}

export default App;