require('dotenv').config();

process.env.RUN_HTTP_SERVER = 'false';
process.env.RUN_MQTT_CONSUMER = 'true';
process.env.RUN_ZONE_DETECTOR = 'true';
process.env.RUN_ANOMALY_DETECTOR = 'true';
process.env.RUN_ROUTINE_SCHEDULER = 'true';
process.env.MQTT_CLIENT_ID = process.env.MQTT_CLIENT_ID || 'gatoguard-workers-pc';

console.log('[WORKERS] GatoGuard de prueba: MQTT, zona, alertas y rutina en esta PC.');
console.log('[WORKERS] Deja esta ventana abierta. En Windows: no suspender el equipo.');
console.log('[WORKERS] La web sigue en Render; no abras otro consumidor MQTT ahí.');

require('./cloud_start.js');
