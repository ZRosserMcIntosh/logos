import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';

export class Store {
  constructor(path = ':memory:') {
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS nodes(id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS edges(id TEXT PRIMARY KEY, source TEXT NOT NULL REFERENCES nodes(id), target TEXT NOT NULL REFERENCES nodes(id), kind TEXT NOT NULL, rationale TEXT NOT NULL, source_revision INTEGER NOT NULL, target_revision INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'proposed', UNIQUE(source,target,kind), CHECK(source<>target));
      CREATE INDEX IF NOT EXISTS edges_target ON edges(target);
      CREATE INDEX IF NOT EXISTS edges_status ON edges(status);
      CREATE TABLE IF NOT EXISTS revisions(node_id TEXT NOT NULL REFERENCES nodes(id), revision INTEGER NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(node_id,revision));
      CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY, edge_id TEXT NOT NULL REFERENCES edges(id), decision TEXT NOT NULL, reviewer TEXT NOT NULL, saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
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
  list(limit=100,offset=0) { return this.db.prepare('SELECT * FROM nodes ORDER BY rowid LIMIT ? OFFSET ?').all(limit,offset); }
  graph(limit=100,offset=0) {
    return this.db.prepare('SELECT rowid AS position,id,kind,title,revision FROM nodes ORDER BY rowid LIMIT ? OFFSET ?').all(limit,offset);
  }
  graphEdges(limit=1000,offset=0) {
    return this.db.prepare('SELECT e.*,a.rowid AS source_position,b.rowid AS target_position FROM edges e JOIN nodes a ON a.id=e.source JOIN nodes b ON b.id=e.target ORDER BY e.rowid LIMIT ? OFFSET ?').all(limit,offset);
  }
  revise({id,expectedRevision,title,body}) {
    if(!title.trim() || !body.trim()) throw new Error('Title and body required');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const before=this.getNode(id);
      if(!before || before.revision!==expectedRevision) throw new Error('Revision conflict; reload first');
      this.db.prepare('INSERT INTO revisions(node_id,revision,title,body) VALUES(?,?,?,?)').run(id,before.revision,before.title,before.body);
      this.db.prepare('UPDATE nodes SET title=?,body=?,revision=revision+1 WHERE id=?').run(title,body,id);
      this.db.prepare("UPDATE edges SET status='stale' WHERE (source=? OR target=?) AND status IN ('approved','proposed')").run(id,id);
      this.db.exec('COMMIT'); return this.getNode(id);
    } catch(e) { this.db.exec('ROLLBACK'); throw e; }
  }
  history(id) { return this.db.prepare('SELECT * FROM revisions WHERE node_id=? ORDER BY revision DESC').all(id); }
  review({id,decision,reviewer='local-author'}) {
    if(!['approved','rejected'].includes(decision)) throw new Error('Invalid decision');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const e=this.db.prepare('SELECT * FROM edges WHERE id=?').get(id);
      if(!e || !['proposed','stale'].includes(e.status)) throw new Error('Reference is not pending review');
      const a=this.getNode(e.source), b=this.getNode(e.target);
      this.db.prepare('UPDATE edges SET status=?,source_revision=?,target_revision=? WHERE id=?').run(decision,a.revision,b.revision,id);
      this.db.prepare('INSERT INTO reviews(edge_id,decision,reviewer) VALUES(?,?,?)').run(id,decision,reviewer);
      this.db.exec('COMMIT'); return this.db.prepare('SELECT * FROM edges WHERE id=?').get(id);
    } catch(e) { this.db.exec('ROLLBACK'); throw e; }
  }
  close(){this.db.close();}
}
