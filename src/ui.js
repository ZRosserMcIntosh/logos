import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { Store } from './store.js';
import { draftSchema,referenceSchema } from './tools.js';
import { z } from 'zod';
if(!process.env.LOGOS_DB)throw new Error('Set LOGOS_DB');
const store=new Store(process.env.LOGOS_DB);
const port=Number(process.env.LOGOS_UI_PORT||8787), origin='http://127.0.0.1:'+port;
const assets={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']};
const send=(res,status,x)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(x));};
const server=createServer(async(req,res)=>{
 try{
  if(req.headers.host!=='127.0.0.1:'+port)return send(res,403,{error:'Host denied'});
  const u=new URL(req.url,origin);
  if(req.method==='GET'&&assets[u.pathname]){
   const [file,type]=assets[u.pathname];res.writeHead(200,{'Content-Type':type,'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});return res.end(readFileSync(new URL('../web/'+file,import.meta.url)));
  }
  if(req.method==='GET'){
   if(u.pathname==='/api/state')return send(res,200,{stats:store.stats(),nodes:store.list(200),graph:store.graph(2000),edges:store.graphEdges(5000)});
   if(u.pathname==='/api/history')return send(res,200,store.history(u.searchParams.get('id')));
   return send(res,404,{error:'Not found'});
  }
  if(req.method!=='POST'||req.headers.origin!==origin||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(res,403,{error:'Same-origin JSON POST required'});
  let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>256000){res.writeHead(413);res.end();return;}chunks.push(c);}
  const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const id=z.string().uuid();
  if(u.pathname==='/api/node')return send(res,201,store.addNode(draftSchema.parse(body)));
  if(u.pathname==='/api/reference')return send(res,201,store.propose(referenceSchema.parse(body)));
  if(u.pathname==='/api/revise')return send(res,200,store.revise(z.object({id,expectedRevision:z.number().int().positive(),title:z.string().trim().min(1).max(300),body:z.string().trim().min(1).max(50000)}).parse(body)));
  if(u.pathname==='/api/review')return send(res,200,store.review(z.object({id,decision:z.enum(['approved','rejected'])}).parse(body)));
  return send(res,404,{error:'Not found'});
 }catch(e){if(!res.headersSent)send(res,400,{error:String(e.message)});else res.end();}
});
server.listen(port,'127.0.0.1',()=>console.error('LOGOS author workspace: '+origin));
