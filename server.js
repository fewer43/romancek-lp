require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { db, statements } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const FIREADS_IP = process.env.FIREADS_IP || '51.38.159.81';
const FIREADS_OFFER_URL = process.env.FIREADS_OFFER_URL || 'https://fireads.pl/offer/YOUR_OFFER_ID';

// LTV Routing - Different offers for different segments
const LINK_A = process.env.LINK_A || 'https://fireads.pl/offer/PREMIUM_45PLUS'; // RevShare/Premium (45+)
const LINK_B = process.env.LINK_B || 'https://fireads.pl/offer/SOI_VOLUME';      // SOI/Volume (<45)

// Dashboard auth
const DASHBOARD_USER = process.env.DASHBOARD_USER || 'admin';
const DASHBOARD_PASS = process.env.DASHBOARD_PASS || 'romancek2024';

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Helper to get client IP
function getClientIP(req) {
  return req.headers['x-forwarded-for']?.split(',')[0] || 
         req.headers['x-real-ip'] || 
         req.connection.remoteAddress;
}

// ============================================
// TRACKING ENDPOINTS
// ============================================

// Track page view
app.get('/track', (req, res) => {
  const { lp, vid } = req.query;
  
  if (!lp) {
    return res.status(400).json({ error: 'Missing lp parameter' });
  }

  const visitorId = vid || uuidv4();
  const ip = getClientIP(req);
  const userAgent = req.headers['user-agent'] || '';
  const referer = req.headers['referer'] || req.query.ref || '';

  try {
    statements.insertVisitor.run(visitorId, lp, ip, userAgent, referer);
    statements.insertPageView.run(visitorId, lp);
    
    // Return 1x1 transparent pixel
    const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.set('Content-Type', 'image/gif');
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.send(pixel);
  } catch (error) {
    console.error('Track error:', error);
    res.status(500).json({ error: 'Tracking failed' });
  }
});

// Track click and redirect to offer with LTV routing
app.get('/click', (req, res) => {
  const { lp, vid, segment } = req.query;
  
  if (!lp || !vid) {
    return res.status(400).json({ error: 'Missing parameters' });
  }

  try {
    statements.insertClick.run(vid, lp);
    
    // Create SID for FireAds: lp_version + visitor_id
    const sid = `${lp}_${vid}`;
    
    // LTV Routing: 45+ goes to Link A (Premium/RevShare), <45 goes to Link B (SOI/Volume)
    let offerUrl;
    if (segment === '45plus') {
      offerUrl = LINK_A;
    } else if (segment === 'below45') {
      offerUrl = LINK_B;
    } else {
      offerUrl = FIREADS_OFFER_URL; // Default fallback
    }
    
    const redirectUrl = `${offerUrl}?sid=${encodeURIComponent(sid)}`;
    console.log(`Click: LP=${lp}, Segment=${segment}, Redirect=${redirectUrl}`);
    res.redirect(302, redirectUrl);
  } catch (error) {
    console.error('Click error:', error);
    res.redirect(302, FIREADS_OFFER_URL);
  }
});

// ============================================
// POSTBACK ENDPOINT (FireAds)
// ============================================

app.all('/postback', (req, res) => {
  const clientIP = getClientIP(req);
  
  // Security: Verify request comes from FireAds
  // In production, uncomment this check:
  // if (!clientIP.includes(FIREADS_IP)) {
  //   console.warn(`Unauthorized postback attempt from IP: ${clientIP}`);
  //   return res.status(403).json({ error: 'Unauthorized' });
  // }

  // Get parameters from GET or POST
  const params = { ...req.query, ...req.body };
  
  const {
    created,
    updated,
    amount,
    currency,
    status,
    campaign,
    country,
    sid,
    postback_id,
    ip
  } = params;

  console.log('Postback received:', params);

  if (!sid) {
    return res.status(400).json({ error: 'Missing sid parameter' });
  }

  try {
    // Parse SID to extract LP version and visitor ID
    // Format: lpVersion_visitorId
    const sidParts = sid.split('_');
    const lpVersion = sidParts[0] || 'unknown';
    const visitorId = sidParts.slice(1).join('_') || sid;

    statements.insertLead.run(
      visitorId,
      lpVersion,
      sid,
      postback_id || null,
      parseFloat(amount) || 0,
      currency || 'PLN',
      parseInt(status) || 0,
      campaign || null,
      country || null,
      ip || clientIP,
      created ? new Date(parseInt(created) * 1000).toISOString() : null,
      updated ? new Date(parseInt(updated) * 1000).toISOString() : null
    );

    console.log(`Lead recorded: LP=${lpVersion}, Visitor=${visitorId}, Amount=${amount}`);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Postback error:', error);
    res.status(500).json({ error: 'Failed to process postback' });
  }
});

// ============================================
// STATS API
// ============================================

app.get('/api/stats', (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];
  
  try {
    const views = statements.getStats.all(date);
    const clicks = statements.getClickStats.all(date);
    const leads = statements.getLeadStats.all(date);

    // Merge stats by LP version
    const lpVersions = ['v1', 'v2', 'v3', 'v4', 'v5'];
    const stats = lpVersions.map(lp => {
      const viewData = views.find(v => v.lp_version === lp) || { views: 0 };
      const clickData = clicks.find(c => c.lp_version === lp) || { clicks: 0 };
      const leadData = leads.find(l => l.lp_version === lp) || { leads: 0, revenue: 0 };
      
      const ctr = viewData.views > 0 ? ((clickData.clicks / viewData.views) * 100).toFixed(2) : 0;
      const cr = clickData.clicks > 0 ? ((leadData.leads / clickData.clicks) * 100).toFixed(2) : 0;
      
      return {
        lp_version: lp,
        views: viewData.views,
        clicks: clickData.clicks,
        leads: leadData.leads,
        revenue: leadData.revenue || 0,
        ctr: parseFloat(ctr),
        cr: parseFloat(cr)
      };
    });

    res.json({ date, stats });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

app.get('/api/stats/total', (req, res) => {
  try {
    const stats = statements.getTotalStats.all();
    
    const result = stats.map(s => ({
      ...s,
      ctr: s.total_views > 0 ? ((s.total_clicks / s.total_views) * 100).toFixed(2) : 0,
      cr: s.total_clicks > 0 ? ((s.total_leads / s.total_clicks) * 100).toFixed(2) : 0
    }));

    res.json({ stats: result });
  } catch (error) {
    console.error('Total stats error:', error);
    res.status(500).json({ error: 'Failed to get total stats' });
  }
});

app.get('/api/stats/daily', (req, res) => {
  try {
    const stats = statements.getDailyStats.all();
    res.json({ stats });
  } catch (error) {
    console.error('Daily stats error:', error);
    res.status(500).json({ error: 'Failed to get daily stats' });
  }
});

// ============================================
// LANDING PAGES
// ============================================

// Serve landing page variants (Polish)
app.get('/lp/:version', (req, res) => {
  const version = req.params.version;
  const validVersions = ['v1', 'v2', 'v3', 'v4', 'v5'];
  
  if (!validVersions.includes(version)) {
    return res.status(404).send('Landing page not found');
  }
  
  res.sendFile(path.join(__dirname, 'public', 'lp', `${version}.html`));
});

// Serve Czech LP index (random LP selector)
app.get('/lp-cz', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'lp-cz', 'index.html'));
});

// Serve Czech landing page variants
app.get('/lp-cz/:version', (req, res) => {
  const version = req.params.version;
  const validVersions = ['v1-portal', 'v2-agegate', 'v3-quiz', 'v4-chatbot', 'v5-advertorial'];
  
  if (!validVersions.includes(version)) {
    return res.status(404).send('Landing page not found');
  }
  
  res.sendFile(path.join(__dirname, 'public', 'lp-cz', `${version}.html`));
});

// Dashboard with Basic Auth
app.get('/dashboard', (req, res) => {
  const auth = req.headers.authorization;
  
  if (!auth || !auth.startsWith('Basic ')) {
    res.set('WWW-Authenticate', 'Basic realm="Dashboard"');
    return res.status(401).send('Vyžadována autorizace');
  }
  
  const credentials = Buffer.from(auth.split(' ')[1], 'base64').toString();
  const [user, pass] = credentials.split(':');
  
  if (user !== DASHBOARD_USER || pass !== DASHBOARD_PASS) {
    res.set('WWW-Authenticate', 'Basic realm="Dashboard"');
    return res.status(401).send('Nesprávné přihlašovací údaje');
  }
  
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// Root - Random LP selector for romancek.cz
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'lp-cz', 'index.html'));
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║              LP Tracker Server Running                         ║
╠════════════════════════════════════════════════════════════════╣
║  Dashboard:    http://localhost:${PORT}/dashboard                  ║
║                                                                ║
║  Polish LP:                                                    ║
║    - http://localhost:${PORT}/lp/v1 ... v5                         ║
║                                                                ║
║  Czech LP (Dating/ERO):                                        ║
║    - http://localhost:${PORT}/lp-cz/v1-portal                      ║
║    - http://localhost:${PORT}/lp-cz/v2-agegate                     ║
║    - http://localhost:${PORT}/lp-cz/v3-quiz                        ║
║    - http://localhost:${PORT}/lp-cz/v4-chatbot                     ║
║    - http://localhost:${PORT}/lp-cz/v5-advertorial                 ║
║                                                                ║
║  LTV Routing:                                                  ║
║    - 45+ segment -> LINK_A (Premium/RevShare)                  ║
║    - <45 segment -> LINK_B (SOI/Volume)                        ║
║                                                                ║
║  API: /track, /click, /postback, /api/stats                    ║
╚════════════════════════════════════════════════════════════════╝
  `);
});
