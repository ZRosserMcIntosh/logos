import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { Store } from './store.js';

const path=process.env.LOGOS_DB;
if(!path) throw new Error('Set LOGOS_DB to a private local database path');
const store=new Store(path);
const server=new McpServer({name:'logos',version:'0.1.0'});
const wrap=fn=>async args=>{try{return {content:[{type:'text',text:JSON.stringify(fn(args))}]};}catch(e){return {isError:true,content:[{type:'text',text:String(e.message)}]};}};
const id=z.string().uuid();
server.tool('search_nodes','Search narrative drafts',{query:z.string().min(1).max(500),limit:z.number().int().min(1).max(100).optional()},wrap(a=>store.search(a.query,a.limit)));
server.tool('get_node','Read a narrative node',{id},wrap(a=>store.getNode(a.id)));
server.tool('create_draft','Create a narrative draft, not approved canon',{kind:z.enum(['scene','dialogue','character','event','object','location','music','motif','mystery','document']),title:z.string().min(1).max(300),body:z.string().min(1).max(50000)},wrap(a=>store.addNode(a)));
server.tool('propose_reference','Suggest a typed narrative connection; does not approve canon',{source:id,target:id,kind:z.enum(['foreshadowing','payoff','callback','contradiction','motif','evidence','causality','relationship']),rationale:z.string().min(1).max(5000)},wrap(a=>store.propose(a)));
server.tool('get_connections','Read adjacent references',{id},wrap(a=>store.neighbors(a.id)));
server.tool('narrative_stats','Count drafts and references separately',{},wrap(()=>store.stats()));
await server.connect(new StdioServerTransport());
