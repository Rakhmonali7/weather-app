import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { geocodeCity, getHourlyTemperature } from './openMeteo.js';
import { Cache, MemoryCache, RedisCache } from './cache.js';
import { WeatherResponse } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8080);
const TTL_SECONDS = Number(process.env.TTL_SECONDS || 900);
const REDIS_URL = process.env.REDIS_URL;

let cache: Cache;
if (REDIS_URL) { console.log('[cache] Redis'); cache = new RedisCache(REDIS_URL); }
else { console.log('[cache] Memory'); cache = new MemoryCache(); }

function sendJSON(res: http.ServerResponse, code:number, obj:any){
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(obj));
}
function serveStatic(res: http.ServerResponse, p: string){
  return fs.readFile(p).then(buf=>{
    const ext = path.extname(p).slice(1);
    const type = ext==='html'?'text/html': ext==='css'?'text/css': ext==='js'?'application/javascript':'application/octet-stream';
    res.writeHead(200, {'Content-Type': type});
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  try{
    const url = new URL(req.url||'/', `http://${req.headers.host}`);

    if(req.method==='GET' && (url.pathname==='/'||url.pathname==='/index.html')){
      const p = path.join(__dirname, '..', 'public', 'index.html'); return serveStatic(res, p);
    }
    if(req.method==='GET' && url.pathname.startsWith('/static/')){
      const rel = url.pathname.replace('/static/',''); const p = path.join(__dirname, '..', 'public', rel); return serveStatic(res, p);
    }

    if(req.method==='GET' && url.pathname==='/weather'){
      const city = url.searchParams.get('city')?.trim();
      if(!city) return sendJSON(res,400,{error:'city_required'});

      const key = `weather:${city.toLowerCase()}`;
      const cached = await cache.get(key);
      if(cached){
        const obj: WeatherResponse = JSON.parse(cached);
        obj.source = 'cache';
        return sendJSON(res,200,obj);
      }

      const geo = await geocodeCity(city);
      if(!geo) return sendJSON(res,404,{error:'city_not_found'});

      const fc = await getHourlyTemperature(geo.latitude, geo.longitude);
      const hours = fc.time.slice(0,24).map((t,i)=>({ time:t, temperature: fc.temperature_2m[i] }));

      const payload: WeatherResponse = { city: geo.name, latitude: geo.latitude, longitude: geo.longitude, hours, source: 'api' };
      await cache.set(key, JSON.stringify(payload), TTL_SECONDS);
      return sendJSON(res,200,payload);
    }

    if(req.method==='GET' && url.pathname==='/health'){ return sendJSON(res,200,{ok:true}); }

    res.writeHead(404, {'Content-Type':'application/json'}); res.end(JSON.stringify({error:'not_found'}));
  }catch(e:any){
    sendJSON(res,500,{error:'server_error',message:e?.message||String(e)});
  }
});

server.listen(PORT, ()=>{ console.log(`Weather service on http://localhost:${PORT}`)});
