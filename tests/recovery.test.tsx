import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { loadModule, RouteView } from '@/components/layout/Recovery';

it('contains a render error, keeps the shell and recovers without a reload', () => {
  const log = vi.spyOn(console,'error').mockImplementation(() => {});
  let broken = true;
  function Page() {
    if (broken) throw new Error('render failed');
    return <p>Ready</p>;
  }
  try {
    render(<MemoryRouter><header>Shell</header><RouteView><Page /></RouteView></MemoryRouter>);
    expect(screen.getByText('Shell')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('stopped rendering');
    broken = false;
    fireEvent.click(screen.getByText('Retry'));
    expect(screen.getByText('Ready')).toBeVisible();
  } finally { log.mockRestore(); }
});

it('discards a failed lazy wrapper only on an explicit retry', async () => {
  const log = vi.spyOn(console,'error').mockImplementation(() => {});
  let attempts = 0;
  const Module = loadModule(async () => {
    if (!attempts++) throw new Error('chunk download failed');
    return { default: () => <p>Loaded</p> };
  });
  try {
    render(<MemoryRouter><RouteView><Module /></RouteView></MemoryRouter>);
    fireEvent.click(await screen.findByText('Retry'));
    expect(await screen.findByText('Loaded')).toBeVisible();
    expect(attempts).toBe(2);
  } finally { log.mockRestore(); }
});
