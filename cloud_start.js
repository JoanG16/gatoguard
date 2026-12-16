const { spawn } = require('child_process');

const services = [
  { script: 'server.js', flag: 'RUN_HTTP_SERVER', defaultEnabled: true },
  { script: 'index.js', flag: 'RUN_MQTT_CONSUMER', defaultEnabled: true },
  { script: 'zone_detector.js', flag: 'RUN_ZONE_DETECTOR', defaultEnabled: true },
  { script: 'anomaly_detector.js', flag: 'RUN_ANOMALY_DETECTOR', defaultEnabled: true },
  { script: 'routine_learning_scheduler.js', flag: 'RUN_ROUTINE_SCHEDULER', defaultEnabled: true },
];

const enabledServices = services.filter(({ flag, defaultEnabled }) => {
  const value = process.env[flag];
  return value == null ? defaultEnabled : value.toLowerCase() === 'true';
});

if (enabledServices.length === 0) {
  throw new Error('No hay procesos habilitados en cloud_start.js.');
}

const children = new Map();
let shuttingDown = false;

function startService(service) {
  const child = spawn(process.execPath, [service.script], { stdio: 'inherit', env: process.env });
  children.set(service.script, child);
  child.on('exit', (code, signal) => {
    if (children.get(service.script) === child) children.delete(service.script);
    if (shuttingDown) return;
    if (code !== 0) {
      console.error(`[CLOUD] ${service.script} terminó con código ${code || signal}. Se reinicia en 3s.`);
    } else {
      console.log(`[CLOUD] ${service.script} salió. Se reinicia en 3s.`);
    }
    setTimeout(() => {
      if (!shuttingDown) startService(service);
    }, 3000);
  });
}

enabledServices.forEach(startService);

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  const running = [...children.values()];
  running.forEach(child => child.kill(signal));
  const forceTimer = setTimeout(() => {
    running.forEach(child => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    });
    process.exit(0);
  }, 15000);
  Promise.all(running.map(child => new Promise(resolve => {
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once('close', resolve);
  }))).then(() => {
    clearTimeout(forceTimer);
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
