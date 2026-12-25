import { expect, test } from '@playwright/test';

for (const viewport of [{width:1440,height:960},{width:390,height:844}]) {
test(`Guardian can set dated pickup permission, reject reversed dates and keep desk eligibility in sync at ${viewport.width}px`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await page.goto('/?view=guardian');
  const by = (id: string) => page.getByTestId(id);
  await page.locator('[data-consent]').click();
  await by('consent-emergencyRelationship').selectOption('Mother');
  await by('consent-emergencyRelationship2').selectOption('Father');
  await by('consent-medications').fill('None');
  await by('consent-allergies').fill('Peanut');
  await by('consent-guardianSignature').fill('Demo Guardian');
  await by('consent-confirmAccuracy').check();
  await by('consent-confirmSharing').check();

  const adultRow = (name: string) => page.getByTestId('guardian-pickup-row').filter({hasText:name});
  const mother = adultRow('Alyssa Chen');
  const father = adultRow('Daniel Chen');
  await expect(mother.getByTestId('guardian-pickup-from')).toBeVisible();
  await mother.getByTestId('guardian-pickup-from').fill('2026-12-12');
  await mother.getByTestId('guardian-pickup-until').fill('2026-12-11');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Pickup end date must be on or after its start date');
  await expect(page.getByTestId('consent-guardianSignature')).toBeVisible();
  await mother.getByTestId('guardian-pickup-from').fill('2026-12-10');
  await father.getByTestId('guardian-pickup-from').fill('2026-12-12');
  await father.getByTestId('guardian-pickup-until').fill('2026-12-12');

  await by('consent-pickupInput').fill('Demo Temporary Pickup');
  await by('consent-pickupRelationship').selectOption('Friend');
  await page.locator('[data-pickup-add]').click();
  const temporary = adultRow('Demo Temporary Pickup');
  await temporary.getByTestId('guardian-pickup-from').fill('2026-12-13');
  await temporary.getByTestId('guardian-pickup-until').fill('2026-12-14');
  await by('consent-consentDate').fill('2026-12-12');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await expect(page.locator('.g-consent-dialog')).toBeHidden();

  await page.locator('[data-consent]').click();
  await expect(adultRow('Demo Temporary Pickup').getByTestId('guardian-pickup-from')).toHaveValue('2026-12-13');
  await expect(adultRow('Alyssa Chen').getByTestId('guardian-pickup-until')).toHaveValue('2026-12-11');
  await expect(by('consent-consentDate')).toHaveValue('2026-12-12');
  await page.getByRole('button',{name:'Close consent form'}).click();

  await by('account-menu').click();
  await by('account-choice-desk').click();
  await by('desk-action-demo-child-01').click();
  await expect(by('pickup-adult')).toContainText('Daniel Chen');
  await expect(by('pickup-adult')).not.toContainText('Alyssa Chen');
  await expect(by('pickup-adult')).not.toContainText('Demo Temporary Pickup');
});
}
