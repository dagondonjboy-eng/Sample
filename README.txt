═══════════════════════════════════════════════════════════
  TimeKeep Pro — Approvals Checkbox Batch Fix
  Generated: 2026-06-06
═══════════════════════════════════════════════════════════

CONTENTS:
  app-core-batch-fix.js  — JavaScript patch
  patch-index.py         — Auto-patches your index.html
  README.txt             — This file

QUICK START (2 steps):

  STEP 1: Copy app-core-batch-fix.js into the SAME folder
          as your index.html and app-core.js

  STEP 2: Choose ONE method:

    METHOD A — Auto-patch (recommended):
      1. Copy patch-index.py to same folder as index.html
      2. Run:  python patch-index.py
      3. Done!

    METHOD B — Manual:
      1. Open index.html
      2. Find:  <script src="app-core.js"></script>
      3. Add AFTER it:
           <script src="app-core-batch-fix.js"></script>
      4. Save.

FEATURES:
  ☑ Select All checkbox in Approvals table header
  ☑ Per-row checkboxes on pending requests
  ☑ Floating batch toolbar (Approve/Reject/Clear)
  ☑ Recalled rows with muted opacity + strikethrough
  ☑ Non-destructive: original app-core.js untouched
  ☑ Auto-injects DOM elements (no manual HTML edits)
