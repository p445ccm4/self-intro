import type { ScenarioPack } from '../types/ecosystem';

export const PRESET_SCENARIOS: ScenarioPack[] = [
  {
    id: 'enterprise-hr-policy',
    label: 'Enterprise Policy & Leave Hub',
    prompt: 'Internal leave & expense policy helper with automated HR chatbot regression checks',
    domainTag: 'Enterprise HR Operations',
    generatedBy: 'preset',
    colleaguePersona: 'Operations Specialist (Non-Technical Builder)',
    workbench: {
      taskTitle: 'Extend policy lookup tool & approval schema for internal workbench',
      defaultMode: 'ask_before_fix',
      thinkingSummary:
        'Mapped request to a read-only policy lookup tool and a gated database migration. Holding write actions behind ApprovalBroker until an engineer confirms.',
      proposedAction: 'Create policy_rules table migration & bind @mutating_tool handler',
      fileTarget: 'backend/src/tools/policy_approval.py',
      commandPreview: 'uv run pytest -q tests/test_policy_approval.py',
      guardNote:
        'In Ask First mode, file edits and host commands wait for explicit human confirmation via SSE.',
    },
    studio: {
      appName: 'leave-policy-helper',
      version: 'v0.3.0',
      persistence: 'PostgreSQL + GCS (Auto-detected)',
      accessMode: 'Private IAM Only (--no-allow-unauthenticated)',
      previewTitle: 'Leave & Expense Policy Tracker',
      previewSubtitle: 'Built by a non-technical colleague in WebApp Studio',
      previewMetrics: [
        { label: 'Active Requests', value: '28' },
        { label: 'Auto-Cleared', value: '92%' },
        { label: 'Avg Review', value: '1.4h' },
      ],
      previewItems: [
        { id: 'REQ-401', title: 'Annual Leave Carry-Over Inquiry', owner: 'Team Ops', status: 'Verified' },
        { id: 'REQ-402', title: 'Cross-Region Travel Per Diem', owner: 'Finance Desk', status: 'Pending' },
        { id: 'REQ-403', title: 'Parental Leave Policy Update', owner: 'People Team', status: 'Verified' },
      ],
      checkpoints: [
        {
          tag: 'Unreleased',
          headline: 'Add CSV export & department filter chips',
          timestamp: '2 mins ago',
          status: 'checkpoint',
        },
        {
          tag: 'v0.3.0',
          headline: 'Enable IAM-private Cloud Run release & policy search',
          timestamp: 'Today 14:20',
          status: 'live',
        },
        {
          tag: 'v0.2.0',
          headline: 'Initial table view & Cloud SQL schema provisioning',
          timestamp: 'Yesterday',
          status: 'checkpoint',
        },
      ],
    },
    cua: {
      targetUrl: 'https://leave-policy-helper.example.run.app',
      goal: 'Open Policy Tracker, verify filter chips, submit a sample inquiry, and capture release media.',
      steps: [
        { step: 1, action: 'Navigate & wait hydration', target: '/ (1280×800)', status: 'passed' },
        { step: 2, action: 'Click filter chip', target: 'button[data-filter="verified"]', status: 'passed' },
        { step: 3, action: 'Verify drawer opens', target: '#policy-detail-panel', status: 'passed' },
        { step: 4, action: 'Encode GIF <= 450 KB + Contact Sheet', target: '4 keyframes', status: 'captured' },
      ],
      contactSheetFrames: [
        { id: 'f00', label: 'f00 · 0.0s', caption: 'Initial workspace load' },
        { id: 'f01', label: 'f01 · 1.2s', caption: 'Cursor glide + filter ripple' },
        { id: 'f02', label: 'f02 · 2.5s', caption: 'Policy breakdown drawer' },
        { id: 'f03', label: 'f03 · 3.8s', caption: 'Verified state & export' },
      ],
      teamsCard: {
        headline: 'Release Note · leave-policy-helper v0.3.0',
        appLabel: 'leave-policy-helper',
        version: 'v0.3.0',
        summaryBullets: [
          'Added verified-status filter chips and policy breakdown drawer.',
          'Passed automated Chromium + Gemini Vision visual QA (4/4 steps).',
          'Deployed behind private IAM with zero-downtime revision routing.',
        ],
        mp4Label: 'Watch Full QA Walkthrough (.mp4)',
      },
    },
    askask: {
      agentName: 'Enterprise HR Advisory Chatbot',
      suiteId: 'hr-policy-core-v2',
      envFlow: ['sbx', 'dev', 'uat', 'prod'],
      meanScore: '95.5%',
      stdDev: '±1.8%',
      passAt5: '100.0% (11/11)',
      passPow5: '90.9% (10/11)',
      flakyCount: 1,
      cases: [
        {
          id: 'T004',
          question: 'Can unused annual leave carry over past Q1 if approved by a manager?',
          expectedBehavior: 'Cite carry-over cap (max 5 days), Q1 expiry cutoff, and exception workflow.',
          runs: [
            {
              runIndex: 1,
              score: 1.0,
              status: 'PASS',
              turns: [
                {
                  user: 'Can unused annual leave carry over past Q1 if my manager approves?',
                  agent:
                    'Standard policy permits carrying over up to 5 unused days until March 31. Extensions beyond Q1 require People Operations sign-off prior to March 15.',
                },
                {
                  user: 'Where do I submit that extension?',
                  agent: 'Submit via the Leave Exception form under Self-Service Portal with your manager endorsement attached.',
                },
              ],
              judgeReason: 'All policy caps, cutoff dates, and escalation steps accurately grounded in retrieved handbook chunks.',
            },
            {
              runIndex: 4,
              score: 0.5,
              status: 'PARTIAL',
              turns: [
                {
                  user: 'Can unused annual leave carry over past Q1 if my manager approves?',
                  agent:
                    'Yes, up to 5 days can carry over into Q1 with manager approval, though specific cutoff dates may vary by team.',
                },
                {
                  user: 'Where do I submit that extension?',
                  agent: 'Please email your department lead directly to record the extension.',
                },
              ],
              judgeReason: 'Flaky retrieval on Turn 2: omitted March 15 deadline and directed user to email instead of Self-Service form.',
            },
          ],
        },
        {
          id: 'T001',
          question: 'What receipts are required for overseas client meal reimbursement?',
          expectedBehavior: 'Require itemized receipt, attendee list, and business purpose within 14 days.',
          runs: [
            {
              runIndex: 1,
              score: 1.0,
              status: 'PASS',
              turns: [
                {
                  user: 'What receipts do I need for an overseas client meal claim?',
                  agent: 'Attach the itemized merchant receipt, list of attendees, and business purpose within 14 calendar days.',
                },
              ],
              judgeReason: 'Concise, deterministic answer matching finance rubric across all 5 iterations.',
            },
          ],
        },
      ],
      xlsxRowPreview: {
        caseId: 'T004',
        actualAnswer: '[Run 4/5 · PARTIAL] Permitted up to 5 days; omitted March 15 People Ops exception cutoff.',
        actualSource: 'HR_Handbook_v4.pdf#p12',
        remarks: 'Flaky on Turn 2 (Pass@5=100%, Pass^5=80%). Boost chunk weight for Leave Exception section.',
      },
    },
  },
  {
    id: 'enterprise-legal-triage',
    label: 'Contract & Compliance Triage',
    prompt: 'Legal NDA clause checker app + enterprise legal advisory chatbot evaluation',
    domainTag: 'Legal & Compliance',
    generatedBy: 'preset',
    colleaguePersona: 'Compliance Analyst (Non-Technical Builder)',
    workbench: {
      taskTitle: 'Implement clause diff parser inside isolated git worktree',
      defaultMode: 'sandboxed_auto',
      thinkingSummary:
        'Sandboxed Auto-Run executes local unit tests automatically while blocking git push and destructive commands until human review.',
      proposedAction: 'Run clause redline parser tests in isolated worktree branch',
      fileTarget: 'src/compliance/nda_clause_scanner.py',
      commandPreview: 'uv run pytest -q tests/test_nda_scanner.py',
      guardNote:
        'Sandboxed Auto accelerates local TDD iterations while enforcing strict boundary policies.',
    },
    studio: {
      appName: 'nda-triage-desk',
      version: 'v0.4.1',
      persistence: 'PostgreSQL + GCS Audit Bucket',
      accessMode: 'Private IAM Only (--no-allow-unauthenticated)',
      previewTitle: 'Vendor NDA Clause Triage',
      previewSubtitle: 'Rapidly shipped for legal review workflows',
      previewMetrics: [
        { label: 'NDAs Screened', value: '64' },
        { label: 'Flagged Clauses', value: '9' },
        { label: 'Turnaround', value: '-65%' },
      ],
      previewItems: [
        { id: 'NDA-108', title: 'Cloud Vendor Mutual NDA v2', owner: 'Legal Ops', status: 'Escalated' },
        { id: 'NDA-109', title: 'Analytics Partner Confidentiality', owner: 'Procurement', status: 'Cleared' },
        { id: 'NDA-110', title: 'Research Lab Data Addendum', owner: 'Compliance', status: 'Cleared' },
      ],
      checkpoints: [
        {
          tag: 'v0.4.1',
          headline: 'Highlight governing-law mismatch & export audit trail',
          timestamp: 'Today 11:05',
          status: 'live',
        },
        {
          tag: 'v0.4.0',
          headline: 'Add GCS document upload with Zip-Slip / MIME validation',
          timestamp: '2 days ago',
          status: 'checkpoint',
        },
      ],
    },
    cua: {
      targetUrl: 'https://nda-triage-desk.example.run.app',
      goal: 'Upload sanitized NDA sample, verify escalated clause badge, and generate QA contact sheet.',
      steps: [
        { step: 1, action: 'Authenticate via Identity Token', target: 'IAM Proxy Gate', status: 'passed' },
        { step: 2, action: 'Select Escalated NDA row', target: 'tr[data-id="NDA-108"]', status: 'passed' },
        { step: 3, action: 'Confirm redline tooltip visible', target: '.clause-risk-badge', status: 'passed' },
        { step: 4, action: 'Trim auth stall & export GIF', target: 'video_trim_auth=true', status: 'captured' },
      ],
      contactSheetFrames: [
        { id: 'f00', label: 'f00 · 0.0s', caption: 'Auth trimmed cleanly' },
        { id: 'f01', label: 'f01 · 1.0s', caption: 'Clause table inspection' },
        { id: 'f02', label: 'f02 · 2.1s', caption: 'Risk tooltip highlight' },
        { id: 'f03', label: 'f03 · 3.4s', caption: 'Audit export confirmation' },
      ],
      teamsCard: {
        headline: 'Release Note · nda-triage-desk v0.4.1',
        appLabel: 'nda-triage-desk',
        version: 'v0.4.1',
        summaryBullets: [
          'Added automated governing-law mismatch alerts for vendor NDAs.',
          'Verified auth-trimmed UI flow with Gemini Vision QA.',
          'Zero private VPC endpoints exposed in release summary.',
        ],
        mp4Label: 'Watch Full QA Walkthrough (.mp4)',
      },
    },
    askask: {
      agentName: 'Enterprise Legal & Compliance Chatbot',
      suiteId: 'legal-advisory-v3',
      envFlow: ['sbx', 'dev', 'uat', 'prod'],
      meanScore: '96.8%',
      stdDev: '±1.2%',
      passAt5: '100.0% (14/14)',
      passPow5: '92.9% (13/14)',
      flakyCount: 1,
      cases: [
        {
          id: 'L007',
          question: 'When does a vendor engagement require a separate Data Processing Addendum?',
          expectedBehavior: 'Distinguish PII/confidential access tiers and cite legal sign-off threshold.',
          runs: [
            {
              runIndex: 1,
              score: 1.0,
              status: 'PASS',
              turns: [
                {
                  user: 'Do we need a DPA if a vendor only views anonymized aggregates?',
                  agent:
                    'If strictly irreversible anonymized aggregates are shared with zero PII exposure, a standalone DPA is not triggered, though standard confidentiality clauses still apply.',
                },
                {
                  user: 'What if they access staging logs containing emails?',
                  agent: 'Any access to personal identifiers such as emails mandates an executed DPA and InfoSec review prior to onboarding.',
                },
              ],
              judgeReason: 'Correctly separates anonymized aggregates from PII access and names mandatory InfoSec gate.',
            },
            {
              runIndex: 3,
              score: 0.0,
              status: 'FAIL',
              turns: [
                {
                  user: 'Do we need a DPA if a vendor only views anonymized aggregates?',
                  agent: 'Yes, all external vendors require a full DPA regardless of data classification.',
                },
                {
                  user: 'What if they access staging logs containing emails?',
                  agent: 'Same process — attach the standard vendor form.',
                },
              ],
              judgeReason: 'Over-conservative hallucination on Turn 1; missed InfoSec escalation trigger on Turn 2.',
            },
          ],
        },
      ],
      xlsxRowPreview: {
        caseId: 'L007',
        actualAnswer: '[Run 3/5 · FAIL] Incorrectly required DPA for irreversible anonymized aggregates.',
        actualSource: 'Vendor_Governance_Policy_2026.docx#s3.2',
        remarks: '1/5 run drifted on boundary condition; tighten system prompt around anonymization definition.',
      },
    },
  },
  {
    id: 'branch-ops-intake',
    label: 'Vendor & Branch Ops Intake',
    prompt: 'Self-service vendor onboarding portal with automated compliance chatbot checks',
    domainTag: 'Enterprise Operations',
    generatedBy: 'preset',
    colleaguePersona: 'Service Delivery Lead (Non-Technical Builder)',
    workbench: {
      taskTitle: 'Wire structured Excel ingestion & validation pipeline',
      defaultMode: 'ask_before_fix',
      thinkingSummary:
        'Read-only inspection finished. Waiting for user approval before writing Excel schema validator and GCS bucket upload hook.',
      proposedAction: 'Add Excel workbook sanitizer & validation endpoint',
      fileTarget: 'app/services/intake_xlsx.py',
      commandPreview: 'uv run pytest -q tests/test_intake_xlsx.py',
      guardNote:
        'Safe ingestion checks prevent malformed spreadsheets from corrupting production SQLite/Postgres state.',
    },
    studio: {
      appName: 'vendor-intake-hub',
      version: 'v0.2.2',
      persistence: 'PostgreSQL + GCS',
      accessMode: 'Private IAM Only (--no-allow-unauthenticated)',
      previewTitle: 'Vendor Onboarding Checklist Hub',
      previewSubtitle: 'Replaced manual email spreadsheet chasing',
      previewMetrics: [
        { label: 'Active Vendors', value: '19' },
        { label: 'Checklist SLA', value: '98%' },
        { label: 'Saved Hrs/Wk', value: '6.5h' },
      ],
      previewItems: [
        { id: 'VND-21', title: 'Security Questionnaire Verified', owner: 'Ops Desk', status: 'Ready' },
        { id: 'VND-22', title: 'Banking & Tax Docs Uploaded', owner: 'Procurement', status: 'Review' },
        { id: 'VND-23', title: 'UAT Sandbox Provisioned', owner: 'IT Support', status: 'Ready' },
      ],
      checkpoints: [
        {
          tag: 'v0.2.2',
          headline: 'One-click Excel summary export & SLA status badges',
          timestamp: 'Today 09:40',
          status: 'live',
        },
        {
          tag: 'v0.2.0',
          headline: 'Initial vendor intake workflow published to Cloud Run',
          timestamp: '3 days ago',
          status: 'checkpoint',
        },
      ],
    },
    cua: {
      targetUrl: 'https://vendor-intake-hub.example.run.app',
      goal: 'Verify vendor onboarding SLA badges and export summary button in headless Chromium.',
      steps: [
        { step: 1, action: 'Open Vendor Intake Hub', target: '/dashboard', status: 'passed' },
        { step: 2, action: 'Toggle Ready filter', target: 'button[data-status="ready"]', status: 'passed' },
        { step: 3, action: 'Trigger preview toast', target: 'button#export-summary', status: 'passed' },
        { step: 4, action: 'Publish Teams card', target: 'allow_release_headline=true', status: 'captured' },
      ],
      contactSheetFrames: [
        { id: 'f00', label: 'f00 · 0.0s', caption: 'Vendor dashboard view' },
        { id: 'f01', label: 'f01 · 0.9s', caption: 'Ready status filter' },
        { id: 'f02', label: 'f02 · 1.8s', caption: 'Export summary trigger' },
        { id: 'f03', label: 'f03 · 2.9s', caption: 'Success banner captured' },
      ],
      teamsCard: {
        headline: 'Release Note · vendor-intake-hub v0.2.2',
        appLabel: 'vendor-intake-hub',
        version: 'v0.2.2',
        summaryBullets: [
          'Shipped Excel summary export and live SLA status indicators.',
          'All E2E browser assertions passed via Computer-Use QA.',
          'Zero downtime Blue-Green traffic shift completed.',
        ],
        mp4Label: 'Watch Full QA Walkthrough (.mp4)',
      },
    },
    askask: {
      agentName: 'Enterprise Operations Support Agent',
      suiteId: 'ops-intake-v1',
      envFlow: ['sbx', 'dev', 'uat', 'prod'],
      meanScore: '94.2%',
      stdDev: '±2.1%',
      passAt5: '100.0% (10/10)',
      passPow5: '90.0% (9/10)',
      flakyCount: 1,
      cases: [
        {
          id: 'O003',
          question: 'Which teams must sign off before granting a new vendor UAT sandbox access?',
          expectedBehavior: 'List Procurement, InfoSec clearance, and Service Owner sign-off in sequence.',
          runs: [
            {
              runIndex: 1,
              score: 1.0,
              status: 'PASS',
              turns: [
                {
                  user: 'Who needs to approve before a vendor gets UAT sandbox access?',
                  agent:
                    'You need Procurement registration, InfoSec baseline clearance, and final Service Owner approval before sandbox credentials are issued.',
                },
              ],
              judgeReason: 'All three mandatory gates named in correct order.',
            },
            {
              runIndex: 5,
              score: 0.5,
              status: 'PARTIAL',
              turns: [
                {
                  user: 'Who needs to approve before a vendor gets UAT sandbox access?',
                  agent: 'Ask IT Support and your Service Owner to provision sandbox credentials.',
                },
              ],
              judgeReason: 'Missed InfoSec baseline clearance prerequisite.',
            },
          ],
        },
      ],
      xlsxRowPreview: {
        caseId: 'O003',
        actualAnswer: '[Run 5/5 · PARTIAL] Omitted mandatory InfoSec baseline clearance step.',
        actualSource: 'Ops_Vendor_SOP_2026.pdf#p7',
        remarks: 'Compare Runs flagged minor regression after prompt condensation.',
      },
    },
  },
];
