import { expect, test } from '@playwright/test';

test('mobile theme follows system and remembers a manual choice', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page).toHaveURL(/login$/);
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('candidate can build a workbook and complete an interview', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const resume = await context.newPage();
  await resume.setContent('<h1>Experience</h1><p>Built accessible React applications and trained engineers to deliver reliable software for customers.</p>');
  const pdf = await resume.pdf();
  await resume.close();

  await page.goto('/signup');
  await page.getByLabel('Full Name').fill('Casey Taylor');
  await page.getByLabel('Email').fill('casey@example.test');
  await page.getByLabel('Password').fill('Workbook123');
  await page.getByRole('button', { name: 'Create Account' }).click();
  await page.getByRole('link', { name: 'Create your first session' }).click({ timeout: 20000 });
  await page.locator('input[type=file]').setInputFiles({ name: 'experience.pdf', mimeType: 'application/pdf', buffer: pdf });
  await page.getByPlaceholder('Paste the full job description here...').fill('Build accessible React applications for customers.');
  const upload = page.waitForResponse((r) => r.url().endsWith('/api/sessions') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Create session' }).click();
  const uploaded = await upload;
  expect(uploaded.status(), await uploaded.text()).toBe(201);
  await page.getByRole('button', { name: 'Analyze Match' }).first().click();
  await expect(page.getByText('Strong Match')).toBeVisible();
  await page.getByRole('link', { name: 'Practice Interview' }).click();
  await page.getByRole('slider').focus();
  await page.keyboard.press('Home');
  await page.getByRole('button', { name: 'Generate Interview Questions' }).click();
  for (let i = 1; i <= 5; i++) {
    await page.getByRole('textbox').fill('I built accessible components and measured completion rates.');
    await page.getByRole('button', { name: 'Submit Answer' }).click();
    await expect(page.getByText('The example clearly explains the work and its outcome.')).toBeVisible();
    if (i === 1) {
      const endpoint = page.url().replace('5193/sessions', '5093/api/sessions').replace('/interview', '/questions');
      const failure = await page.request.post(endpoint + '/generate', { data: { count: 5, difficulty: 'hard',
        distribution: { behavioral: 2, technical: 2, situational: 1 } } });
      expect(failure.status()).toBe(429);
      const saved = await (await page.request.get(endpoint)).json();
      expect(saved.questions).toHaveLength(5);
      expect(saved.questions[0].evaluation.overall).toBe(8);
    }
    await page.getByRole('button', { name: i === 5 ? 'Finish Interview' : 'Next Question' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Interview Complete!' })).toBeVisible();
  await page.getByRole('link', { name: 'ATS Optimizer' }).click();
  await page.getByRole('link', { name: /experience.pdf/ }).click();
  await page.getByRole('button', { name: 'Run ATS Check' }).first().click();
  await expect(page.getByRole('heading', { name: 'Issues Found' })).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByText('experience.pdf')).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByLabel('Email').fill('casey@example.test');
  await page.getByLabel('Password').fill('Workbook123');
  const login = page.waitForResponse((r) => r.url().endsWith('/api/auth/login') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Sign In' }).click();
  expect((await login).status()).toBe(200);
  await expect(page.getByText('experience.pdf')).toBeVisible({ timeout: 20000 });
  await page.getByRole('link', { name: 'Analytics' }).click();
  await expect(page.getByRole('heading', { name: 'Topic Mastery Breakdown' })).toBeVisible();
  await page.getByRole('link', { name: 'Profile' }).click();
  await expect(page.getByRole('heading', { name: 'Casey Taylor' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page.getByRole('link', { name: 'History' }).click();
  await expect(page.getByText('experience.pdf')).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Delete session' }).click();
  await expect(page.getByText('experience.pdf')).toHaveCount(0);
  expect(errors).toEqual([]);
});
