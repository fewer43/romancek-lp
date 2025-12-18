const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'tracker.db'));

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS visitors (
    id TEXT PRIMARY KEY,
    lp_version TEXT NOT NULL,
    ip TEXT,
    user_agent TEXT,
    referer TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS page_views (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_id TEXT NOT NULL,
    lp_version TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (visitor_id) REFERENCES visitors(id)
  );

  CREATE TABLE IF NOT EXISTS clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_id TEXT NOT NULL,
    lp_version TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (visitor_id) REFERENCES visitors(id)
  );

  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_id TEXT,
    lp_version TEXT,
    sid TEXT UNIQUE,
    postback_id TEXT,
    amount REAL,
    currency TEXT,
    status INTEGER,
    campaign TEXT,
    country TEXT,
    ip TEXT,
    created_at DATETIME,
    updated_at DATETIME,
    received_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_pageviews_lp ON page_views(lp_version);
  CREATE INDEX IF NOT EXISTS idx_clicks_lp ON clicks(lp_version);
  CREATE INDEX IF NOT EXISTS idx_leads_lp ON leads(lp_version);
  CREATE INDEX IF NOT EXISTS idx_leads_sid ON leads(sid);
`);

// Prepared statements for better performance
const statements = {
  insertVisitor: db.prepare(`
    INSERT OR IGNORE INTO visitors (id, lp_version, ip, user_agent, referer)
    VALUES (?, ?, ?, ?, ?)
  `),
  
  insertPageView: db.prepare(`
    INSERT INTO page_views (visitor_id, lp_version)
    VALUES (?, ?)
  `),
  
  insertClick: db.prepare(`
    INSERT INTO clicks (visitor_id, lp_version)
    VALUES (?, ?)
  `),
  
  insertLead: db.prepare(`
    INSERT OR REPLACE INTO leads 
    (visitor_id, lp_version, sid, postback_id, amount, currency, status, campaign, country, ip, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),
  
  getStats: db.prepare(`
    SELECT 
      lp_version,
      COUNT(*) as views
    FROM page_views
    WHERE date(created_at) = date(?)
    GROUP BY lp_version
  `),
  
  getClickStats: db.prepare(`
    SELECT 
      lp_version,
      COUNT(*) as clicks
    FROM clicks
    WHERE date(created_at) = date(?)
    GROUP BY lp_version
  `),
  
  getLeadStats: db.prepare(`
    SELECT 
      lp_version,
      COUNT(*) as leads,
      SUM(amount) as revenue
    FROM leads
    WHERE date(received_at) = date(?) AND status >= 0
    GROUP BY lp_version
  `),
  
  getDailyStats: db.prepare(`
    WITH dates AS (
      SELECT date('now', '-' || n || ' days') as date
      FROM (SELECT 0 as n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 
            UNION SELECT 4 UNION SELECT 5 UNION SELECT 6)
    ),
    lp_versions AS (
      SELECT DISTINCT lp_version FROM page_views
      UNION SELECT DISTINCT lp_version FROM clicks
      UNION SELECT DISTINCT lp_version FROM leads
    )
    SELECT 
      d.date,
      lv.lp_version,
      COALESCE(pv.views, 0) as views,
      COALESCE(c.clicks, 0) as clicks,
      COALESCE(l.leads, 0) as leads,
      COALESCE(l.revenue, 0) as revenue
    FROM dates d
    CROSS JOIN lp_versions lv
    LEFT JOIN (
      SELECT date(created_at) as date, lp_version, COUNT(*) as views
      FROM page_views GROUP BY date(created_at), lp_version
    ) pv ON d.date = pv.date AND lv.lp_version = pv.lp_version
    LEFT JOIN (
      SELECT date(created_at) as date, lp_version, COUNT(*) as clicks
      FROM clicks GROUP BY date(created_at), lp_version
    ) c ON d.date = c.date AND lv.lp_version = c.lp_version
    LEFT JOIN (
      SELECT date(received_at) as date, lp_version, COUNT(*) as leads, SUM(amount) as revenue
      FROM leads WHERE status >= 0 GROUP BY date(received_at), lp_version
    ) l ON d.date = l.date AND lv.lp_version = l.lp_version
    ORDER BY d.date DESC, lv.lp_version
  `),

  getTotalStats: db.prepare(`
    SELECT 
      lp_version,
      (SELECT COUNT(*) FROM page_views WHERE lp_version = v.lp_version) as total_views,
      (SELECT COUNT(*) FROM clicks WHERE lp_version = v.lp_version) as total_clicks,
      (SELECT COUNT(*) FROM leads WHERE lp_version = v.lp_version AND status >= 0) as total_leads,
      (SELECT COALESCE(SUM(amount), 0) FROM leads WHERE lp_version = v.lp_version AND status >= 0) as total_revenue
    FROM (
      SELECT DISTINCT lp_version FROM page_views
      UNION SELECT DISTINCT lp_version FROM clicks  
      UNION SELECT DISTINCT lp_version FROM leads
    ) v
    ORDER BY lp_version
  `)
};

module.exports = { db, statements };
