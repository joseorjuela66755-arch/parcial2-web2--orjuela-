// servicios/multas/src/server.js
import 'dotenv/config';
const { default: app } = await import('./app.js'); // después de cargar .env

const PUERTO = Number(process.env.PORT ?? 4002);
app.listen(PUERTO, (error) => {
  if (error) throw error;
  console.log(`Multas en http://localhost:${PUERTO}`);
});
