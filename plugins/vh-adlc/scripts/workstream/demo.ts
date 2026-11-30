import { initializeLedger } from "./ledger";

export const demoId = "workstream-demo";

export function demoLedger() {
  const now = new Date().toISOString();
  const observed = { host: "Mac", harness: "Codex", checkedAt: now, owner: "Nothing", blockers: [] };
  return initializeLedger("", {
    schemaVersion: 1,
    revision: 1,
    publishedAt: now,
    workstream: { id: demoId, title: "Release readiness", description: "Dashboard and delivery checks" },
    progress: "The first dashboard build is ready for a local walkthrough. Delivery work is waiting on the pilot audience.",
    sessions: [
      { ...observed, id: "dashboard", name: "Dashboard pilot", state: "active",
        activity: "Checking the read-only view against a local ledger.", next: "Walk through the Mac dashboard." },
      { ...observed, id: "delivery", name: "Pilot delivery", state: "blocked",
        activity: "Preparing a ledger the pilot audience can access.", next: "Confirm the readers before publishing.",
        owner: "Choose the pilot audience.", blockers: [{ id: "audience", label: "Pilot audience" }] },
      { ...observed, id: "ledger", name: "Ledger format", state: "done",
        activity: "Preserved verified outcomes through session updates.", next: "Ready for the pilot." },
    ],
    asks: [{
      id: "audience", sessionId: "delivery", title: "Who should see the pilot ledger?",
      reason: "The automated publisher needs an audience before it can publish session details.",
      target: "Pilot ledger access", channel: "Workstream chat",
      options: [
        { label: "Pilot team only", detail: "Set up a ledger for the pilot team.", reply: "pilot audience: team only" },
        { label: "Local walkthrough", detail: "Use the local rehearsal ledger first.", reply: "pilot audience: local rehearsal" },
      ],
    }],
    outcomes: [
      { id: "reader", kind: "built", title: "Mac reader is available",
        detail: "The dashboard reads a validated snapshot over loopback.", recordedAt: now },
      { id: "access", kind: "decision", sessionId: "dashboard", title: "Use a per-run password",
        detail: "The Mac pilot stays on loopback with a fresh password every run.", recordedAt: now },
      { id: "format", kind: "decision", sessionId: "ledger", title: "Keep the ledger revisioned",
        detail: "Session updates retain the previous deliveries and decisions.", recordedAt: now },
    ],
  });
}
