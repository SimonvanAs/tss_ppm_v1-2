import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SidebarItem } from './SidebarItem';

const renderWithRouter = (ui, { initialEntries = ['/'] } = {}) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      {ui}
    </MemoryRouter>
  );
};

const TestIcon = () => <span data-testid="test-icon">Icon</span>;

describe('SidebarItem', () => {
  describe('rendering', () => {
    it('should render a navigation link', () => {
      renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Test Link" collapsed={false} />
      );

      expect(screen.getByRole('link')).toBeInTheDocument();
    });

    it('should render with correct href', () => {
      renderWithRouter(
        <SidebarItem to="/my-reviews" icon={<TestIcon />} label="My Reviews" collapsed={false} />
      );

      expect(screen.getByRole('link')).toHaveAttribute('href', '/my-reviews');
    });

    it('should render icon', () => {
      renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Test" collapsed={false} />
      );

      expect(screen.getByTestId('test-icon')).toBeInTheDocument();
    });

    it('should wrap icon in sidebar-item-icon span', () => {
      const { container } = renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Test" collapsed={false} />
      );

      const iconWrapper = container.querySelector('.sidebar-item-icon');
      expect(iconWrapper).toBeInTheDocument();
      expect(iconWrapper).toHaveAttribute('aria-hidden', 'true');
    });

    it('should have sidebar-item class', () => {
      const { container } = renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Test" collapsed={false} />
      );

      const link = container.querySelector('.sidebar-item');
      expect(link).toBeInTheDocument();
    });
  });

  describe('label visibility', () => {
    it('should show label when NOT collapsed', () => {
      renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Navigation Label" collapsed={false} />
      );

      expect(screen.getByText('Navigation Label')).toBeInTheDocument();
    });

    it('should hide label when collapsed', () => {
      renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Navigation Label" collapsed={true} />
      );

      expect(screen.queryByText('Navigation Label')).not.toBeInTheDocument();
    });

    it('should have sidebar-item-label class on label', () => {
      const { container } = renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Test Label" collapsed={false} />
      );

      const labelWrapper = container.querySelector('.sidebar-item-label');
      expect(labelWrapper).toBeInTheDocument();
      expect(labelWrapper).toHaveTextContent('Test Label');
    });
  });

  describe('tooltip behavior', () => {
    it('should have title attribute when collapsed', () => {
      renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Tooltip Text" collapsed={true} />
      );

      expect(screen.getByRole('link')).toHaveAttribute('title', 'Tooltip Text');
    });

    it('should NOT have title attribute when NOT collapsed', () => {
      renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="No Tooltip" collapsed={false} />
      );

      expect(screen.getByRole('link')).not.toHaveAttribute('title');
    });
  });

  describe('active state', () => {
    it('should have active class when route matches', () => {
      const { container } = renderWithRouter(
        <SidebarItem to="/current-page" icon={<TestIcon />} label="Current" collapsed={false} />,
        { initialEntries: ['/current-page'] }
      );

      const link = container.querySelector('.sidebar-item');
      expect(link).toHaveClass('active');
    });

    it('should NOT have active class when route does not match', () => {
      const { container } = renderWithRouter(
        <SidebarItem to="/other-page" icon={<TestIcon />} label="Other" collapsed={false} />,
        { initialEntries: ['/current-page'] }
      );

      const link = container.querySelector('.sidebar-item');
      expect(link).not.toHaveClass('active');
    });
  });

  describe('different routes', () => {
    it('should render /my-reviews link correctly', () => {
      renderWithRouter(
        <SidebarItem to="/my-reviews" icon={<TestIcon />} label="My Reviews" collapsed={false} />
      );

      expect(screen.getByRole('link')).toHaveAttribute('href', '/my-reviews');
      expect(screen.getByText('My Reviews')).toBeInTheDocument();
    });

    it('should render /team link correctly', () => {
      renderWithRouter(
        <SidebarItem to="/team" icon={<TestIcon />} label="Team" collapsed={false} />
      );

      expect(screen.getByRole('link')).toHaveAttribute('href', '/team');
      expect(screen.getByText('Team')).toBeInTheDocument();
    });

    it('should render /admin/users link correctly', () => {
      renderWithRouter(
        <SidebarItem to="/admin/users" icon={<TestIcon />} label="Users" collapsed={false} />
      );

      expect(screen.getByRole('link')).toHaveAttribute('href', '/admin/users');
      expect(screen.getByText('Users')).toBeInTheDocument();
    });

    it('should render /hr/reviews link correctly', () => {
      renderWithRouter(
        <SidebarItem to="/hr/reviews" icon={<TestIcon />} label="All Reviews" collapsed={false} />
      );

      expect(screen.getByRole('link')).toHaveAttribute('href', '/hr/reviews');
      expect(screen.getByText('All Reviews')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('should mark icon as aria-hidden', () => {
      const { container } = renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Test" collapsed={false} />
      );

      const iconWrapper = container.querySelector('.sidebar-item-icon');
      expect(iconWrapper).toHaveAttribute('aria-hidden', 'true');
    });

    it('should be keyboard navigable (role=link)', () => {
      renderWithRouter(
        <SidebarItem to="/test" icon={<TestIcon />} label="Test" collapsed={false} />
      );

      expect(screen.getByRole('link')).toBeInTheDocument();
    });
  });
});
