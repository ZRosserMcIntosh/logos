import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';

export class Store {
  constructor(path = ':memory:') {
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS nodes(id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS edges(id TEXT PRIMARY KEY, source TEXT NOT NULL REFERENCES nodes(id), target TEXT NOT NULL REFERENCES nodes(id), kind TEXT NOT NULL, rationale TEXT NOT NULL, source_revision INTEGER NOT NULL, target_revision INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'proposed', UNIQUE(source,target,kind), CHECK(source<>target));
      CREATE INDEX IF NOT EXISTS edges_target ON edges(target);
      CREATE INDEX IF NOT EXISTS edges_status ON edges(status);`);
  }
  addNode({kind,title,body}) {
    const id=randomUUID();
    this.db.prepare('INSERT INTO nodes(id,kind,title,body) VALUES(?,?,?,?)').run(id,kind,title,body);
    return this.getNode(id);
  }
  getNode(id) { return this.db.prepare('SELECT * FROM nodes WHERE id=?').get(id) ?? null; }
  search(query,limit=30) {
    return this.db.prepare('SELECT * FROM nodes WHERE instr(lower(title || char(10) || body),lower(?))>0 ORDER BY title LIMIT ?').all(query,Math.min(100,Math.max(1,limit)));
  }
  propose({source,target,kind,rationale}) {
    const a=this.getNode(source), b=this.getNode(target);
    if(!a || !b || source===target || !rationale.trim()) throw new Error('Distinct existing endpoints and rationale required');
    const id=randomUUID();
    this.db.prepare('INSERT INTO edges(id,source,target,kind,rationale,source_revision,target_revision) VALUES(?,?,?,?,?,?,?)').run(id,source,target,kind,rationale,a.revision,b.revision);
    return this.db.prepare('SELECT * FROM edges WHERE id=?').get(id);
  }
  neighbors(id) { return this.db.prepare('SELECT * FROM edges WHERE source=? OR target=? LIMIT 200').all(id,id); }
  stats() { return {nodes:this.db.prepare('SELECT count(*) n FROM nodes').get().n, proposed:this.db.prepare("SELECT count(*) n FROM edges WHERE status='proposed'").get().n, approved:this.db.prepare("SELECT count(*) n FROM edges WHERE status='approved'").get().n, target:63779}; }
  close(){this.db.close();}
}
