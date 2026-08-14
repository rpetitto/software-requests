/**
 * Code.gs — Apps Script backend for the Academic Software Platform.
 *
 * Serves the exact JSON shape declared in src/domain.ts. If you change a field
 * name here, change it there too — that contract is the whole point.
 *
 * DEPLOY: Deploy > New deployment > Web app
 *   Execute as:      User accessing the web app   <-- required, gives real identity
 *   Who has access:  Anyone within Woodward Academy
 * Copy the /exec URL into VITE_ENDPOINT.
 */

const SHEET_ID = 'PUT_YOUR_SHEET_ID_HERE';

const TABS = {
  catalog:   'Catalog',
  requests:  'Requests',
  decisions: 'Decisions',
  ledger:    'Subscription_Ledger',
  roles:     'Roles'          // email | role | division
};

/* ----------------------------------------------------------------- routing */

function doGet(e) {
  try {
    const resource = (e && e.parameter && e.parameter.resource) || '';
    const me = whoAmI();
    if (!me) return json({ error: 'Not signed in with a Woodward account.' });

    switch (resource) {
      case 'me':        return json({ data: me });
      case 'catalog':   return json({ data: readTab('catalog') });
      case 'requests':  return json({ data: visibleRequests(me) });
      case 'decisions': return json({ data: readTab('decisions') });
      case 'ledger':    return json({ data: me.role === 'Academic Software'
                                        ? readTab('ledger') : [] });
      default:          return json({ error: 'Unknown resource: ' + resource });
    }
  } catch (err) {
    return json({ error: String(err) });
  }
}

function doPost(e) {
  try {
    const me = whoAmI();
    if (!me) return json({ error: 'Not signed in.' });
    const body = JSON.parse(e.postData.contents);
    const p = body.payload || {};

    switch (body.action) {
      case 'submitRequest':  return json(submitRequest(p, me));
      case 'saveDecision':   return json(saveDecision(p, me));
      case 'setOverride':    return json(setOverride(p, me));
      case 'confirmRenewal': return json(confirmRenewal(p, me));
      case 'upsertCatalog':  return json(upsertCatalog(p, me));
      default: return json({ error: 'Unknown action: ' + body.action });
    }
  } catch (err) {
    return json({ error: String(err) });
  }
}

const json = o => ContentService
  .createTextOutput(JSON.stringify(o))
  .setMimeType(ContentService.MimeType.JSON);

/* -------------------------------------------------------------- identity */

function whoAmI() {
  const email = Session.getActiveUser().getEmail();
  if (!email) return null;
  const rows = readTab('roles');
  const hit = rows.filter(r => String(r.email).toLowerCase() === email.toLowerCase())[0];
  return {
    email: email,
    role: hit ? hit.role : 'Faculty',
    division: hit ? hit.division : ''
  };
}

/* ------------------------------------------------------------ sheet layer */

function sheet(key) {
  return SpreadsheetApp.openById(SHEET_ID).getSheetByName(TABS[key]);
}

/** Reads a tab into objects keyed by camelCased headers. */
function readTab(key) {
  const sh = sheet(key);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(camel);
  return values.slice(1)
    .filter(row => String(row[0]).trim() !== '')
    .map(row => {
      const o = {};
      headers.forEach((h, i) => { if (h) o[h] = normalize(row[i]); });
      return o;
    });
}

function camel(h) {
  return String(h).trim()
    .replace(/[^A-Za-z0-9 ]/g, '')
    .replace(/\s+(.)/g, (_, c) => c.toUpperCase())
    .replace(/^(.)/, (_, c) => c.toLowerCase());
}

function normalize(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  if (v === 'TRUE'  || v === true)  return true;
  if (v === 'FALSE' || v === false) return false;
  return v;
}

function nextId(key, prefix) {
  const rows = readTab(key);
  const max = rows.reduce((m, r) => {
    const n = parseInt(String(r.id || r[Object.keys(r)[0]]).replace(/\D/g, ''), 10);
    return isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return prefix + '-' + String(max + 1).padStart(4, '0');
}

function appendRow(key, obj) {
  const sh = sheet(key);
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(camel);
  sh.appendRow(headers.map(h => (obj[h] === undefined ? '' : obj[h])));
}

/* ----------------------------------------------------- domain (mirrors TS) */

const LANE_GATES = {
  'Endorsed match': ['Academic Software'],
  'Standard':       ['Building Admin', 'Academic Software'],
  'Elevated':       ['Building Admin', 'Academic Software', 'IT', 'Curriculum & Instruction']
};

/** Cost is NOT an input. Risk is. */
function laneFor(r) {
  if (r.studentLogins || r.studentData || r.sso) return 'Elevated';
  if (r.endorsedAlt) return 'Endorsed match';
  return 'Standard';
}

/** The precedent check — catalog match plus decision history. */
function precedentFor(toolName) {
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const t = norm(toolName);
  const catalog = readTab('catalog');

  const exact = catalog.filter(c => norm(c.tool) === t)[0];
  let endorsedAlt = null;
  if (exact && exact.endorsed) {
    endorsedAlt = exact.tool;
  } else if (exact && exact.category) {
    const sib = catalog.filter(c => c.category === exact.category && c.endorsed)[0];
    if (sib) endorsedAlt = sib.tool;
  }

  let priorDecision = null;
  if (exact) {
    const reqs = readTab('requests').filter(r => norm(r.tool) === t).map(r => r.id);
    const denials = readTab('decisions')
      .filter(d => reqs.indexOf(d.req) > -1 &&
                   (d.decision === 'Deny' || d.decision === 'Do not recommend'))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (denials.length) {
      priorDecision = {
        date: denials[0].date,
        reason: denials[0].reason,
        expires: denials[0].revisitAfter || addMonths(denials[0].date, 24)
      };
    }
  }
  return { endorsedAlt: endorsedAlt, priorDecision: priorDecision };
}

function addMonths(iso, n) {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + n);
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

/* ------------------------------------------------------------- visibility */

function visibleRequests(me) {
  const all = readTab('requests');
  if (me.role === 'Academic Software' || me.role === 'IT' ||
      me.role === 'Curriculum & Instruction') return all;
  if (me.role === 'Building Admin')
    return all.filter(r => r.division === me.division);
  return all.filter(r => String(r.email).toLowerCase() === me.email.toLowerCase());
}

/* ----------------------------------------------------------------- writes */

function submitRequest(p, me) {
  const prec = precedentFor(p.tool);
  const req = Object.assign({}, p, {
    id: nextId('requests', 'REQ'),
    requester: p.requester || me.email,
    email: me.email,
    submitted: today(),
    endorsedAlt: prec.endorsedAlt,
    priorRequestId: p.priorRequestId || ''
  });
  req.lane = laneFor(req);
  appendRow('requests', req);
  notifyGates(req, prec);
  return { ok: true, id: req.id, lane: req.lane, precedent: prec };
}

function saveDecision(p, me) {
  const isDeny = p.decision === 'Deny' || p.decision === 'Do not recommend';
  const row = Object.assign({}, p, {
    id: nextId('decisions', 'DEC'),
    reviewer: p.reviewer || me.email,
    reviewerEmail: me.email,
    date: p.date || today(),
    recordedBy: me.email,
    recordedMethod: p.recordedMethod || 'App',
    revisitAfter: isDeny ? addMonths(p.date || today(), 24) : ''
  });
  appendRow('decisions', row);
  return { ok: true, id: row.id };
}

function setOverride(p, me) {
  updateCell('requests', p.requestId, 'statusOverride', p.status || '');
  return { ok: true };
}

function confirmRenewal(p, me) {
  updateCell('ledger', p.ledgerId, 'decision', p.decision);
  return { ok: true };
}

function upsertCatalog(p, me) {
  if (me.role !== 'Academic Software') return { error: 'Not authorized.' };
  const rows = readTab('catalog');
  if (p.id && rows.some(r => r.id === p.id)) {
    Object.keys(p).forEach(k => { if (k !== 'id') updateCell('catalog', p.id, k, p[k]); });
  } else {
    appendRow('catalog', Object.assign({}, p, { id: nextId('catalog', 'CAT') }));
  }
  return { ok: true };
}

function updateCell(key, id, field, value) {
  const sh = sheet(key);
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(camel);
  const col = headers.indexOf(camel(field));
  if (col < 0) throw new Error('No column: ' + field);
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][0]) === String(id)) {
      sh.getRange(r + 1, col + 1).setValue(value);
      return;
    }
  }
  throw new Error('No row: ' + id);
}

const today = () =>
  Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

/* ------------------------------------------------------------ notification
   The precedent warning goes in the EMAIL, not only the dashboard.
   Approvers decide from a phone. Push, don't pull. */

function notifyGates(req, prec) {
  const gates = LANE_GATES[req.lane] || [];
  const roles = readTab('roles');
  const appUrl = ScriptApp.getService().getUrl();

  let warn = '';
  if (prec.priorDecision) {
    warn += '<p style="background:#fbe5e3;border-left:4px solid #8c1d18;padding:11px 13px;margin:0 0 8px">'
         +  '<b>Previously denied ' + prec.priorDecision.date + '</b> — '
         +  prec.priorDecision.reason + '. Revisit window opens '
         +  prec.priorDecision.expires + '.</p>';
  }
  if (prec.endorsedAlt) {
    warn += '<p style="background:#fdefd9;border-left:4px solid #8a5300;padding:11px 13px;margin:0 0 8px">'
         +  '<b>Woodward already endorses ' + prec.endorsedAlt + '</b> for this need. '
         +  'Check seat availability before approving.</p>';
  }

  gates.forEach(function (gate) {
    const to = roles.filter(function (r) {
      return r.role === gate &&
             (gate !== 'Building Admin' || r.division === req.division);
    }).map(function (r) { return r.email; }).join(',');
    if (!to) return;

    const isAS = gate === 'Academic Software';
    MailApp.sendEmail({
      to: to,
      subject: '[Software request] ' + req.tool + ' — ' + req.division + ' (' + req.id + ')',
      htmlBody:
        '<div style="font-family:Montserrat,Arial,sans-serif;font-size:14px;color:#1c1b1f;max-width:600px">'
        + '<h2 style="font-family:Georgia,serif;font-weight:400;color:#9d2235;margin:0 0 4px">'
        + req.tool + '</h2>'
        + '<p style="color:#79747e;margin:0 0 14px">' + req.requester + ' · '
        + req.division + ' · ' + req.dept + ' · ' + req.lane + ' lane</p>'
        + warn
        + '<p><b>What they want to do:</b><br>' + req.purpose + '</p>'
        + '<p style="color:#49454f">Students log in: ' + (req.studentLogins ? 'Yes' : 'No')
        + ' · Needs rostering: ' + (req.sso ? 'Yes' : 'No')
        + ' · ' + (req.cost ? '$' + req.cost : 'No cost')
        + ' · ' + req.seats + ' seats</p>'
        + (isAS ? '<p style="color:#79747e;font-size:12.5px">Your review is required to '
                + 'complete but does not approve or deny the purchase.</p>' : '')
        + '<p><a href="' + appUrl + '?req=' + req.id
        + '" style="background:#9d2235;color:#fff;text-decoration:none;'
        + 'padding:11px 22px;border-radius:999px;display:inline-block;font-weight:600">'
        + 'Record your review</a></p></div>'
    });
  });
}

/** Optional: run on a time trigger to flag contested requests that are aging. */
function nudgeContested() {
  const reqs = readTab('requests');
  const decs = readTab('decisions');
  reqs.forEach(function (r) {
    if (!r.contestedSince) return;
    const days = Math.floor((new Date() - new Date(r.contestedSince)) / 86400000);
    if (days === 7 || days === 14 || days === 30) {
      MailApp.sendEmail({
        to: readTab('roles').filter(function (x) { return x.role === 'Academic Software'; })
              .map(function (x) { return x.email; }).join(','),
        subject: '[Contested ' + days + ' days] ' + r.tool + ' (' + r.id + ')',
        body: r.tool + ' has been contested since ' + r.contestedSince
              + '. Teachers tolerate "no" far better than silence.'
      });
    }
  });
}
