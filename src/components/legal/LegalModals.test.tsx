import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LegalDialog } from './LegalModals';

describe('LegalDialog', () => {
  it('stays closed and does not render modal content when activeModal is null', () => {
    render(<LegalDialog activeModal={null} onClose={vi.fn()} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Mentions légales/i })).not.toBeInTheDocument();
  });

  it('opens Mentions légales dialog with aria-labelledby and closes on button click', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<LegalDialog activeModal="mentions" onClose={onClose} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('open');
    const heading = screen.getByRole('heading', { name: 'Mentions légales' });
    expect(dialog).toHaveAttribute('aria-labelledby', heading.id);
    expect(screen.getByText(/INGECO TERRITOIRES/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fermer la fenêtre légale' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<LegalDialog activeModal={null} onClose={onClose} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('opens Politique de confidentialité (RGPD) with controller, purpose, retention, and erasure rights', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<LegalDialog activeModal="confidentialite" onClose={onClose} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('open');
    expect(
      screen.getByRole('heading', { name: 'Politique de confidentialité (RGPD)' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Responsable du traitement')).toBeInTheDocument();
    expect(screen.getByText('Finalités et base légale')).toBeInTheDocument();
    expect(screen.getByText('Durée de conservation')).toBeInTheDocument();
    expect(screen.getByText(/droit à l’effacement/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "J'ai compris" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape key, dialog cancel event, dialog close event, and backdrop click', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<LegalDialog activeModal="confidentialite" onClose={onClose} />);

    const dialog = screen.getByRole('dialog');

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent(dialog, new Event('close'));
    expect(onClose).toHaveBeenCalledTimes(3);

    await user.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(4);

    // Clicking inside the dialog content does not trigger backdrop close
    await user.click(screen.getByText('Responsable du traitement'));
    expect(onClose).toHaveBeenCalledTimes(4);
  });
});
