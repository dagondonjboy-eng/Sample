// ╔══════════════════════════════════════════════════════════════════════╗
// ║  TimeKeep Pro — Approvals "Select All" Batch Fix (app-core patch)   ║
// ║  Date    : 2026-06-06                                               ║
// ║  Author  : Copilot for Flaviano Dagondon                            ║
// ║  Usage   : Load as <script> AFTER app-core.js in index.html         ║
// ╚══════════════════════════════════════════════════════════════════════╝

(function() {
  'use strict';

  // ═══════════════════════════════════════════════════════════════
  // 1. INJECT CSS for batch toolbar (only if not already present)
  // ═══════════════════════════════════════════════════════════════
  if (!document.getElementById('batch-toolbar-styles')) {
    const style = document.createElement('style');
    style.id = 'batch-toolbar-styles';
    style.textContent = `
      .batch-toolbar {
        background: linear-gradient(135deg, #f0fdf4 60%, #dcfce7 100%);
        border-bottom: 2px solid rgba(26,107,58,.2);
        padding: 8px 16px;
        flex-shrink: 0;
        transition: all .2s ease;
        box-shadow: 0 2px 8px rgba(26,107,58,.1);
      }
      .batch-toolbar.hidden { display: none !important; }
      .batch-toolbar-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .batch-select-all-label {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 600;
        color: var(--accent, #1A6B3A);
        cursor: pointer;
        user-select: none;
      }
      .batch-select-all-label input[type="checkbox"] {
        width: 16px; height: 16px;
        accent-color: var(--accent, #1A6B3A);
        cursor: pointer;
      }
      .batch-actions { display: flex; gap: 6px; flex-wrap: wrap; }
      .batch-actions .btn-green {
        background: #16a34a; color: #fff; border: none;
        border-radius: 6px; padding: 5px 12px;
        font-size: 11px; font-weight: 600; cursor: pointer;
        transition: background .15s;
      }
      .batch-actions .btn-green:hover { background: #15803d; }
      .batch-actions .btn-red {
        background: #dc2626; color: #fff; border: none;
        border-radius: 6px; padding: 5px 12px;
        font-size: 11px; font-weight: 600; cursor: pointer;
        transition: background .15s;
      }
      .batch-actions .btn-red:hover { background: #b91c1c; }
      .batch-actions .btn-ghost {
        background: transparent; color: var(--text2, #666); border: 1px solid var(--border, #e5e7eb);
        border-radius: 6px; padding: 5px 12px;
        font-size: 11px; font-weight: 600; cursor: pointer;
        transition: background .15s;
      }
      .batch-actions .btn-ghost:hover { background: var(--bg3, #f3f4f6); }
      .batch-row-check {
        width: 15px; height: 15px;
        accent-color: var(--accent, #1A6B3A);
        cursor: pointer;
      }
      #thead-select-all {
        width: 15px; height: 15px;
        accent-color: var(--accent, #1A6B3A);
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  // ═══════════════════════════════════════════════════════════════
  // 2. SAVE reference to previous renderApprovals
  // ═══════════════════════════════════════════════════════════════
  const _prevRenderApprovals = window.renderApprovals;

  // ═══════════════════════════════════════════════════════════════
  // 3. PATCHED renderApprovals — wraps existing, adds checkbox col
  // ═══════════════════════════════════════════════════════════════
  window.renderApprovals = function(list, c) {
    if (!c) c = document.getElementById('approval-list');
    if (!c) { if (_prevRenderApprovals) return _prevRenderApprovals(list, c); return; }

    const countEl = document.getElementById('approval-record-count');

    // ── Empty state ──
    if (!list || !list.length) {
      c.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:36px;color:var(--text3)">No requests found</td></tr>';
      if (countEl) countEl.textContent = '0 items';
      hideBatchToolbar();
      return;
    }

    // ── Helpers ──
    const typeLabels = {time_correction:'Time Correction',shift_change:'Shift Change',leave:'Leave',overtime:'Overtime',undertime:'Undertime'};
    const typeBadge  = {time_correction:'badge-blue',shift_change:'badge-purple',leave:'badge-amber',overtime:'badge-green',undertime:'badge-gray'};

    const statusStyle = {
      pending:   'background:#F59E0B;color:#000',
      approved:  'background:#006400;color:#fff',
      rejected:  'background:#FF3300;color:#fff',
      recalled:  'background:#9ca3af;color:#fff',
      cancelled: 'background:#FF8FAB;color:#000'
    };
    const statusLabel = { pending:'Pending', approved:'Approved', rejected:'Rejected', recalled:'Recalled', cancelled:'Cancelled' };
    const borderColor = { pending:'#F59E0B', approved:'#006400', rejected:'#FF3300', recalled:'#9ca3af', cancelled:'#FF8FAB' };

    const fmtDateLocal = s => s ? new Date(s+'T12:00:00').toLocaleDateString('en-US') : '—';

    // ── Recall permission helpers ──
    const recallableStatuses = ['pending','pend1','pendf','approved','appr1','apprf'];
    const approvedStatuses   = ['approved','appr1','apprf'];
    const approverRoleLocal  = String(currentUserData?.role||'').trim().toLowerCase();
    const isManagerAdminLocal = ['admin','manager'].includes(approverRoleLocal);
    const isApproverLocal     = ['admin','manager','supervisor','hr','payroll'].includes(approverRoleLocal);

    // ── Build rows ──
    const rows = list.map(r => {
      const statusStr = String(r.status||'pending').toLowerCase();
      const isPending = statusStr === 'pending';

      // ★ CHECKBOX CELL
      let checkboxCell;
      if (isPending) {
        checkboxCell = `<td style="text-align:center;padding:4px 6px"><input type="checkbox" class="batch-row-check" data-uid="${r.uid||''}" data-reqid="${r.reqId||''}" data-type="${r.type||''}" onchange="updateBatchCount()"></td>`;
      } else {
        checkboxCell = '<td></td>';
      }

      const tl = typeLabels[r.type] || r.type;
      const tb = typeBadge[r.type]  || 'badge-gray';
      const typeCell = `<td style="padding:7px 10px"><span class="${tb}">${tl}</span></td>`;

      const empCell = `<td style="padding:7px 10px"><div style="font-weight:500;font-size:12px">${r.employeeName||'Unknown'}</div><div style="font-size:10px;color:var(--text3)">${r.employeeId||''}</div></td>`;

      let detail = '—';
      if (r.type==='time_correction')  detail = (r.date||'')+' · '+(r.manualTimeIn||'')+' → '+(r.manualTimeOut||'');
      else if (r.type==='shift_change') detail = fmtDateLocal(r.date)+' → '+(r.requestedShift||'');
      else if (r.type==='leave')        detail = (r.leaveType||'')+' · '+fmtDateLocal(r.dateFrom)+' – '+fmtDateLocal(r.dateTo)+' ('+(r.days||0)+' days)';
      else if (r.type==='overtime')     detail = fmtDateLocal(r.date)+' · '+(r.startTime||'')+'–'+(r.endTime||'')+' ('+(r.hours||0)+' hrs)';
      else if (r.type==='undertime')    detail = fmtDateLocal(r.date)+' · Left at: '+(r.timeLeftEarly||'');
      const detailCell = `<td style="padding:7px 10px;font-size:11px;color:var(--text2);max-width:220px">${detail}</td>`;

      const reasonCell = `<td style="padding:7px 10px;font-size:11px;color:var(--text2);max-width:160px">${r.reason||'—'}</td>`;

      const submittedCell = `<td style="padding:7px 10px;font-size:11px;color:var(--text3)">${r.submittedAt ? new Date(r.submittedAt).toLocaleString('en-PH') : '—'}</td>`;

      const bc = borderColor[statusStr] || '#ccc';
      const st = statusStyle[statusStr] || 'background:#555;color:#fff';
      const stLbl = statusLabel[statusStr] || statusStr;
      const statusCell = `<td style="padding:7px 10px;text-align:center"><span style="display:inline-block;padding:2px 10px;border-radius:4px;font-size:10px;font-weight:600;${st}">${stLbl}</span></td>`;

      const canRecall = recallableStatuses.includes(statusStr) && (approvedStatuses.includes(statusStr) ? isManagerAdminLocal : isApproverLocal);
      let actions = '';
      if (isPending) {
        actions = `<div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap">` +
          `<button class="btn btn-sm" style="background:#16a34a;color:#fff;font-size:10px;padding:3px 8px;border:none;border-radius:4px;cursor:pointer" onclick="approveRequest('${r.uid}','${r.reqId}')">✓ Approve</button>` +
          `<button class="btn btn-sm" style="background:#dc2626;color:#fff;font-size:10px;padding:3px 8px;border:none;border-radius:4px;cursor:pointer" onclick="rejectRequest('${r.uid}','${r.reqId}')">✕ Reject</button>` +
          (canRecall ? `<button class="btn btn-sm" style="background:#6b7280;color:#fff;font-size:10px;padding:3px 8px;border:none;border-radius:4px;cursor:pointer" onclick="recallRequest('${r.uid}','${r.reqId}','manager')">↩ Recall</button>` : '') +
          `</div>`;
      } else if (canRecall) {
        actions = `<div style="display:flex;gap:4px;justify-content:center"><button class="btn btn-sm" style="background:#6b7280;color:#fff;font-size:10px;padding:3px 8px;border:none;border-radius:4px;cursor:pointer" onclick="recallRequest('${r.uid}','${r.reqId}','manager')">↩ Recall</button></div>`;
      } else {
        actions = r.recallReason ? `<span style="font-size:10px;color:var(--text3)">${r.recallReason}</span>` : '—';
      }
      const actionsCell = `<td style="padding:7px 10px;text-align:center;white-space:nowrap">${actions}</td>`;

      const isRecalledRow = statusStr === 'recalled';
      const rowStyle = `border-left:3px solid ${bc};border-bottom:1px solid var(--border,#e5e7eb)${isRecalledRow ? ';opacity:.6;text-decoration:line-through' : ''}`;

      return `<tr style="${rowStyle}">${checkboxCell}${typeCell}${empCell}${detailCell}${reasonCell}${submittedCell}${statusCell}${actionsCell}</tr>`;
    }).join('');

    c.innerHTML = rows;
    if (countEl) countEl.textContent = `${list.length} item${list.length===1?'':'s'}`;
    updateBatchCount();
  };


  // ═══════════════════════════════════════════════════════════════
  // 4. BATCH SELECTION FUNCTIONS
  // ═══════════════════════════════════════════════════════════════

  window.toggleBatchSelectAll = function(masterCheckbox) {
    const checked = masterCheckbox.checked;
    document.querySelectorAll('#approval-list .batch-row-check').forEach(cb => { cb.checked = checked; });
    syncMasterCheckboxes(checked);
    updateBatchCount();
  };

  window.updateBatchCount = function() {
    const allChecks     = document.querySelectorAll('#approval-list .batch-row-check');
    const checkedChecks = document.querySelectorAll('#approval-list .batch-row-check:checked');
    const count = checkedChecks.length;
    const total = allChecks.length;

    const countEl = document.getElementById('batch-count');
    if (countEl) countEl.textContent = count + ' selected';

    const toolbar = document.getElementById('batch-toolbar');
    if (toolbar) {
      if (count > 0) toolbar.classList.remove('hidden');
      else toolbar.classList.add('hidden');
    }

    syncMasterCheckboxes(total > 0 && count === total);
  };

  window.batchApprove = async function() {
    const checked = document.querySelectorAll('#approval-list .batch-row-check:checked');
    if (!checked.length) { toast('No requests selected.','amber'); return; }

    const remarks = prompt('Enter approval remarks for all ' + checked.length + ' selected request(s):', 'Batch approved');
    if (remarks === null) return;

    const approverName = currentUserData?.name || auth?.currentUser?.email || '';
    let processed = 0, errors = 0;

    toast('⏳ Approving ' + checked.length + ' request(s)...', 'amber');

    for (const cb of checked) {
      const uid   = cb.dataset.uid;
      const reqId = cb.dataset.reqid;
      if (!uid || !reqId) { errors++; continue; }

      try {
        const updates = {
          status: 'approved',
          approvedBy: approverName,
          approvedAt: Date.now(),
          approverRemarks: remarks || '',
          lastActionAt: Date.now(),
          lastActionBy: approverName
        };
        await db.ref(`requests/${uid}/${reqId}`).update(updates);

        const snap = await db.ref(`requests/${uid}/${reqId}`).once('value');
        const r = snap.val();
        if (r) {
          try {
            if (typeof _applyApprovalSideEffects === 'function') {
              await _applyApprovalSideEffects(uid, reqId, r);
            }
          } catch(se) { console.warn('Batch approve side-effect error:', se); }
        }
        processed++;
      } catch(err) {
        console.error('Batch approve error:', uid, reqId, err);
        errors++;
      }
    }

    if (errors === 0) toast('✅ ' + processed + ' request(s) approved successfully!', 'green');
    else toast('Approved ' + processed + ', failed ' + errors + '.', 'amber');

    if (typeof loadAllRequests === 'function') loadAllRequests();
    try { updateApprovalBadge(); } catch(e) {}
    try { loadMyTimesheet(); } catch(e) {}
  };

  window.batchReject = async function() {
    const checked = document.querySelectorAll('#approval-list .batch-row-check:checked');
    if (!checked.length) { toast('No requests selected.','amber'); return; }

    const remarks = prompt('Enter rejection reason for all ' + checked.length + ' selected request(s):');
    if (remarks === null) return;

    const approverName = currentUserData?.name || auth?.currentUser?.email || '';
    let processed = 0, errors = 0;

    toast('⏳ Rejecting ' + checked.length + ' request(s)...', 'amber');

    for (const cb of checked) {
      const uid   = cb.dataset.uid;
      const reqId = cb.dataset.reqid;
      if (!uid || !reqId) { errors++; continue; }

      try {
        await db.ref(`requests/${uid}/${reqId}`).update({
          status: 'rejected',
          rejectedBy: approverName,
          rejectedAt: Date.now(),
          approverRemarks: remarks || '',
          lastActionAt: Date.now(),
          lastActionBy: approverName
        });
        processed++;
      } catch(err) {
        console.error('Batch reject error:', uid, reqId, err);
        errors++;
      }
    }

    if (errors === 0) toast('❌ ' + processed + ' request(s) rejected.', 'red');
    else toast('Rejected ' + processed + ', failed ' + errors + '.', 'amber');

    if (typeof loadAllRequests === 'function') loadAllRequests();
    try { updateApprovalBadge(); } catch(e) {}
  };

  window.clearBatchSelection = function() {
    document.querySelectorAll('#approval-list .batch-row-check').forEach(cb => { cb.checked = false; });
    syncMasterCheckboxes(false);
    updateBatchCount();
  };


  // ═══════════════════════════════════════════════════════════════
  // 5. INTERNAL HELPERS
  // ═══════════════════════════════════════════════════════════════

  function syncMasterCheckboxes(checked) {
    const batchAll = document.getElementById('batch-select-all');
    const theadAll = document.getElementById('thead-select-all');
    if (batchAll) batchAll.checked = checked;
    if (theadAll) theadAll.checked = checked;
  }

  function hideBatchToolbar() {
    const toolbar = document.getElementById('batch-toolbar');
    if (toolbar) toolbar.classList.add('hidden');
    syncMasterCheckboxes(false);
    const countEl = document.getElementById('batch-count');
    if (countEl) countEl.textContent = '0 selected';
  }


  // ═══════════════════════════════════════════════════════════════
  // 6. AUTO-INJECT batch toolbar + thead checkbox into DOM
  //    (if they don't already exist via index.html patch)
  // ═══════════════════════════════════════════════════════════════
  function autoInjectApprovalsDOMFixes() {
    // ─── 6a. Inject batch toolbar ─────────────────────────────
    if (!document.getElementById('batch-toolbar')) {
      const approvalsPage = document.getElementById('page-approvals');
      if (approvalsPage) {
        const tableParent = approvalsPage.querySelector('table')?.parentElement;
        if (tableParent) {
          const toolbar = document.createElement('div');
          toolbar.id = 'batch-toolbar';
          toolbar.className = 'batch-toolbar hidden';
          toolbar.innerHTML = `
            <div class="batch-toolbar-inner">
              <label class="batch-select-all-label">
                <input type="checkbox" id="batch-select-all" onchange="toggleBatchSelectAll(this)">
                <span id="batch-count">0 selected</span>
              </label>
              <div class="batch-actions">
                <button class="btn btn-sm btn-green" onclick="batchApprove()">Approve Selected</button>
                <button class="btn btn-sm btn-red" onclick="batchReject()">Reject Selected</button>
                <button class="btn btn-sm btn-ghost" onclick="clearBatchSelection()">Clear</button>
              </div>
            </div>`;
          tableParent.parentElement.insertBefore(toolbar, tableParent);
        }
      }
    }

    // ─── 6b. Inject thead checkbox ────────────────────────────
    if (!document.getElementById('thead-select-all')) {
      const approvalsPage = document.getElementById('page-approvals');
      if (approvalsPage) {
        const theadTr = approvalsPage.querySelector('table thead tr');
        if (theadTr) {
          const th = document.createElement('th');
          th.style.cssText = 'width:32px;padding:7px 6px;border-bottom:2px solid var(--border2);text-align:center';
          th.innerHTML = '<input type="checkbox" id="thead-select-all" onchange="toggleBatchSelectAll(this)" title="Select all visible requests">';
          theadTr.insertBefore(th, theadTr.firstChild);
        }
      }
    }

    // ─── 6c. Fix existing colspan=7 → 8 in loading row ───────
    const approvalList = document.getElementById('approval-list');
    if (approvalList) {
      const loadingTd = approvalList.querySelector('td[colspan="7"]');
      if (loadingTd) loadingTd.setAttribute('colspan', '8');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInjectApprovalsDOMFixes);
  } else {
    setTimeout(autoInjectApprovalsDOMFixes, 200);
  }

  console.log('[TimeKeep Pro] ✅ Approvals batch selection patch loaded successfully.');

})();
