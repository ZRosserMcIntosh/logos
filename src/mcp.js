import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Store } from './store.js';
import { makeServer } from './tools.js';
const path=process.env.LOGOS_DB;
if(!path) throw new Error('Set LOGOS_DB to a private local database path');
const store=new Store(path);
await makeServer(store,{canPropose:true}).connect(new StdioServerTransport());
