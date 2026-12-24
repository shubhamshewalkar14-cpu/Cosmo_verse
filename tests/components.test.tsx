import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DataBadge } from '@/components/shared/DataBadge';
import { Sidebar, NAV_ITEMS } from '@/components/layout/Sidebar';
import { sendAssistantMessage } from '@/lib/apiClient';

describe('Core UI & Offline Assistant', () => {
  it('renders honest provenance DataBadges', () => {
    render(<DataBadge provenance="ESTIMATE" />);
    expect(screen.getByText(/Estimate/i)).toBeInTheDocument();
  });

  it('renders all 16 navigation modules in the Sidebar', () => {
    expect(NAV_ITEMS).toHaveLength(16);
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar />
      </MemoryRouter>
    );
    expect(screen.getByText('Mission Control')).toBeInTheDocument();
    expect(screen.getByText('Solar System')).toBeInTheDocument();
    expect(screen.getByText('Gravity Sandbox')).toBeInTheDocument();
    expect(screen.getByText('Exoplanets')).toBeInTheDocument();
    expect(screen.getByText('Stellar Evolution')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('provides curated offline answers when backend is unreachable', async () => {
    const res = await sendAssistantMessage('Tell me about Saturn', [], 'Saturn');
    expect(res.source).toBe('offline-knowledge');
    expect(res.reply).toContain('Saturn');
  });
});
