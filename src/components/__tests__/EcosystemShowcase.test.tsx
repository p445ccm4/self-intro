import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Hero } from '../Hero';
import { EcosystemLoop } from '../EcosystemLoop';
import { MockupShowcase } from '../MockupShowcase';
import { ContactForm } from '../ContactForm';
import { AdminPage } from '../../pages/AdminPage';
import { ThemeProvider } from '../../utils/theme';

describe('Ecosystem Showcase Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('renders Hero with "I built this in 1 month" and impact strip', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Hero />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByText('I built this in 1 month')).toBeInTheDocument();
    expect(screen.getByText('3 Engineers')).toBeInTheDocument();
    expect(screen.getByText('2 Non-Tech Builders')).toBeInTheDocument();
  });

  it('switches active nodes in EcosystemLoop and renders MockupShowcase', () => {
    const selected: string[] = [];
    render(
      <MemoryRouter>
        <EcosystemLoop
          activeNode="workbench"
          onSelectNode={(n) => selected.push(n)}
        />
        <MockupShowcase
          activeNode="studio"
          onSelectNode={(n) => selected.push(n)}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByText('4. Govern · AskAsk*')[0]);
    expect(selected).toContain('askask');
    expect(screen.getByText(/Live AI Scenario Generator/i)).toBeInTheDocument();
  });

  it('validates and submits ContactForm in local-preview mode, then unlocks AdminPage', async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <ContactForm />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Name/i), {
      target: { value: 'Jane Doe' },
    });
    fireEvent.change(screen.getByLabelText(/Email or LinkedIn/i), {
      target: { value: 'jane@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Message/i), {
      target: { value: 'Great ecosystem demo!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send Message/i }));

    expect(
      await screen.findByText(/Saved in Local Preview Mode|Message Sent/i),
    ).toBeInTheDocument();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <AdminPage />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Admin Passcode/i), {
      target: { value: 'demo' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Unlock Dashboard/i }));

    expect(
      await screen.findByText(/Jane Doe/i),
    ).toBeInTheDocument();
  });
});
