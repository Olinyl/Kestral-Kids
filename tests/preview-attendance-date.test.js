import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewAttendanceFor } from '../public/operations.js';

const today = { childId: 'demo-child-a', lessonDate: '2026-12-12', status: 'checked_in' };
const yesterday = { childId: 'demo-child-a', lessonDate: '2026-12-05', status: 'checked_in' };
const next = { childId: 'demo-child-a', lessonDate: '2026-12-19', status: 'expected' };
const seed = (...attendance) => ({ lessonDate: '2026-12-12', attendance });

test('operational actions target today’s exact attendance row rather than a prior or later lesson', () => {
  const selected = previewAttendanceFor(seed(yesterday, next, today), today.childId);
  assert.equal(selected, today);
});

test('operational actions have no target if only historical or future attendance exists', () => {
  assert.equal(previewAttendanceFor(seed(yesterday, next), today.childId), undefined);
});

test('the original undated fictional records remain actionable on the preview lesson day', () => {
  const legacy = { childId: 'demo-child-a', status: 'expected' };
  assert.equal(previewAttendanceFor(seed(yesterday, legacy, next), today.childId), legacy);
});

test('do not choose either record when two records claim the same lesson day', () => {
  assert.equal(previewAttendanceFor(seed(today, {...today}), today.childId), undefined);
});
