import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Calendar, Search } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import {
  AlertBanner,
  BackCircleButton,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  CheckboxField,
  EmptyState,
  EventSummaryCard,
  ListRowCard,
  Logo,
  PaginationBar,
  SectionHeader,
  SegmentedControl,
  SelectField,
  Skeleton,
  TextField,
  TextareaField,
  ThemeToggle,
} from './index';

describe('UI Design System Primitives', () => {
  it('renders official Logo in full and compact modes with accessible text', () => {
    const { container, rerender } = render(<Logo size="lg" />);
    expect(screen.getByText('Ingeco Territoires')).toBeInTheDocument();
    const img = container.querySelector('img');
    expect(img).toBeInTheDocument();
    expect(img?.className).not.toContain('hover:scale');

    rerender(<Logo compact />);
    expect(screen.getByText('Ingeco Territoires')).toBeInTheDocument();
    expect(container.querySelector('img')?.className).toContain('h-7');
  });

  it('renders Button variants, disabled and loading states', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(
      <Button variant="cta" size="md" onClick={onClick}>
        Explorer
      </Button>,
    );
    const btn = screen.getByRole('button', { name: 'Explorer' });
    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button variant="primary" loading onClick={onClick}>
        Envoi
      </Button>,
    );
    const loadingBtn = screen.getByRole('button', { name: 'Envoi' });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true');
  });

  it('renders composed Card surfaces with semantic tag', () => {
    render(
      <Card as="article" surface="200" aria-label="Offre locale">
        <CardHeader>
          <CardTitle>Médiateur numérique</CardTitle>
          <CardDescription>Bobigny (93)</CardDescription>
        </CardHeader>
        <CardContent>Accompagnement aux démarches</CardContent>
        <CardFooter>
          <Badge tone="brand">CDI</Badge>
        </CardFooter>
      </Card>,
    );

    const article = screen.getByRole('article', { name: 'Offre locale' });
    expect(article).toBeInTheDocument();
    expect(screen.getByText('Médiateur numérique')).toBeInTheDocument();
    expect(screen.getByText('CDI')).toBeInTheDocument();
  });

  it('links Field labels, hints, and errors via accessible attributes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <form>
        <TextField
          label="Email"
          value=""
          onChange={onChange}
          hint="Votre adresse personnelle"
          error="Saisissez une adresse email valide."
        />
        <SelectField
          label="Contrat"
          value="CDI"
          onChange={onChange}
          options={[
            { value: 'CDI', label: 'CDI' },
            { value: 'CDD', label: 'CDD' },
          ]}
        />
        <TextareaField label="Message" value="" onChange={onChange} />
        <CheckboxField label="Accepter la politique" checked={false} onChange={vi.fn()} />
      </form>,
    );

    const emailInput = screen.getByLabelText('Email');
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Saisissez une adresse email valide.')).toBeInTheDocument();
    await user.type(emailInput, 'a');
    expect(onChange).toHaveBeenCalled();

    expect(screen.getByLabelText('Contrat')).toHaveValue('CDI');
    expect(screen.getByLabelText('Message')).toBeInTheDocument();
    expect(screen.getByLabelText('Accepter la politique')).not.toBeChecked();
  });

  it('handles SegmentedControl selection and pressed state', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SegmentedControl
        ariaLabel="Choisir une rubrique"
        value="agenda"
        onChange={onChange}
        options={[
          { value: 'agenda', label: 'Agenda', icon: Calendar },
          { value: 'actualites', label: 'Actualités' },
        ]}
      />,
    );

    const agendaBtn = screen.getByRole('button', { name: 'Agenda' });
    const newsBtn = screen.getByRole('button', { name: 'Actualités' });
    expect(agendaBtn).toHaveAttribute('aria-pressed', 'true');
    expect(newsBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(newsBtn);
    expect(onChange).toHaveBeenCalledWith('actualites');
  });

  it('renders AlertBanner, EmptyState, Skeleton, and ThemeToggle', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const onAction = vi.fn();
    const onCycle = vi.fn();

    render(
      <div>
        <AlertBanner tone="danger" title="Erreur" onDismiss={onDismiss}>
          Service momentanément indisponible.
        </AlertBanner>
        <AlertBanner tone="success">Demande enregistrée.</AlertBanner>
        <EmptyState
          icon={Search}
          title="Aucun résultat"
          description="Modifiez vos filtres pour élargir votre recherche."
          action={<Button onClick={onAction}>Réinitialiser</Button>}
        />
        <Skeleton className="h-6 w-32" />
        <ThemeToggle theme="system" resolvedTheme="light" onCycle={onCycle} />
      </div>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Service momentanément indisponible.');
    expect(screen.getByRole('status')).toHaveTextContent('Demande enregistrée.');

    await user.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    expect(onAction).toHaveBeenCalledTimes(1);

    const themeBtn = screen.getByRole('button', { name: /Thème/i });
    fireEvent.click(themeBtn);
    expect(onCycle).toHaveBeenCalledTimes(1);
  });

  it('navigates pages cleanly in PaginationBar', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <PaginationBar currentPage={2} totalPages={8} onPageChange={onPageChange} />,
    );

    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await user.click(screen.getByRole('button', { name: 'Page suivante' }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    await user.click(screen.getByRole('button', { name: 'Page précédente' }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('renders Figma building blocks (SectionHeader, EventSummaryCard, ListRowCard, BackCircleButton)', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onEventClick = vi.fn();
    const onRowClick = vi.fn();
    const onBack = vi.fn();

    render(
      <div>
        <BackCircleButton label="Retour" onClick={onBack} />
        <SectionHeader title="Cette semaine" actionLabel="Tout voir" onAction={onAction} />
        <EventSummaryCard
          day="03"
          month="déc."
          title="Job dating logistique"
          info="Aulnay-sous-Bois · 14 h"
          onClick={onEventClick}
        />
        <EventSummaryCard
          day="04"
          month="déc."
          title="Atelier CV"
          info="Bobigny · 10 h"
        />
        <ListRowCard
          icon={Calendar}
          title="Agent de sûreté"
          subtitle="Roissy · CDI"
          onClick={onRowClick}
        />
        <ListRowCard
          thumbnailSrc="/thumb.png"
          title="Atelier entretien"
          subtitle="Bondy · 9 décembre"
        />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: 'Retour' }));
    expect(onBack).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Tout voir' }));
    expect(onAction).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Job dating logistique/i }));
    expect(onEventClick).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Agent de sûreté/i }));
    expect(onRowClick).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Atelier CV')).toBeInTheDocument();
    expect(screen.getByText('Atelier entretien')).toBeInTheDocument();
  });
});
