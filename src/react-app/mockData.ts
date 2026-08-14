/**
 * mockData.ts — seeded fixtures covering every path in the PRD.
 * Delete or replace when the live source is wired. Shape must stay identical.
 */

import type { CatalogTool, SoftwareRequest, Decision, LedgerRow } from './domain';

const catalog: CatalogTool[] = [
  { id: "CAT-001", tool: "Nearpod", vendor: "Nearpod", category: "Engagement / Presentation",
    endorsed: true, divisions: "MS, US", seats: "Academy-wide", note: "Seats available", dpa: "Signed - on file" },
  { id: "CAT-002", tool: "Pear Deck", vendor: "GoGuardian", category: "Engagement / Presentation",
    endorsed: false, divisions: "US", seats: "12 seats", note: "Overlaps Nearpod — not endorsed", dpa: "Missing" },
  { id: "CAT-003", tool: "Canva for Education", vendor: "Canva", category: "Design / Creation",
    endorsed: true, divisions: "All", seats: "Academy-wide", note: "Free for verified educators", dpa: "Signed - on file" },
  { id: "CAT-004", tool: "Book Creator", vendor: "Red Jumper", category: "Design / Creation",
    endorsed: true, divisions: "PS, LS", seats: "180 seats", note: "", dpa: "Signed - on file" },
  { id: "CAT-005", tool: "Gizmos", vendor: "ExploreLearning", category: "STEM / Simulation",
    endorsed: false, divisions: "—", seats: "—", note: "Under review", dpa: "Unknown" },
  { id: "CAT-006", tool: "PhET Simulations", vendor: "University of Colorado", category: "STEM / Simulation",
    endorsed: true, divisions: "MS, US", seats: "Free", note: "No login required", dpa: "Not required" },
  { id: "CAT-007", tool: "Desmos", vendor: "Desmos Studio", category: "STEM / Simulation",
    endorsed: true, divisions: "MS, US", seats: "Free", note: "", dpa: "Signed - on file" },
  { id: "CAT-008", tool: "Padlet", vendor: "Padlet", category: "Collaboration",
    endorsed: true, divisions: "All", seats: "Academy-wide", note: "", dpa: "Signed - on file" },
  { id: "CAT-009", tool: "Flip", vendor: "Microsoft", category: "Collaboration",
    endorsed: false, divisions: "—", seats: "—", note: "Discontinued by Microsoft", dpa: "Not required" },
  { id: "CAT-010", tool: "Seesaw", vendor: "Seesaw Learning", category: "Portfolio / Feedback",
    endorsed: true, divisions: "PS, LS, WN", seats: "Academy-wide", note: "", dpa: "Signed - on file" },
  { id: "CAT-011", tool: "Epic!", vendor: "Epic Creations", category: "Literacy",
    endorsed: true, divisions: "PS, LS", seats: "Academy-wide", note: "", dpa: "Requested" },
  { id: "CAT-012", tool: "Newsela", vendor: "Newsela", category: "Literacy",
    endorsed: false, divisions: "MS", seats: "40 seats", note: "Department-funded, MS only", dpa: "Signed - on file" },
  { id: "CAT-013", tool: "Quizizz", vendor: "Quizizz Inc.", category: "Assessment",
    endorsed: false, divisions: "—", seats: "—", note: "Denied Nov 2025 — overlaps Kahoot!", dpa: "Unknown" },
  { id: "CAT-014", tool: "Kahoot!", vendor: "Kahoot! ASA", category: "Assessment",
    endorsed: true, divisions: "All", seats: "Academy-wide", note: "", dpa: "Signed - on file" },
  { id: "CAT-015", tool: "Blooket", vendor: "Blooket", category: "Assessment",
    endorsed: false, divisions: "—", seats: "—", note: "Registered by teacher; no DPA", dpa: "Missing" },
];
const requests: SoftwareRequest[] = [
  { id: 'REQ-0007', tool: 'Gizmos', vendor: 'ExploreLearning',
    requester: 'Jane Doe', email: 'jane.doe@woodward.edu',
    division: 'Middle School', dept: '6th Grade Science', type: 'New tool',
    purpose: 'Interactive science simulations for units on force and motion.',
    submitted: '2026-08-10',
    studentLogins: true, studentData: false, sso: true, endorsedAlt: 'PhET Simulations',
    paid: 'Paid', cost: 1200, seats: 120, owner: 'Department',
    lane: 'Elevated', priorDecision: null,
    contestedSince: '2026-08-13', resolutionMode: 'Direct (two gates)' },

  { id: 'REQ-0006', tool: 'Quizizz', vendor: 'Quizizz Inc.',
    requester: 'Marcus Hall', email: 'marcus.hall@woodward.edu',
    division: 'Upper School', dept: 'US History', type: 'New tool',
    purpose: 'Formative quizzes with instant feedback during review days.',
    submitted: '2026-08-09',
    studentLogins: true, studentData: false, sso: false, endorsedAlt: 'Kahoot!',
    paid: 'Freemium', cost: 0, seats: 95, owner: 'Individual',
    lane: 'Elevated',
    priorDecision: { date: '2025-11-04', reason: 'Duplicate of endorsed tool',
                     expires: '2027-11-04' } },

  { id: 'REQ-0005', tool: 'Book Creator', vendor: 'Red Jumper',
    requester: 'Alicia Reyes', email: 'alicia.reyes@woodward.edu',
    division: 'Lower School', dept: '4th Grade', type: 'Additional seats',
    purpose: 'Thirty more seats so the whole grade can publish digital books.',
    submitted: '2026-08-08',
    studentLogins: false, studentData: false, sso: false, endorsedAlt: null,
    paid: 'Paid', cost: 340, seats: 30, owner: 'Grade Level',
    lane: 'Standard', priorDecision: null },

  { id: 'REQ-0004', tool: 'Pear Deck', vendor: 'GoGuardian',
    requester: 'Tom Whitfield', email: 'tom.whitfield@woodward.edu',
    division: 'Upper School', dept: 'Math', type: 'New tool',
    purpose: 'Slide-based checks for understanding.',
    submitted: '2026-08-06',
    studentLogins: false, studentData: false, sso: false, endorsedAlt: 'Nearpod',
    paid: 'Paid', cost: 149, seats: 1, owner: 'Individual',
    lane: 'Endorsed match', priorDecision: null },

  { id: 'REQ-0003', tool: 'Newsela', vendor: 'Newsela',
    requester: 'Priya Raman', email: 'priya.raman@woodward.edu',
    division: 'Middle School', dept: 'ELA', type: 'Renewal',
    purpose: 'Leveled nonfiction articles, used daily in 7th grade ELA.',
    submitted: '2026-08-04',
    studentLogins: false, studentData: false, sso: false, endorsedAlt: null,
    paid: 'Paid', cost: 2400, seats: 40, owner: 'Department',
    lane: 'Standard', priorDecision: null },

  { id: 'REQ-0002', tool: 'Blooket', vendor: 'Blooket',
    requester: 'Dana Okafor', email: 'dana.okafor@woodward.edu',
    division: 'Primary School', dept: '3rd Grade',
    type: 'Registering a tool I already use',
    purpose: 'Free review games; students join with a code and a nickname.',
    submitted: '2026-07-30',
    studentLogins: true, studentData: true, sso: false, endorsedAlt: 'Kahoot!',
    paid: 'Free', cost: 0, seats: 22, owner: 'Individual',
    lane: 'Elevated', priorDecision: null,
    statusOverride: 'Blocked — awaiting vendor agreement' },

  { id: 'REQ-0001', tool: 'Desmos', vendor: 'Desmos Studio',
    requester: 'Ken Ito', email: 'ken.ito@woodward.edu',
    division: 'Upper School', dept: 'Math', type: 'New tool',
    purpose: 'Graphing activities for Algebra II.',
    submitted: '2026-07-22',
    studentLogins: false, studentData: false, sso: false, endorsedAlt: 'Desmos',
    paid: 'Free', cost: 0, seats: 60, owner: 'Individual',
    lane: 'Endorsed match', priorDecision: null },
];

const decisions: Decision[] = [
  { id: 'DEC-0001', req: 'REQ-0007', gate: 'Academic Software', reviewer: 'Bob Petitto',
    decision: 'Recommend with conditions', reason: 'Meets need - no objection',
    note: 'PhET covers some units but not the guided-inquiry sequence. Recommend a one-semester pilot with a named owner.',
    date: '2026-08-12', recordedMethod: 'App' },
  { id: 'DEC-0002', req: 'REQ-0007', gate: 'IT', reviewer: 'IT Reviewer',
    decision: 'Deny', reason: 'Privacy / DPA gap',
    note: 'No signed DPA on file, and Clever rostering would expose the full MS directory.',
    date: '2026-08-13', revisitAfter: '2028-08-13', recordedMethod: 'Meeting / verbal',
    recordedBy: 'Bob Petitto' },
  { id: 'DEC-0003', req: 'REQ-0006', gate: 'Academic Software', reviewer: 'Bob Petitto',
    decision: 'Do not recommend', reason: 'Duplicate of endorsed tool',
    note: 'Kahoot! is licensed academy-wide and does this. Denied on the same grounds in Nov 2025.',
    date: '2026-08-11', recordedMethod: 'App' },
  { id: 'DEC-0004', req: 'REQ-0005', gate: 'Building Admin', reviewer: 'LS Principal',
    decision: 'Approve', reason: 'Meets need - no objection',
    note: 'Grade-level budget covers it.', date: '2026-08-09', recordedMethod: 'App' },
  { id: 'DEC-0005', req: 'REQ-0004', gate: 'Academic Software', reviewer: 'Bob Petitto',
    decision: 'Do not recommend', reason: 'Duplicate of endorsed tool',
    note: 'Nearpod is licensed academy-wide with seats free. Offered to set Tom up this week.',
    date: '2026-08-07', recordedMethod: 'App' },
  { id: 'DEC-0006', req: 'REQ-0003', gate: 'Building Admin', reviewer: 'MS Principal',
    decision: 'Approve', reason: 'Meets need - no objection', date: '2026-08-05',
    recordedMethod: 'App' },
  { id: 'DEC-0007', req: 'REQ-0003', gate: 'Academic Software', reviewer: 'Bob Petitto',
    decision: 'Recommend', reason: 'Meets need - no objection',
    note: 'Usage data supports renewal — 38 of 40 seats active.', date: '2026-08-05',
    recordedMethod: 'App' },
  { id: 'DEC-0008', req: 'REQ-0001', gate: 'Academic Software', reviewer: 'Bob Petitto',
    decision: 'Recommend', reason: 'Meets need - no objection',
    note: 'Already endorsed and free. No purchase needed — access granted.',
    date: '2026-07-23', recordedMethod: 'App' },
];

const ledger: LedgerRow[] = [
  { id: 'LED-0001', fy: 'FY2025-26', tool: 'Canva for Education', unit: 'Academy',
    division: 'Academy-wide', owner: 'Academic Technology', chargeCode: 'AS-1000',
    amount: 3600, seats: 900, source: 'Institutional', renewal: '2026-08-01',
    autoRenew: true, dpa: 'Signed - on file', confidence: 'Verified', decision: 'Renew' },
  { id: 'LED-0002', fy: 'FY2025-26', tool: 'Canva for Education', unit: 'Individual',
    division: 'Lower School', dept: '4th Grade', owner: 'A. Teacher',
    amount: 120, seats: 1, source: 'Individual/Teacher', renewal: '2026-09-14',
    autoRenew: true, dpa: 'Unknown', confidence: 'Inferred from P-card',
    decision: 'Consolidate into existing license' },
  { id: 'LED-0003', fy: 'FY2025-26', tool: 'Nearpod', unit: 'Academy',
    division: 'Academy-wide', owner: 'Academic Technology', amount: 8200, seats: 1100,
    source: 'Institutional', renewal: '2026-07-15', autoRenew: true,
    dpa: 'Signed - on file', confidence: 'Verified', decision: 'Renew' },
  { id: 'LED-0004', fy: 'FY2025-26', tool: 'Pear Deck', unit: 'Individual',
    division: 'Upper School', owner: 'T. Whitfield', amount: 149, seats: 1,
    source: 'Individual/Teacher', renewal: '2026-08-20', autoRenew: true,
    dpa: 'Missing', confidence: 'Inferred from P-card', decision: 'Sunset' },
  { id: 'LED-0005', fy: 'FY2025-26', tool: 'Newsela', unit: 'Department',
    division: 'Middle School', dept: 'ELA', owner: 'MS ELA', amount: 2400, seats: 40,
    source: 'Department', renewal: '2026-09-01', dpa: 'Signed - on file',
    confidence: 'Verified', decision: 'TBD', linkedRequestId: 'REQ-0003' },
  { id: 'LED-0006', fy: 'FY2024-25', tool: 'Nearpod', unit: 'Academy',
    division: 'Academy-wide', owner: 'Academic Technology', amount: 7600, seats: 1100,
    source: 'Institutional', dpa: 'Signed - on file', confidence: 'Verified',
    decision: 'Renew' },
  { id: 'LED-0007', fy: 'FY2024-25', tool: 'Seesaw', unit: 'Division',
    division: 'Primary School', owner: 'PS Office', amount: 4100, seats: 420,
    source: 'Institutional', dpa: 'Signed - on file', confidence: 'Verified',
    decision: 'Renew' },
  { id: 'LED-0008', fy: 'FY2025-26', tool: 'Seesaw', unit: 'Division',
    division: 'Primary School', owner: 'PS Office', amount: 4400, seats: 420,
    source: 'Institutional', renewal: '2026-08-10', autoRenew: true,
    dpa: 'Signed - on file', confidence: 'Verified', decision: 'Renew' },
  { id: 'LED-0009', fy: 'FY2025-26', tool: 'Epic!', unit: 'Division',
    division: 'Lower School', owner: 'LS Office', amount: 1950, seats: 300,
    source: 'Institutional', renewal: '2026-10-01', dpa: 'Requested',
    confidence: 'Verified', decision: 'TBD' },
  { id: 'LED-0010', fy: 'FY2025-26', tool: 'Blooket', unit: 'Individual',
    division: 'Primary School', owner: 'D. Okafor', amount: 0, seats: 22,
    source: 'Free/No-Cost', dpa: 'Missing', confidence: 'Self-reported',
    decision: 'TBD', linkedRequestId: 'REQ-0002' },
  { id: 'LED-0011', fy: 'FY2024-25', tool: 'Epic!', unit: 'Division',
    division: 'Lower School', owner: 'LS Office', amount: 1800, seats: 300,
    source: 'Institutional', dpa: 'Requested', confidence: 'Verified',
    decision: 'Renew' },
];

export const MOCK = {
  catalog, requests, decisions, ledger,
  me: { email: 'bob.petitto@woodward.edu', role: 'Academic Software',
        division: 'Academy-wide' },

  /** Mock writes so the UI can be exercised end-to-end with no backend. */
  __apply(action: string, payload: any) {
    if (action === 'saveDecision') {
      decisions.push({ id: `DEC-${String(decisions.length + 1).padStart(4, '0')}`,
                       ...payload });
    }
    if (action === 'submitRequest') {
      requests.unshift({ id: `REQ-${String(requests.length + 1).padStart(4, '0')}`,
                         ...payload });
    }
    if (action === 'setOverride') {
      const r = requests.find(x => x.id === payload.requestId);
      if (r) r.statusOverride = payload.status;
    }
    if (action === 'confirmRenewal') {
      const l = ledger.find(x => x.id === payload.ledgerId);
      if (l) l.decision = payload.decision;
    }
  },
};
