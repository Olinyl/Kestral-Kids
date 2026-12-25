import { expect, test } from '@playwright/test';

test('Desk release and bib return use the visible lesson, not the child’s previous attendance', async ({ page }) => {
  await page.route('**/demo-fixture.json', async route => {
    const response = await route.fetch();
    const seed = await response.json();
    const current = seed.attendance.find(row => row.childId === 'demo-child-01');
    current.lessonDate = seed.lessonDate;
    // Historical record first: the previous implementation selected it by child ID.
    seed.attendance.unshift({ ...current, lessonDate: '2026-12-05', release: { adult: 'Prior Demo Adult', staff: 'Prior Demo Staff', time: '12:00' }, bibReturned: true });
    await route.fulfill({ response, json: seed });
  });
  await page.goto('/?view=desk');
  const by = (id: string) => page.getByTestId(id);
  await by('desk-action-demo-child-01').click();
  await by('pickup-adult').selectOption({ label: 'Daniel Chen — Father' });
  await by('pickup-staff').fill('Today Demo Staff');
  await by('pickup-bib-return').selectOption('outstanding');
  await by('pickup-verified').check();
  await by('pickup-save').click();
  await expect(by('ops-detail')).toContainText('Released to Daniel Chen');
  await expect(by('ops-detail')).toContainText('Today Demo Staff');
  await expect(by('bib-return-status')).toHaveText('Bib still outstanding');
  await by('record-bib-return').click();
  await expect(by('bib-return-status')).toHaveText('Bib returned');
});
