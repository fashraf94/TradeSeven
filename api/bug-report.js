// api/bug-report.js
// ClashBot Bug Reporter API endpoint
// Modes: SUBMIT (POST), CLASSIFY (POST action), LIST (GET), UPDATE (POST action)
//
// Who may call (open paid routes fix, rows A1/A2, founder-approved 17 Dec 2026):
//   - every mode needs a signed-in player (requireAuth) — SUBMIT starts a paid model call;
//   - LIST, UPDATE and CLASSIFY are the founder's triage tools: the signed-in uid must be on the
//     founder list (MANDATE_FOUNDER_UIDS, the list the Mandate and Practice Field founder doors read).
//     Unset or empty: nobody.
// What reaches the paid classifier is bounded by the server, never by the caller: the description
// by sanitizeInput (5,000 characters) and every metadata field by the ceilings below.

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { applySecurityMiddleware } from './_utils/security.js';
import { requireAuth } from './_utils/authMiddleware.js';
import { readPracticeFieldFounderList } from './_utils/practiceField/playerList.js';
import { classifyBugReport } from './_utils/bugReportClassifier.js';
import { sanitizeInput, sanitizeDocumentId } from './_utils/sanitizeInput.js';

// =============================================================================
// CEILINGS ON WHAT A REPORT MAY CARRY (stored, and sent to the paid classifier)
// =============================================================================

/** The longest browser identification string kept. Real ones run ~150–250 characters. */
export const MAX_USER_AGENT_CHARS = 512;
/** The longest single recent-error line kept. The widget already trims each to 200 (+ '...'). */
export const MAX_RECENT_ERROR_CHARS = 500;
/** How many recent-error lines are kept (the widget keeps the last 5). */
export const MAX_RECENT_ERRORS = 5;
/** Every other text field of the metadata (screen, game mode, ids, version, the client's user id). */
export const MAX_METADATA_FIELD_CHARS = 200;

// A string is cut to its ceiling; a finite number (a numeric id, say) is kept as its text; anything else
// (an object, an array) is dropped — the widget sends only strings, numbers and booleans.
const textOf = (value, max) => {
  if (typeof value === 'string') return value.slice(0, max);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value).slice(0, max);
  return null;
};
const countOf = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

/**
 * The metadata a report keeps, every field typed and bounded. A real widget's values pass through
 * unchanged; anything else is cut to its ceiling or dropped. Pure; exported for the tests.
 */
export function boundedMetadata(metadata) {
  const m = metadata && typeof metadata === 'object' ? metadata : {};
  return {
    screen: textOf(m.screen, MAX_METADATA_FIELD_CHARS) || 'unknown',
    gameMode: textOf(m.gameMode, MAX_METADATA_FIELD_CHARS) || null,
    battleId: textOf(m.battleId, MAX_METADATA_FIELD_CHARS) || null,
    battleType: textOf(m.battleType, MAX_METADATA_FIELD_CHARS) || null,
    userAgent: textOf(m.userAgent, MAX_USER_AGENT_CHARS) || '',
    screenWidth: countOf(m.screenWidth),
    screenHeight: countOf(m.screenHeight),
    isMobile: Boolean(m.isMobile),
    isDesktop: Boolean(m.isDesktop),
    appVersion: textOf(m.appVersion, MAX_METADATA_FIELD_CHARS) || 'beta',
    recentErrors: Array.isArray(m.recentErrors)
      ? m.recentErrors
        .slice(0, MAX_RECENT_ERRORS)
        .filter((e) => typeof e === 'string')
        .map((e) => e.slice(0, MAX_RECENT_ERROR_CHARS))
      : [],
  };
}

/** Is this signed-in uid on the founder list? Read at call time; unset or empty: nobody. */
function isFounder(uid) {
  return typeof uid === 'string' && uid.length > 0 && readPracticeFieldFounderList().includes(uid);
}

// =============================================================================
// FIREBASE ADMIN INITIALIZATION
// =============================================================================

function getFirebaseAdmin() {
  if (getApps().length === 0) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  }
  return getFirestore();
}

// =============================================================================
// VALID STATUS VALUES
// =============================================================================

const VALID_STATUSES = ['new', 'triaging', 'diagnosed', 'in_progress', 'fixed', 'wontfix', 'duplicate'];

// =============================================================================
// HANDLER ENTRY POINT
// =============================================================================

export default async function handler(req, res) {
  // Apply security middleware: 10 requests/min rate limit
  if (applySecurityMiddleware(req, res, { rateLimit: { limit: 10, windowMs: 60000 } })) {
    return;
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  // Every mode needs a signed-in player (401 otherwise, sent by requireAuth).
  const user = await requireAuth(req, res);
  if (!user) return;

  // Route by HTTP method
  if (req.method === 'GET') {
    if (!isFounder(user.uid)) return refuseNonFounder(res);
    return handleList(req, res);
  }

  const { action } = req.body || {};

  if (action === 'classify') {
    if (!isFounder(user.uid)) return refuseNonFounder(res);
    return handleClassify(req, res);
  }

  if (action === 'update') {
    if (!isFounder(user.uid)) return refuseNonFounder(res);
    return handleUpdate(req, res);
  }

  // Default POST = SUBMIT, by any signed-in player
  return handleSubmit(req, res, user);
}

function refuseNonFounder(res) {
  return res.status(403).json({ success: false, error: 'Forbidden' });
}

// =============================================================================
// MODE 1: SUBMIT — Create a new bug report
// =============================================================================

async function handleSubmit(req, res, user) {
  try {
    const { userDescription: rawDescription, metadata } = req.body;

    // Validate and sanitize required fields
    const userDescription = sanitizeInput(rawDescription, 5000);
    if (!userDescription) {
      return res.status(400).json({
        success: false,
        error: 'userDescription is required and must be a non-empty string (max 5000 chars)',
      });
    }

    const db = getFirebaseAdmin();

    // Generate ticket number atomically using a transaction
    const counterRef = db.collection('bugReports').doc('_counter');
    const ticketNumber = await db.runTransaction(async (transaction) => {
      const counterDoc = await transaction.get(counterRef);

      let currentCount = 0;
      if (counterDoc.exists) {
        currentCount = counterDoc.data().count || 0;
      }

      const newCount = currentCount + 1;
      transaction.set(counterRef, { count: newCount }, { merge: true });

      return `CB-${String(newCount).padStart(4, '0')}`;
    });

    // Build the report document per schema
    const reportData = {
      ticketNumber,
      userId: textOf(metadata?.userId, MAX_METADATA_FIELD_CHARS) || 'anonymous',
      // Who sent it, as the server verified it (A1b) — the client's userId above is the name it shows.
      reporterUid: user.uid,
      status: 'new',

      // Raw user input
      userDescription: userDescription.trim(),

      // AI classification — populated asynchronously after submission
      aiClassification: null,

      // Auto-captured metadata from the widget
      metadata: {
        ...boundedMetadata(metadata),
        timestamp: FieldValue.serverTimestamp(),
      },

      // Admin fields
      resolution: null,
      resolvedBy: null,
      duplicateOf: null,

      // Timestamps
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      classifiedAt: null,
    };

    const docRef = await db.collection('bugReports').add(reportData);

    console.log(`[BugReport] Created ${ticketNumber} (${docRef.id})`);

    // Fire-and-forget: classify in the background without blocking the response
    classifyBugReport(userDescription, reportData.metadata)
      .then(async (classification) => {
        try {
          await db.collection('bugReports').doc(docRef.id).update({
            aiClassification: classification,
            classifiedAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          });
          console.log(`[BugReport] Classified ${ticketNumber}: ${classification.severity} ${classification.category}`);
        } catch (updateError) {
          console.error(`[BugReport] Failed to save classification for ${ticketNumber}:`, updateError.message);
        }
      })
      .catch((classifyError) => {
        console.error(`[BugReport] Classification failed for ${ticketNumber}:`, classifyError.message);
      });

    // Return immediately without waiting for classification
    return res.status(201).json({
      success: true,
      reportId: docRef.id,
      ticketNumber,
    });

  } catch (error) {
    console.error('[BugReport] Submit error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
}

// =============================================================================
// MODE 2: CLASSIFY — Trigger AI classification for an existing report
// =============================================================================

async function handleClassify(req, res) {
  try {
    const reportId = sanitizeDocumentId(req.body?.reportId);

    if (!reportId) {
      return res.status(400).json({
        success: false,
        error: 'reportId is required and must be a valid ID',
      });
    }

    const db = getFirebaseAdmin();
    const reportRef = db.collection('bugReports').doc(reportId);
    const reportDoc = await reportRef.get();

    if (!reportDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Bug report not found',
      });
    }

    const report = reportDoc.data();

    // Run classification synchronously (caller awaits the result)
    const classification = await classifyBugReport(
      report.userDescription,
      report.metadata
    );

    // Update the Firestore document
    await reportRef.update({
      aiClassification: classification,
      classifiedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    console.log(`[BugReport] Classified ${report.ticketNumber}: ${classification.severity} ${classification.category}`);

    return res.status(200).json({
      success: true,
      reportId,
      classification,
    });

  } catch (error) {
    console.error('[BugReport] Classify error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
}

// =============================================================================
// MODE 3: LIST — Retrieve bug reports with optional filters
// =============================================================================

async function handleList(req, res) {
  try {
    const db = getFirebaseAdmin();
    const { status, severity, limit: limitParam } = req.query;

    const maxLimit = Math.min(parseInt(limitParam) || 50, 100);

    let query = db.collection('bugReports')
      .orderBy('createdAt', 'desc');

    // Apply optional filters
    if (status) {
      query = query.where('status', '==', status);
    }

    if (severity) {
      query = query.where('aiClassification.severity', '==', severity);
    }

    query = query.limit(maxLimit);

    const snapshot = await query.get();

    const reports = [];
    snapshot.forEach((doc) => {
      // Exclude the _counter document
      if (doc.id === '_counter') return;

      reports.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return res.status(200).json({
      success: true,
      reports,
      count: reports.length,
    });

  } catch (error) {
    console.error('[BugReport] List error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
}

// =============================================================================
// MODE 4: UPDATE — Update report status/resolution
// =============================================================================

async function handleUpdate(req, res) {
  try {
    const { status, resolution, resolvedBy, duplicateOf } = req.body;
    const reportId = sanitizeDocumentId(req.body?.reportId);

    if (!reportId) {
      return res.status(400).json({
        success: false,
        error: 'reportId is required and must be a valid ID',
      });
    }

    // Validate status if provided
    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const db = getFirebaseAdmin();
    const reportRef = db.collection('bugReports').doc(reportId);
    const reportDoc = await reportRef.get();

    if (!reportDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Bug report not found',
      });
    }

    // Build update object with only provided fields
    const updateData = {
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (status !== undefined) updateData.status = status;
    if (resolution !== undefined) updateData.resolution = resolution;
    if (resolvedBy !== undefined) updateData.resolvedBy = resolvedBy;
    if (duplicateOf !== undefined) updateData.duplicateOf = duplicateOf;

    await reportRef.update(updateData);

    console.log(`[BugReport] Updated ${reportDoc.data().ticketNumber}: ${JSON.stringify(updateData)}`);

    return res.status(200).json({
      success: true,
      reportId,
      updated: updateData,
    });

  } catch (error) {
    console.error('[BugReport] Update error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
}
