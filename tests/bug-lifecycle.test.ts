import { describe, expect, it } from "vitest";
import {
  allowedTransitions,
  canRoleTransition,
  canTransition,
  checkTransition,
} from "@/lib/bug-lifecycle";
import { BUG_STATUSES } from "@/lib/constants";

describe("bug lifecycle state machine", () => {
  it("allows the happy path NEW → TRIAGED → IN_PROGRESS → FIXED → VERIFIED → CLOSED", () => {
    expect(canTransition("NEW", "TRIAGED")).toBe(true);
    expect(canTransition("TRIAGED", "IN_PROGRESS")).toBe(true);
    expect(canTransition("IN_PROGRESS", "FIXED")).toBe(true);
    expect(canTransition("FIXED", "VERIFIED")).toBe(true);
    expect(canTransition("VERIFIED", "CLOSED")).toBe(true);
  });

  it("allows reopening from FIXED, VERIFIED and CLOSED", () => {
    expect(canTransition("FIXED", "REOPENED")).toBe(true);
    expect(canTransition("VERIFIED", "REOPENED")).toBe(true);
    expect(canTransition("CLOSED", "REOPENED")).toBe(true);
    expect(canTransition("REOPENED", "IN_PROGRESS")).toBe(true);
  });

  it("rejects skipping states", () => {
    expect(canTransition("NEW", "FIXED")).toBe(false);
    expect(canTransition("NEW", "VERIFIED")).toBe(false);
    expect(canTransition("IN_PROGRESS", "CLOSED")).toBe(false);
    expect(canTransition("FIXED", "CLOSED")).toBe(false); // must verify first
  });

  it("rejects staying in the same state", () => {
    for (const status of BUG_STATUSES) {
      expect(canTransition(status, status)).toBe(false);
    }
  });

  it("every status has at least one outgoing transition", () => {
    for (const status of BUG_STATUSES) {
      expect(allowedTransitions(status).length).toBeGreaterThan(0);
    }
  });
});

describe("transition role rules", () => {
  it("QA owns triage, verification, reopening and closure", () => {
    expect(canRoleTransition("QA", "TRIAGED")).toBe(true);
    expect(canRoleTransition("QA", "VERIFIED")).toBe(true);
    expect(canRoleTransition("QA", "REOPENED")).toBe(true);
    expect(canRoleTransition("QA", "CLOSED")).toBe(true);
  });

  it("developers cannot verify or close their own fixes", () => {
    expect(canRoleTransition("DEVELOPER", "VERIFIED")).toBe(false);
    expect(canRoleTransition("DEVELOPER", "CLOSED")).toBe(false);
    expect(canRoleTransition("DEVELOPER", "TRIAGED")).toBe(false);
  });

  it("developers own implementation states", () => {
    expect(canRoleTransition("DEVELOPER", "IN_PROGRESS")).toBe(true);
    expect(canRoleTransition("DEVELOPER", "FIXED")).toBe(true);
  });

  it("QA cannot mark a bug fixed", () => {
    expect(canRoleTransition("QA", "FIXED")).toBe(false);
  });

  it("admin can perform every transition", () => {
    for (const status of BUG_STATUSES) {
      if (status === "NEW") continue; // nothing transitions back to NEW
      expect(canRoleTransition("ADMIN", status)).toBe(true);
    }
  });

  it("checkTransition distinguishes invalid transitions from forbidden roles", () => {
    expect(checkTransition("NEW", "FIXED", "ADMIN")).toMatchObject({
      ok: false,
      reason: "INVALID_TRANSITION",
    });
    expect(checkTransition("FIXED", "VERIFIED", "DEVELOPER")).toMatchObject({
      ok: false,
      reason: "FORBIDDEN_ROLE",
    });
    expect(checkTransition("FIXED", "VERIFIED", "QA")).toEqual({ ok: true });
  });
});
