import { createServer } from 'node:http';
import { createRemoteJWKSet,jwtVerify } from 'jose';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { Store } from './store.js';
import { makeServer } from './tools.js';
const {LOGOS_DB,LOGOS_ISSUER,LOGOS_JWKS_URL,LOGOS_RESOURCE,LOGOS_ALLOWED_SUBJECTS}=process.env;
if(![LOGOS_DB,LOGOS_ISSUER,LOGOS_JWKS_URL,LOGOS_RESOURCE,LOGOS_ALLOWED_SUBJECTS].every(Boolean)) throw new Error('Remote configuration incomplete');
for(const u of [LOGOS_ISSUER,LOGOS_JWKS_URL,LOGOS_RESOURCE]) if(new URL(u).protocol!=='https:') throw new Error('HTTPS required');
const resource=new URL(LOGOS_RESOURCE);
if(resource.pathname!=='/mcp'||resource.search||resource.hash) throw new Error('Resource must be HTTPS origin + /mcp');
const metadata=resource.origin+'/.well-known/oauth-protected-resource';
const jwks=createRemoteJWKSet(new URL(LOGOS_JWKS_URL));
const allowed=new Set(LOGOS_ALLOWED_SUBJECTS.split(',').map(s=>s.trim()).filter(Boolean));
const store=new Store(LOGOS_DB);
const send=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
const challenge=(res,status,error)=>{res.setHeader('WWW-Authenticate','Bearer resource_metadata="'+metadata+'", scope="logos.read", error="'+error+'"');send(res,status,{error});};
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/.well-known/oauth-protected-resource'&&req.method==='GET')return send(res,200,{resource:LOGOS_RESOURCE,authorization_servers:[LOGOS_ISSUER],scopes_supported:['logos.read','logos.propose'],bearer_methods_supported:['header']});
  if(req.url!=='/mcp')return send(res,404,{error:'not_found'});
  if(req.headers.origin&&req.headers.origin!==resource.origin)return send(res,403,{error:'origin_denied'});
  const match=/^Bearer ([^ ]+)$/i.exec(req.headers.authorization||'');
  if(!match)return challenge(res,401,'invalid_token');
  let p;
  try{({payload:p}=await jwtVerify(match[1],jwks,{issuer:LOGOS_ISSUER,audience:LOGOS_RESOURCE,algorithms:['RS256','ES256'],requiredClaims:['exp','sub']}));}catch{return challenge(res,401,'invalid_token');}
  const scopes=new Set(typeof p.scope==='string'?p.scope.split(/\s+/):[]);
  if(!allowed.has(p.sub)||!scopes.has('logos.read'))return challenge(res,403,'insufficient_scope');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return send(res,405,{error:'method_not_allowed'});}
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,{error:'unsupported_media_type'});
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>256000){res.writeHead(413);res.end();return;}chunks.push(chunk);}
  let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return send(res,400,{error:'invalid_json'});}
  const mcp=makeServer(store,{canPropose:scopes.has('logos.propose')});
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  res.on('close',()=>{void mcp.close();});
  await mcp.connect(transport);await transport.handleRequest(req,res,body);
 }catch(e){console.error('Remote MCP error:',e.name);if(!res.headersSent)send(res,500,{error:'internal_error'});else res.end();}
});
server.requestTimeout=15000;
server.listen(Number(process.env.LOGOS_REMOTE_PORT||8788),'127.0.0.1',()=>console.error('LOGOS remote MCP listening behind HTTPS proxy'));
