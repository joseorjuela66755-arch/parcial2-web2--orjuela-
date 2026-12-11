// servicios/gateway/src/server.js
import 'dotenv/config';
import http from 'node:http';
const { default: app, proxyCore } = await import('./app.js'); // después de cargar .env

const PUERTO = Number(process.env.PORT ?? 4000);
const servidor = http.createServer(app);
servidor.on('upgrade', proxyCore.upgrade); // reenvía el upgrade de WebSocket desde la primera conexión

servidor.listen(PUERTO, () => console.log(`Gateway en http://localhost:${PUERTO}`));
