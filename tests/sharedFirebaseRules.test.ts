import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
const server = readFileSync(new URL("../server.ts", import.meta.url), "utf8");
const rulesPath = fileURLToPath(new URL("../firestore.rules", import.meta.url));

test("shared Firebase rules retain App-of-rokaya collections", () => {
  for (const pattern of [
    "match /users/{userId}",
    "match /moduleProgress/{moduleId}",
    "match /journal/{",
    "match /checkIns/{",
    "match /specialists/{specialistId}",
    "match /appointments/{appointmentId}",
    "match /cmsState/{stateId}",
    "match /cmsMedia/{mediaId}",
    "match /cmsVersions/{versionId}",
    "match /cmsAuditLogs/{logId}",
    "match /supportRequests/{requestId}",
  ]) {
    assert.ok(rules.includes(pattern), "Missing shared collection rule: " + pattern + " in " + rulesPath);
  }
});

test("Recovery DZ data uses isolated namespaces", () => {
  for (const collection of [
    "recoveryCmsState",
    "recoveryCmsAuditLogs",
    "recoverySpecialistRoles",
    "recoveryAppointments",
  ]) {
    assert.ok(rules.includes("match /" + collection + "/"), "Missing Recovery rule for " + collection);
    assert.ok(server.includes(collection), "API is not using isolated collection " + collection);
  }
  assert.ok(server.includes('"recoveryAppointments"'));
  assert.ok(!server.includes('"appointments"'), "Recovery API must not query App-of-rokaya appointments.");
});

test("only an admin can provision a Recovery specialist marker", () => {
  const marker = rules.slice(
    rules.indexOf("match /recoverySpecialistRoles/{targetUid}"),
    rules.indexOf("match /recoveryAppointments/{appointmentId}")
  );
  assert.ok(marker.includes("allow create:") && marker.includes("isAdmin()"));
  assert.ok(marker.includes("allow update: if false;"));
  assert.ok(marker.includes("getAfter(/databases/$(database)/documents/users/$(targetUid)).data.role == 'specialist'"));
  assert.ok(marker.includes("allow delete: if isValidId(targetUid) && isAdmin();"));
});

test("Recovery appointment creation is owner-scoped and consent-gated", () => {
  const appointments = rules.slice(rules.indexOf("match /recoveryAppointments/{appointmentId}"));
  assert.ok(appointments.includes("incoming().createdByUid == request.auth.uid"));
  assert.ok(appointments.includes("validRecoveryAppointment(incoming())"));
  const validatorStart = rules.indexOf("function validRecoveryAppointment");
  const validatorEnd = rules.indexOf("match /recoveryCmsState/");
  assert.ok(rules.slice(validatorStart, validatorEnd).includes("data.consentDataProcessing == true"));
  assert.ok(appointments.includes("incoming().status == 'requested'"));
  assert.ok(appointments.includes("data.createdByUid == request.auth.uid") || appointments.includes("resource.data.createdByUid == request.auth.uid"));
  assert.ok(appointments.includes("resource.data.assignedSpecialistUid == request.auth.uid"));
  assert.ok(appointments.includes("allow delete: if false;"));
});

test("API validates verified Firebase bearer tokens and derives user identity", () => {
  assert.ok(server.includes('header?.startsWith("Bearer ")'));
  assert.ok(server.includes('"/accounts:lookup?key="'));
  assert.ok(server.includes("user.emailVerified !== true"));
  assert.ok(server.includes("firebaseUser = user"));
  assert.ok(server.includes("const role = await getRole(token, user.uid, user.email)"));
  assert.ok(server.includes("authReq.firebaseUser!.uid"));
});
