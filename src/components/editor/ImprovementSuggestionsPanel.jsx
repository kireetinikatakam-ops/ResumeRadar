import { useState } from 'react';
import {
  Check,
  Edit3,
  LayoutTemplate,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

/**
 * Classifies an analysis recommendation honestly so structural layout advisories
 * are NEVER mistakenly pasted as Work Experience bullets, and text suggestions
 * target the exact matching resume section or bullet.
 */
function classifyRecommendation(rec, draft) {
  const cat = (rec.category || '').toLowerCase();
  const title = (rec.title || '').toLowerCase();
  const combined = `${cat} ${title}`;

  // Layout / Parsing structural advisories (resolved by using single-column templates / body contact)
  if (
    combined.includes('reading order') ||
    combined.includes('column') ||
    combined.includes('non-text') ||
    combined.includes('table') ||
    combined.includes('heading consistency') ||
    combined.includes('whitespace') ||
    combined.includes('typography') ||
    combined.includes('font') ||
    combined.includes('symbols') ||
    combined.includes('encoding') ||
    combined.includes('ocr')
  ) {
    return {
      mode: 'layout_advisory',
      targetLabel: 'Layout / Export Advisory',
      originalContent: rec.exampleBefore || 'Layout or formatting check from uploaded document.',
      suggestedDefault: rec.exampleAfter || '',
    };
  }

  // Contact header suggestions
  if (combined.includes('contact') || combined.includes('portfolio')) {
    const currentContact = [
      draft.contact?.email,
      draft.contact?.phone,
      draft.contact?.linkedin,
      draft.contact?.github,
      draft.contact?.portfolio,
    ]
      .filter(Boolean)
      .join(' | ');
    return {
      mode: 'layout_advisory',
      targetLabel: 'Contact Header Check (Body-Level Export)',
      originalContent: currentContact || rec.exampleBefore || '(Contact header in editor)',
      suggestedDefault:
        'ResumeRadar exports place all Contact Information directly inside the main page body (never Word headers). Verify your email, phone, and links in the Contact section.',
    };
  }

  // Summary suggestions
  if (combined.includes('summary') || combined.includes('vague')) {
    return {
      mode: 'text_edit',
      target: 'summary',
      targetLabel: 'Updates Professional Summary',
      originalContent: draft.summary || rec.exampleBefore || '(No summary written yet)',
      suggestedDefault: draft.summary || rec.exampleAfter || '',
    };
  }

  // Try matching an existing experience bullet referenced in exampleBefore
  const beforeRaw = (rec.exampleBefore || '').toLowerCase();
  let matchedExpIdx = 0;
  let matchedBulletIdx = -1;

  for (let ei = 0; ei < (draft.experience || []).length; ei++) {
    const bullets = draft.experience[ei]?.bullets || [];
    for (let bi = 0; bi < bullets.length; bi++) {
      const bLower = (bullets[bi] || '').toLowerCase();
      if (
        bLower &&
        (beforeRaw.includes(bLower.slice(0, 32)) || bLower.includes(beforeRaw.slice(0, 32)))
      ) {
        matchedExpIdx = ei;
        matchedBulletIdx = bi;
        break;
      }
    }
    if (matchedBulletIdx !== -1) break;
  }

  const matchedOriginal =
    matchedBulletIdx !== -1
      ? draft.experience[matchedExpIdx].bullets[matchedBulletIdx]
      : rec.exampleBefore || draft.experience?.[0]?.bullets?.[0] || '(Work Experience bullet)';

  return {
    mode: 'text_edit',
    target: 'experience_bullet',
    matchedExpIdx,
    matchedBulletIdx,
    targetLabel:
      matchedBulletIdx !== -1
        ? `Replaces matching bullet in Work Experience #${matchedExpIdx + 1}`
        : 'Adds verified bullet to Work Experience',
    originalContent: matchedOriginal,
    // Start editable draft from user's real bullet if matched, or suggestion guidance — user must review/edit!
    suggestedDefault: rec.exampleAfter || matchedOriginal,
  };
}

/**
 * Interactive Improvement Workflow Panel
 * Lets users review analysis recommendations side-by-side with their
 * original resume text, edit manually, accept, reject, or undo cleanly.
 * Never inserts unverified experience, skills, or achievements automatically.
 */
export function ImprovementSuggestionsPanel({
  analysisReport,
  draft,
  onAcceptSuggestion,
  onUndoSuggestion,
  onUseSingleColumnTemplate,
}) {
  const recommendations = analysisReport?.recommendations || [];
  const [decisions, setDecisions] = useState({}); // recId -> { status: 'accepted' | 'rejected' | 'reviewed', snapshot?: object }
  const [manualDrafts, setManualDrafts] = useState({}); // recId -> edited text
  const [editingId, setEditingId] = useState(null);

  if (!analysisReport || recommendations.length === 0) {
    return (
      <div className="rr-card rr-panel" style={{ textAlign: 'center', padding: '32px 20px' }}>
        <Sparkles size={22} style={{ color: 'var(--accent-primary)', margin: '0 auto 10px' }} />
        <h3 style={{ fontSize: '1rem', marginBottom: 6 }}>No Analysis Suggestions Linked Yet</h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          Analyze a resume in Resume Analyzer to review and apply tailored suggestions directly
          into this editor.
        </p>
      </div>
    );
  }

  const handleAcceptText = (rec, meta) => {
    const chosenText = (manualDrafts[rec.id] ?? meta.suggestedDefault ?? '').trim();
    if (!chosenText) return;

    // Deep clone current draft before applying so Undo restores exact state
    const snapshot = JSON.parse(JSON.stringify(draft));
    onAcceptSuggestion({
      rec,
      target: meta.target,
      matchedExpIdx: meta.matchedExpIdx,
      matchedBulletIdx: meta.matchedBulletIdx,
      text: chosenText,
    });
    setDecisions((prev) => ({
      ...prev,
      [rec.id]: { status: 'accepted', snapshot },
    }));
    setEditingId(null);
  };

  const handleApplyLayoutFix = (rec) => {
    if (onUseSingleColumnTemplate) onUseSingleColumnTemplate();
    setDecisions((prev) => ({
      ...prev,
      [rec.id]: { status: 'reviewed', snapshot: null },
    }));
  };

  const handleReject = (recId) => {
    setDecisions((prev) => ({
      ...prev,
      [recId]: { status: 'rejected', snapshot: null },
    }));
    if (editingId === recId) setEditingId(null);
  };

  const handleUndo = (recId) => {
    const record = decisions[recId];
    if (record?.status === 'accepted' && record.snapshot && onUndoSuggestion) {
      onUndoSuggestion(record.snapshot);
    }
    setDecisions((prev) => {
      const next = { ...prev };
      delete next[recId];
      return next;
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="rr-notice">
        <ShieldCheck size={17} />
        <div>
          <strong>Verify Before Applying:</strong> Suggestions come from{' '}
          <strong>{analysisReport.fileName}</strong>. Edit every text suggestion to reflect
          your genuine work — ResumeRadar never adds unverified experience, skills, or metrics
          without your confirmation.
        </div>
      </div>

      <div className="rr-list-stack">
        {recommendations.map((rec) => {
          const record = decisions[rec.id];
          const decision = record?.status;
          const isEditing = editingId === rec.id;
          const meta = classifyRecommendation(rec, draft);
          const suggestedText = manualDrafts[rec.id] ?? meta.suggestedDefault;

          return (
            <article
              key={rec.id}
              className="rr-finding-card"
              style={{
                opacity: decision === 'rejected' ? 0.58 : 1,
                borderColor:
                  decision === 'accepted' || decision === 'reviewed'
                    ? 'var(--status-pass-border)'
                    : 'var(--border-subtle)',
              }}
            >
              <div className="rr-finding-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h4 style={{ fontSize: '0.92rem' }}>{rec.title}</h4>
                  <span className="rr-badge rr-badge-neutral">{rec.category}</span>
                  <span className="rr-badge rr-badge-gold" style={{ fontSize: '0.68rem' }}>
                    {meta.targetLabel}
                  </span>
                </div>
                {decision ? (
                  <StatusBadge
                    status={decision === 'rejected' ? 'neutral' : 'pass'}
                    showIcon={false}
                  >
                    {decision === 'accepted'
                      ? 'Applied'
                      : decision === 'reviewed'
                        ? 'Resolved in Template'
                        : 'Rejected'}
                  </StatusBadge>
                ) : (
                  <StatusBadge
                    status={rec.priority === 'High' ? 'warn' : 'gold'}
                    showIcon={false}
                  >
                    {rec.priority} Priority
                  </StatusBadge>
                )}
              </div>

              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {rec.rationale}
              </p>

              <div className="rr-finding-meta-grid">
                <div className="rr-diff-box">
                  <span className="rr-diff-label">Original Content</span>
                  <span>{meta.originalContent}</span>
                </div>

                <div className="rr-diff-box after">
                  <span className="rr-diff-label">
                    {meta.mode === 'layout_advisory'
                      ? 'Recommended Layout Action'
                      : 'Suggested Improved Content'}
                  </span>
                  {isEditing && meta.mode === 'text_edit' ? (
                    <textarea
                      className="rr-textarea"
                      style={{ minHeight: '84px', marginTop: 4, fontSize: '0.82rem' }}
                      value={suggestedText}
                      onChange={(e) =>
                        setManualDrafts((prev) => ({ ...prev, [rec.id]: e.target.value }))
                      }
                      aria-label={`Edit suggestion for ${rec.title}`}
                    />
                  ) : (
                    <span>{suggestedText}</span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                {!decision ? (
                  meta.mode === 'layout_advisory' ? (
                    <>
                      <button
                        type="button"
                        className="rr-btn rr-btn-primary rr-btn-sm"
                        onClick={() => handleApplyLayoutFix(rec)}
                      >
                        <LayoutTemplate size={14} /> Apply Single-Column Export Layout
                      </button>
                      <button
                        type="button"
                        className="rr-btn rr-btn-ghost rr-btn-sm"
                        onClick={() => handleReject(rec.id)}
                      >
                        <X size={14} /> Dismiss
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="rr-btn rr-btn-primary rr-btn-sm"
                        onClick={() => handleAcceptText(rec, meta)}
                      >
                        <Check size={14} /> Accept Suggestion
                      </button>
                      <button
                        type="button"
                        className="rr-btn rr-btn-secondary rr-btn-sm"
                        onClick={() => {
                          if (!isEditing && manualDrafts[rec.id] === undefined) {
                            setManualDrafts((prev) => ({
                              ...prev,
                              [rec.id]: meta.suggestedDefault || '',
                            }));
                          }
                          setEditingId(isEditing ? null : rec.id);
                        }}
                      >
                        <Edit3 size={14} /> {isEditing ? 'Done Editing' : 'Edit Manually'}
                      </button>
                      <button
                        type="button"
                        className="rr-btn rr-btn-ghost rr-btn-sm"
                        onClick={() => handleReject(rec.id)}
                      >
                        <X size={14} /> Reject
                      </button>
                    </>
                  )
                ) : (
                  <button
                    type="button"
                    className="rr-btn rr-btn-ghost rr-btn-sm"
                    onClick={() => handleUndo(rec.id)}
                  >
                    <RotateCcw size={13} />{' '}
                    {decision === 'accepted' ? 'Undo & Revert Edit' : 'Undo Decision'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
