import { test, expect } from '@playwright/test';

test('Preview leaves pickup on hold until an active missing-child case is resolved', async ({ page }) => {
  const by = (id: string) => page.getByTestId(id);
  async function role(name: string) {
    await by('account-menu').click();
    await by('account-choice-' + name).click();
  }
  await page.goto('/?view=instructor');
  await by('instructor-report-missing').click();
  await by('radio-child').selectOption('demo-child-01');
  await by('radio-place').fill('Lower lodge entrance');
  await by('radio-save').click();
  await by('ops-close').click();
  await expect(by('instructor-found-demo-child-01')).toBeVisible();

  await role('desk');
  const row = by('desk-child-card-demo-child-01');
  await expect(row).toContainText('Missing');
  await expect(by('desk-action-demo-child-01')).toBeDisabled();
  await expect(by('desk-action-demo-child-01')).toHaveText('Release on hold');
  await row.click();
  await expect(by('ops-detail')).toContainText('Release on hold');
  await expect(by('ops-detail')).toContainText('Resolve the active missing-child case');
  await expect(by('pickup-save')).toHaveCount(0);
  await by('ops-close').click();

  await role('instructor');
  await by('instructor-found-demo-child-01').click();
  await expect(by('instructor-found-demo-child-01')).toHaveCount(0);

  await role('desk');
  await expect(by('desk-action-demo-child-01')).toBeEnabled();
  await by('desk-action-demo-child-01').click();
  await by('pickup-adult').selectOption({ label: 'Daniel Chen — Father' });
  await by('pickup-staff').fill('Desk Demo');
  await by('pickup-bib-return').selectOption('outstanding');
  await by('pickup-verified').check();
  await by('pickup-save').click();
  await expect(by('ops-detail')).toContainText('Released to Daniel Chen');
  await expect(by('bib-return-status')).toHaveText('Bib still outstanding');
  await expect(by('desk-action-demo-child-01')).toBeDisabled();
});
