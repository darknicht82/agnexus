import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Servir archivos estáticos del frontend compilado
app.use(express.static(path.join(__dirname, 'dist')));

// Posibles letras de disco en Windows
const drives = ['C:', 'D:', 'E:', 'F:', 'G:', 'H:', 'I:', 'J:', 'Z:'];

// Rutas relativas comunes
const steamPaths = [
  '\\Program Files (x86)\\Steam\\steamapps\\common\\Palworld',
  '\\SteamLibrary\\steamapps\\common\\Palworld'
];

const xboxPaths = [
  '\\XboxGames\\Palworld',
  '\\Program Files\\WindowsApps' // A veces el directorio tiene un nombre complejo aqu
];

function performDetectionAndDeploy() {
  let detectedGames = [];

  for (const drive of drives) {
    for (const sPath of steamPaths) {
      const fullPath = path.join(drive + '\\', sPath.replace(/^\\/, ''));
      if (fs.existsSync(fullPath)) {
        detectedGames.push({ type: 'Steam', path: fullPath });
      }
    }
    
    for (const xPath of xboxPaths) {
      const fullPath = path.join(drive + '\\', xPath.replace(/^\\/, ''));
      if (fs.existsSync(fullPath)) {
        const exePath = path.join(fullPath, 'Content', 'Pal', 'Binaries', 'WinGDK', 'Palworld-WinGDK-Shipping.exe');
        const exePath2 = path.join(fullPath, 'Palworld.exe');
        if (fs.existsSync(exePath) || fs.existsSync(exePath2) || fs.existsSync(path.join(fullPath, 'Content'))) {
           detectedGames.push({ type: 'Xbox', path: fullPath });
        }
      }
    }
  }

  detectedGames = detectedGames.filter((v, i, a) => a.findIndex(t => (t.path === v.path)) === i);

  detectedGames.forEach(game => {
    try {
      const isXbox = game.type === 'Xbox';
      const modBaseDir = isXbox 
        ? path.join(game.path, 'Content', 'Pal', 'Binaries', 'WinGDK', 'Mods')
        : path.join(game.path, 'Pal', 'Binaries', 'Win64', 'Mods');
        
      if (fs.existsSync(modBaseDir)) {
        const targetModDir = path.join(modBaseDir, 'Grimoire');
        const targetScriptsDir = path.join(targetModDir, 'scripts');
        
        if (!fs.existsSync(targetModDir)) fs.mkdirSync(targetModDir);
        if (!fs.existsSync(targetScriptsDir)) fs.mkdirSync(targetScriptsDir);
        
        const sourceLua = path.join('f:\\Projects\\agnexus\\Grimoire\\grimoire-ue4ss\\scripts', 'main.lua');
        if (fs.existsSync(sourceLua)) {
           fs.copyFileSync(sourceLua, path.join(targetScriptsDir, 'main.lua'));
           console.log(`[Grimoire] Auto-Deploy ejecutado con éxito en ${targetScriptsDir}`);
        }
        
        fs.writeFileSync(path.join(targetModDir, 'enabled.txt'), '');
        
        const modsTxtPath = path.join(modBaseDir, 'mods.txt');
        if (fs.existsSync(modsTxtPath)) {
          let modsTxt = fs.readFileSync(modsTxtPath, 'utf8');
          if (!modsTxt.includes('Grimoire')) {
             fs.appendFileSync(modsTxtPath, '\nGrimoire : 1\n');
          }
        }
      }
    } catch (e) {
      console.error(`Error auto-deploying to ${game.type}:`, e.message);
    }
  });

  return detectedGames;
}

app.get('/api/detect-game', (req, res) => {
  const detectedGames = performDetectionAndDeploy();
  console.log(`[Grimoire Backend] Juegos detectados: ${detectedGames.length}`);
  // Agregar log de detección
  const logPath = path.join('H:\\SteamLibrary\\steamapps\\common\\Palworld\\Pal\\Binaries\\Win64\\Mods\\Grimoire', 'grimoire_log.txt');
  const logEntry = `[${new Date().toISOString()}] Detección de juegos: ${detectedGames.length} encontrados\n`;
  fs.appendFileSync(logPath, logEntry, 'utf8');
  res.json({
    status: detectedGames.length > 0 ? 'success' : 'not_found',
    games: detectedGames
  });
});

app.post('/api/launch-game', (req, res) => {
  const { type, gamePath } = req.body;
  if (!type || !gamePath) return res.status(400).json({ error: 'Missing parameters' });

  console.log(`[Grimoire] Launching ${type} from ${gamePath}...`);
  
  // Agregar log de lanzamiento
  const logPath = path.join('H:\\SteamLibrary\\steamapps\\common\\Palworld\\Pal\\Binaries\\Win64\\Mods\\Grimoire', 'grimoire_log.txt');
  const logEntry = `[${new Date().toISOString()}] Lanzando juego ${type} desde ${gamePath}\n`;
  fs.appendFileSync(logPath, logEntry, 'utf8');
  
  if (type === 'Steam') {
    exec(`start steam://rungameid/1623730`, (error) => {
      if (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to launch Steam game' });
      }
      res.json({ status: 'launched' });
    });
  } else if (type === 'Xbox') {
    exec(`explorer.exe shell:appsFolder\\PocketpairInc.Palworld_ad4psfrxyesvt!Game`, (error) => {
      if (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to launch Xbox game' });
      }
      res.json({ status: 'launched' });
    });
  } else {
    res.status(400).json({ error: 'Unknown type' });
  }
});

app.post('/api/cheat', (req, res) => {
  const cheats = req.body;
  const ipcPath = path.join('f:\\Projects\\agnexus\\Grimoire', 'ipc.json');
  
  try {
    // Aplanamos el objeto para que el Lua lo lea fácilmente
    const flattenedCheats = {
      ...cheats.player,
      ...cheats.inventory,
      ...cheats.weapons,
      ...cheats.game,
      ...cheats.physics,
      ...cheats.stats,
      ...(cheats.externalMods || {})
    };
    fs.writeFileSync(ipcPath, JSON.stringify(flattenedCheats));
    console.log('[Grimoire] Trucos aplanados y guardados en IPC:', flattenedCheats);
    // Agregar log de confirmación
    const logPath = path.join('f:\\Projects\\agnexus\\Grimoire', 'grimoire_log.txt');
    const logEntry = `[${new Date().toISOString()}] IPC actualizado: ${JSON.stringify(flattenedCheats)}\n`;
    fs.appendFileSync(logPath, logEntry, 'utf8');
    console.log('[Grimoire] Log de IPC agregado');
    res.json({ status: 'success' });
  } catch (error) {
    console.error('Error escribiendo IPC:', error);
    res.status(500).json({ error: 'Error IPC' });
  }
});

app.get('/api/status', (req, res) => {
  exec('tasklist /FI "IMAGENAME eq Palworld-Win64-Shipping.exe"', (error, stdout) => {
    if (error) {
      console.log('[Grimoire Backend] Error al verificar estado del juego:', error.message);
      return res.json({ isRunning: false });
    }
    const isRunning = stdout.toLowerCase().includes('palworld');
    console.log(`[Grimoire Backend] Estado del juego: ${isRunning ? 'ejecutándose' : 'detenido'}`);
    res.json({ isRunning });
  });
});

app.get('/api/session', (req, res) => {
  const sessionPath = path.join('H:\\SteamLibrary\\steamapps\\common\\Palworld\\Pal\\Binaries\\Win64\\Mods\\Grimoire', 'session.json');
  try {
    if (fs.existsSync(sessionPath)) {
      const data = fs.readFileSync(sessionPath, 'utf8');
      console.log(`[Grimoire Backend] Sesión leída: ${data}`);
      res.json(JSON.parse(data));
    } else {
      console.log('[Grimoire Backend] No se encontró session.json');
      res.json({ session: "Esperando partida..." });
    }
  } catch (error) {
    console.error('[Grimoire Backend] Error leyendo session.json:', error.message);
    res.json({ session: "Esperando partida..." });
  }
});

app.get('/api/ping', (req, res) => {
  console.log('[Grimoire Backend] Ping recibido');
  res.json({ status: 'ok' });
});

app.get('/api/log', (req, res) => {
  const logPath = path.join('f:\\Projects\\agnexus\\Grimoire', 'grimoire_log.txt');
  try {
    if (fs.existsSync(logPath)) {
      const data = fs.readFileSync(logPath, 'utf8');
      console.log(`[Grimoire Backend] Log solicitado, tamaño: ${data.length} caracteres`);
      res.json({ log: data });
    } else {
      console.log('[Grimoire Backend] Log solicitado pero archivo no existe');
      res.json({ log: "No hay logs aún. El script Lua no se ha ejecutado." });
    }
  } catch (error) {
    console.error('[Grimoire Backend] Error leyendo log:', error.message);
    res.json({ log: "Error leyendo log: " + error.message });
  }
});

// Fallback para SPA: servir index.html para cualquier ruta no API
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`[Grimoire Backend] Escuchando en http://localhost:${PORT}`);
  console.log(`[Grimoire Backend] Detectando rutas de juego y ejecutando auto-deploy...`);
  performDetectionAndDeploy();

  // Crear archivo de log vacío si no existe
  const logPath = path.join('f:\\Projects\\agnexus\\Grimoire', 'grimoire_log.txt');
  if (!fs.existsSync(logPath)) {
    fs.writeFileSync(logPath, '', 'utf8');
    console.log(`[Grimoire Backend] Archivo de log creado en ${logPath}`);
  }
  // Agregar log de inicio
  const logEntry = `[${new Date().toISOString()}] Servidor Grimoire iniciado\n`;
  fs.appendFileSync(logPath, logEntry, 'utf8');
  console.log('[Grimoire Backend] Log de inicio agregado');
});
