import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
export const kinds=['scene','dialogue','character','event','object','location','music','motif','mystery','document','mission','fact','chapter'];
export const relations=['foreshadowing','payoff','callback','contradiction','motif','evidence','causality','relationship'];
export const draftSchema=z.object({kind:z.enum(kinds),title:z.string().trim().min(1).max(300),body:z.string().trim().min(1).max(50000)});
export const referenceSchema=z.object({source:z.string().uuid(),target:z.string().uuid(),kind:z.enum(relations),rationale:z.string().trim().min(1).max(5000)});
export function makeServer(store,{canPropose=false}={}) {
 const server=new McpServer({name:'logos',version:'0.2.0'});
 const id=z.string().uuid();
 const wrap=fn=>async args=>{try{return {content:[{type:'text',text:JSON.stringify(fn(args))}]};}catch(e){return {isError:true,content:[{type:'text',text:String(e.message)}]};}};
 function tool(name,description,schema,fn,write=false){
  server.registerTool(name,{description,inputSchema:schema,annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{securitySchemes:[{type:'oauth2',scopes:write?['logos.read','logos.propose']:['logos.read']}]}},wrap(fn));
 }
 tool('search_nodes','Search narrative drafts',{query:z.string().min(1).max(500),limit:z.number().int().min(1).max(100).optional()},a=>store.search(a.query,a.limit));
 tool('get_node','Read a narrative node',{id},a=>store.getNode(a.id));
 tool('get_connections','Read adjacent references',{id},a=>store.neighbors(a.id));
 tool('get_revision_history','Read historical versions',{id},a=>store.history(a.id));
 tool('narrative_stats','Count drafts and approved references separately',{},()=>store.stats());
 if(canPropose){
  tool('create_draft','Create a narrative draft, not approved canon',draftSchema.shape,a=>store.addNode(a),true);
  tool('propose_reference','Propose a connection for human review',referenceSchema.shape,a=>store.propose(a),true);
 }
 return server;
}
