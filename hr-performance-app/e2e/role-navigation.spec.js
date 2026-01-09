import { test, expect } from '@playwright/test';

/**
 * E2E tests for role-based navigation
 *
 * These tests verify that:
 * - Sidebar navigation shows correct sections based on user role
 * - Protected routes enforce role requirements
 * - Mobile navigation works correctly
 * - Role switching updates navigation visibility
 */

test.describe('Role-Based Sidebar Navigation', () => {
  // Helper to switch role using dev role switcher
  const switchRole = async (page, role) => {
    const switcher = page.locator('.dev-role-switcher select');
    await switcher.selectOption(role);
    // Wait for role change to take effect
    await page.waitForTimeout(100);
  };

  test.describe('Employee Role Navigation', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/my-reviews');
      await switchRole(page, 'EMPLOYEE');
    });

    test('should show MAIN section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/my-reviews"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/history"]')).toBeVisible();
    });

    test('should NOT show MANAGER section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/team"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/approvals"]')).not.toBeVisible();
    });

    test('should NOT show HR section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/hr/reviews"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/analytics"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/calibration"]')).not.toBeVisible();
    });

    test('should NOT show ADMIN section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/admin/users"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/admin/opcos"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/admin/settings"]')).not.toBeVisible();
    });

    test('should navigate to My Reviews page', async ({ page }) => {
      await page.click('a[href="/my-reviews"]');
      await expect(page).toHaveURL(/\/my-reviews/);
    });

    test('should navigate to History page', async ({ page }) => {
      await page.click('a[href="/history"]');
      await expect(page).toHaveURL(/\/history/);
    });
  });

  test.describe('Manager Role Navigation', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/my-reviews');
      await switchRole(page, 'MANAGER');
    });

    test('should show MAIN section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/my-reviews"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/history"]')).toBeVisible();
    });

    test('should show MANAGER section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/team"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/approvals"]')).toBeVisible();
    });

    test('should NOT show HR section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/hr/reviews"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/analytics"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/calibration"]')).not.toBeVisible();
    });

    test('should NOT show ADMIN section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/admin/users"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/admin/settings"]')).not.toBeVisible();
    });

    test('should navigate to Team page', async ({ page }) => {
      await page.click('a[href="/team"]');
      await expect(page).toHaveURL(/\/team/);
    });

    test('should navigate to Approvals page', async ({ page }) => {
      await page.click('a[href="/approvals"]');
      await expect(page).toHaveURL(/\/approvals/);
    });
  });

  test.describe('HR Role Navigation', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/my-reviews');
      await switchRole(page, 'HR');
    });

    test('should show MAIN section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/my-reviews"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/history"]')).toBeVisible();
    });

    test('should show MANAGER section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/team"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/approvals"]')).toBeVisible();
    });

    test('should show HR section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/hr/reviews"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/analytics"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/calibration"]')).toBeVisible();
    });

    test('should NOT show ADMIN section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/admin/users"]')).not.toBeVisible();
      await expect(sidebar.locator('a[href="/admin/settings"]')).not.toBeVisible();
    });

    test('should navigate to All Reviews page', async ({ page }) => {
      await page.click('a[href="/hr/reviews"]');
      await expect(page).toHaveURL(/\/hr\/reviews/);
    });

    test('should navigate to Analytics page', async ({ page }) => {
      await page.click('a[href="/analytics"]');
      await expect(page).toHaveURL(/\/analytics/);
    });

    test('should navigate to Calibration page', async ({ page }) => {
      await page.click('a[href="/calibration"]');
      await expect(page).toHaveURL(/\/calibration/);
    });
  });

  test.describe('Admin Role Navigation', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/my-reviews');
      await switchRole(page, 'ADMIN');
    });

    test('should show MAIN section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/my-reviews"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/history"]')).toBeVisible();
    });

    test('should show MANAGER section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/team"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/approvals"]')).toBeVisible();
    });

    test('should show HR section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/hr/reviews"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/analytics"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/calibration"]')).toBeVisible();
    });

    test('should show ADMIN section links', async ({ page }) => {
      const sidebar = page.locator('aside.sidebar');
      await expect(sidebar.locator('a[href="/admin/users"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/admin/opcos"]')).toBeVisible();
      await expect(sidebar.locator('a[href="/admin/settings"]')).toBeVisible();
    });

    test('should navigate to Admin Users page', async ({ page }) => {
      await page.click('a[href="/admin/users"]');
      await expect(page).toHaveURL(/\/admin\/users/);
    });

    test('should navigate to Admin OpCos page', async ({ page }) => {
      await page.click('a[href="/admin/opcos"]');
      await expect(page).toHaveURL(/\/admin\/opcos/);
    });

    test('should navigate to Admin Settings page', async ({ page }) => {
      await page.click('a[href="/admin/settings"]');
      await expect(page).toHaveURL(/\/admin\/settings/);
    });
  });
});

test.describe('Protected Route Access', () => {
  test.describe('Employee accessing restricted routes', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/my-reviews');
      await page.locator('.dev-role-switcher select').selectOption('EMPLOYEE');
      await page.waitForTimeout(100);
    });

    test('should show access denied for Team page', async ({ page }) => {
      await page.goto('/team');
      // Should show access denied or redirect
      await expect(page.locator('.auth-denied, .access-denied')).toBeVisible();
    });

    test('should show access denied for HR Reviews page', async ({ page }) => {
      await page.goto('/hr/reviews');
      await expect(page.locator('.auth-denied, .access-denied')).toBeVisible();
    });

    test('should show access denied for Admin page', async ({ page }) => {
      await page.goto('/admin');
      await expect(page.locator('.auth-denied, .access-denied')).toBeVisible();
    });
  });

  test.describe('Manager accessing restricted routes', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/my-reviews');
      await page.locator('.dev-role-switcher select').selectOption('MANAGER');
      await page.waitForTimeout(100);
    });

    test('should access Team page successfully', async ({ page }) => {
      await page.goto('/team');
      await expect(page.locator('.auth-denied')).not.toBeVisible();
      await expect(page.locator('.page-title, .team-page')).toBeVisible();
    });

    test('should show access denied for HR Reviews page', async ({ page }) => {
      await page.goto('/hr/reviews');
      await expect(page.locator('.auth-denied, .access-denied')).toBeVisible();
    });

    test('should show access denied for Admin page', async ({ page }) => {
      await page.goto('/admin');
      await expect(page.locator('.auth-denied, .access-denied')).toBeVisible();
    });
  });

  test.describe('HR accessing restricted routes', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/my-reviews');
      await page.locator('.dev-role-switcher select').selectOption('HR');
      await page.waitForTimeout(100);
    });

    test('should access Team page successfully', async ({ page }) => {
      await page.goto('/team');
      await expect(page.locator('.auth-denied')).not.toBeVisible();
      await expect(page.locator('.page-title, .team-page')).toBeVisible();
    });

    test('should access HR Reviews page successfully', async ({ page }) => {
      await page.goto('/hr/reviews');
      await expect(page.locator('.auth-denied')).not.toBeVisible();
    });

    test('should show access denied for Admin page', async ({ page }) => {
      await page.goto('/admin');
      await expect(page.locator('.auth-denied, .access-denied')).toBeVisible();
    });
  });

  test.describe('Admin accessing all routes', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/my-reviews');
      await page.locator('.dev-role-switcher select').selectOption('ADMIN');
      await page.waitForTimeout(100);
    });

    test('should access Team page successfully', async ({ page }) => {
      await page.goto('/team');
      await expect(page.locator('.auth-denied')).not.toBeVisible();
    });

    test('should access HR Reviews page successfully', async ({ page }) => {
      await page.goto('/hr/reviews');
      await expect(page.locator('.auth-denied')).not.toBeVisible();
    });

    test('should access Admin page successfully', async ({ page }) => {
      await page.goto('/admin');
      await expect(page.locator('.auth-denied')).not.toBeVisible();
      await expect(page.locator('.admin-sidebar, .admin-layout')).toBeVisible();
    });
  });
});

test.describe('Mobile Sidebar Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/my-reviews');
  });

  test('should have mobile menu toggle button', async ({ page }) => {
    const menuButton = page.locator('.mobile-menu-btn, .sidebar-toggle-mobile, [aria-label*="menu" i]');
    await expect(menuButton).toBeVisible();
  });

  test('should open sidebar when toggle button is clicked', async ({ page }) => {
    const menuButton = page.locator('.mobile-menu-btn, .sidebar-toggle-mobile, [aria-label*="menu" i]');
    await menuButton.click();

    const sidebar = page.locator('aside.sidebar');
    await expect(sidebar).toHaveClass(/mobile-open|open/);
  });

  test('should show overlay when sidebar is open', async ({ page }) => {
    const menuButton = page.locator('.mobile-menu-btn, .sidebar-toggle-mobile, [aria-label*="menu" i]');
    await menuButton.click();

    const overlay = page.locator('.sidebar-overlay');
    await expect(overlay).toBeVisible();
  });

  test('should close sidebar when overlay is clicked', async ({ page }) => {
    const menuButton = page.locator('.mobile-menu-btn, .sidebar-toggle-mobile, [aria-label*="menu" i]');
    await menuButton.click();

    const overlay = page.locator('.sidebar-overlay');
    await overlay.click();

    const sidebar = page.locator('aside.sidebar');
    await expect(sidebar).not.toHaveClass(/mobile-open/);
  });

  test('should close sidebar after navigating', async ({ page }) => {
    const menuButton = page.locator('.mobile-menu-btn, .sidebar-toggle-mobile, [aria-label*="menu" i]');
    await menuButton.click();

    // Click a navigation link
    await page.click('a[href="/history"]');

    // Sidebar should close
    const sidebar = page.locator('aside.sidebar');
    await expect(sidebar).not.toHaveClass(/mobile-open/);
  });
});

test.describe('Sidebar Collapse Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/my-reviews');
  });

  test('should have collapse toggle button', async ({ page }) => {
    const toggleButton = page.locator('.sidebar-toggle');
    await expect(toggleButton).toBeVisible();
  });

  test('should collapse sidebar when toggle is clicked', async ({ page }) => {
    const toggleButton = page.locator('.sidebar-toggle');
    await toggleButton.click();

    const sidebar = page.locator('aside.sidebar');
    await expect(sidebar).toHaveClass(/collapsed/);
  });

  test('should hide section titles when collapsed', async ({ page }) => {
    const toggleButton = page.locator('.sidebar-toggle');
    await toggleButton.click();

    // Section titles should be hidden
    const sectionTitle = page.locator('.sidebar-section-title');
    await expect(sectionTitle.first()).not.toBeVisible();
  });

  test('should show tooltips on items when collapsed', async ({ page }) => {
    const toggleButton = page.locator('.sidebar-toggle');
    await toggleButton.click();

    // Items should have title attribute for tooltips when collapsed
    const firstItem = page.locator('.sidebar-item').first();
    await expect(firstItem).toHaveAttribute('title');
  });

  test('should expand sidebar when toggle is clicked again', async ({ page }) => {
    const toggleButton = page.locator('.sidebar-toggle');
    await toggleButton.click(); // Collapse
    await toggleButton.click(); // Expand

    const sidebar = page.locator('aside.sidebar');
    await expect(sidebar).not.toHaveClass(/collapsed/);
  });

  test('should persist collapsed state', async ({ page }) => {
    const toggleButton = page.locator('.sidebar-toggle');
    await toggleButton.click();

    // Reload page
    await page.reload();

    // Sidebar should still be collapsed
    const sidebar = page.locator('aside.sidebar');
    await expect(sidebar).toHaveClass(/collapsed/);
  });
});

test.describe('Role Switching Updates Navigation', () => {
  test('should update navigation when switching from Employee to Manager', async ({ page }) => {
    await page.goto('/my-reviews');
    await page.locator('.dev-role-switcher select').selectOption('EMPLOYEE');
    await page.waitForTimeout(100);

    const sidebar = page.locator('aside.sidebar');

    // As Employee, Team link should not be visible
    await expect(sidebar.locator('a[href="/team"]')).not.toBeVisible();

    // Switch to Manager
    await page.locator('.dev-role-switcher select').selectOption('MANAGER');
    await page.waitForTimeout(100);

    // Now Team link should be visible
    await expect(sidebar.locator('a[href="/team"]')).toBeVisible();
  });

  test('should update navigation when switching from Manager to HR', async ({ page }) => {
    await page.goto('/my-reviews');
    await page.locator('.dev-role-switcher select').selectOption('MANAGER');
    await page.waitForTimeout(100);

    const sidebar = page.locator('aside.sidebar');

    // As Manager, HR Reviews link should not be visible
    await expect(sidebar.locator('a[href="/hr/reviews"]')).not.toBeVisible();

    // Switch to HR
    await page.locator('.dev-role-switcher select').selectOption('HR');
    await page.waitForTimeout(100);

    // Now HR Reviews link should be visible
    await expect(sidebar.locator('a[href="/hr/reviews"]')).toBeVisible();
  });

  test('should update navigation when switching from HR to Admin', async ({ page }) => {
    await page.goto('/my-reviews');
    await page.locator('.dev-role-switcher select').selectOption('HR');
    await page.waitForTimeout(100);

    const sidebar = page.locator('aside.sidebar');

    // As HR, Admin Users link should not be visible
    await expect(sidebar.locator('a[href="/admin/users"]')).not.toBeVisible();

    // Switch to Admin
    await page.locator('.dev-role-switcher select').selectOption('ADMIN');
    await page.waitForTimeout(100);

    // Now Admin Users link should be visible
    await expect(sidebar.locator('a[href="/admin/users"]')).toBeVisible();
  });
});

test.describe('Navigation Active State', () => {
  test('should highlight active link in sidebar', async ({ page }) => {
    await page.goto('/my-reviews');

    const activeLink = page.locator('a[href="/my-reviews"].active');
    await expect(activeLink).toBeVisible();
  });

  test('should update active state when navigating', async ({ page }) => {
    await page.goto('/my-reviews');

    // Navigate to History
    await page.click('a[href="/history"]');

    // History link should be active
    const activeHistoryLink = page.locator('a[href="/history"].active');
    await expect(activeHistoryLink).toBeVisible();

    // My Reviews link should not be active
    const myReviewsLink = page.locator('a[href="/my-reviews"]');
    await expect(myReviewsLink).not.toHaveClass(/active/);
  });
});

test.describe('User Profile in Sidebar', () => {
  test('should display user name', async ({ page }) => {
    await page.goto('/my-reviews');

    const userName = page.locator('.sidebar-user-name');
    await expect(userName).toBeVisible();
  });

  test('should display user role', async ({ page }) => {
    await page.goto('/my-reviews');

    const userRole = page.locator('.sidebar-user-role');
    await expect(userRole).toBeVisible();
  });

  test('should update role display when switching roles', async ({ page }) => {
    await page.goto('/my-reviews');

    // Switch to Employee
    await page.locator('.dev-role-switcher select').selectOption('EMPLOYEE');
    await page.waitForTimeout(100);

    const userRole = page.locator('.sidebar-user-role');
    await expect(userRole).toHaveText(/EMPLOYEE/);

    // Switch to Admin
    await page.locator('.dev-role-switcher select').selectOption('ADMIN');
    await page.waitForTimeout(100);

    await expect(userRole).toHaveText(/ADMIN/);
  });

  test('should have logout button', async ({ page }) => {
    await page.goto('/my-reviews');

    const logoutBtn = page.locator('.sidebar-logout-btn, button[aria-label="Logout"]');
    await expect(logoutBtn).toBeVisible();
  });
});
