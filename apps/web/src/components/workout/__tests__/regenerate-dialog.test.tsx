import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegenerateDialog } from '../regenerate-dialog';

describe('RegenerateDialog', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <RegenerateDialog open={false} pending={false} onConfirm={() => {}} onCancel={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('confirms and cancels', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<RegenerateDialog open pending={false} onConfirm={onConfirm} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole('button', { name: 'Regenerate' }));
    expect(onConfirm).toHaveBeenCalledOnce();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('disables actions while pending', () => {
    render(<RegenerateDialog open pending onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole('button', { name: 'Regenerating…' })).toBeDisabled();
  });
});
