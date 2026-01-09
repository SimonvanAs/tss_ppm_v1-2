import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SidebarSection } from './SidebarSection';

describe('SidebarSection', () => {
  describe('rendering', () => {
    it('should render children', () => {
      render(
        <SidebarSection title="Test Section" collapsed={false}>
          <div>Child Content</div>
        </SidebarSection>
      );

      expect(screen.getByText('Child Content')).toBeInTheDocument();
    });

    it('should render multiple children', () => {
      render(
        <SidebarSection title="Test Section" collapsed={false}>
          <div>First Child</div>
          <div>Second Child</div>
          <div>Third Child</div>
        </SidebarSection>
      );

      expect(screen.getByText('First Child')).toBeInTheDocument();
      expect(screen.getByText('Second Child')).toBeInTheDocument();
      expect(screen.getByText('Third Child')).toBeInTheDocument();
    });

    it('should have sidebar-section class', () => {
      const { container } = render(
        <SidebarSection title="Test Section" collapsed={false}>
          <div>Content</div>
        </SidebarSection>
      );

      expect(container.querySelector('.sidebar-section')).toBeInTheDocument();
    });

    it('should have sidebar-section-items wrapper', () => {
      const { container } = render(
        <SidebarSection title="Test Section" collapsed={false}>
          <div>Content</div>
        </SidebarSection>
      );

      expect(container.querySelector('.sidebar-section-items')).toBeInTheDocument();
    });
  });

  describe('title visibility', () => {
    it('should show title when NOT collapsed', () => {
      render(
        <SidebarSection title="Manager Section" collapsed={false}>
          <div>Content</div>
        </SidebarSection>
      );

      expect(screen.getByText('Manager Section')).toBeInTheDocument();
    });

    it('should hide title when collapsed', () => {
      render(
        <SidebarSection title="Manager Section" collapsed={true}>
          <div>Content</div>
        </SidebarSection>
      );

      expect(screen.queryByText('Manager Section')).not.toBeInTheDocument();
    });

    it('should have sidebar-section-title class on title', () => {
      const { container } = render(
        <SidebarSection title="Test Title" collapsed={false}>
          <div>Content</div>
        </SidebarSection>
      );

      expect(container.querySelector('.sidebar-section-title')).toBeInTheDocument();
      expect(container.querySelector('.sidebar-section-title')).toHaveTextContent('Test Title');
    });
  });

  describe('edge cases', () => {
    it('should render without children', () => {
      const { container } = render(
        <SidebarSection title="Empty Section" collapsed={false} />
      );

      expect(container.querySelector('.sidebar-section')).toBeInTheDocument();
      expect(screen.getByText('Empty Section')).toBeInTheDocument();
    });

    it('should handle empty title', () => {
      const { container } = render(
        <SidebarSection title="" collapsed={false}>
          <div>Content</div>
        </SidebarSection>
      );

      expect(container.querySelector('.sidebar-section')).toBeInTheDocument();
      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });
});
