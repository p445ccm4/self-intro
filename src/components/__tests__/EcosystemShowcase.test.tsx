import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Home } from '../../pages/Home';
import { JourneyPage } from '../../pages/JourneyPage';
import { ContactForm } from '../ContactForm';
import { AdminPage } from '../../pages/AdminPage';
import { ThemeProvider } from '../../utils/theme';

describe('Apple Keynote Showcase Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders minimalist Apple opener and navigates horizontally to all 4 browser-framed apps', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByText('Chan Chun Ming, Michael')).toBeInTheDocument();
    expect(screen.getByText(/I built these in just/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start Interactive Tour/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Start Interactive Tour/i }));
    expect(screen.getByText('https://workbench.internal.app/workspaces/claims-api')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '2. Studio' }));
    expect(screen.getByText('https://studio.internal.app/apps/policy-tracker')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '3. AskAsk*' }));
    expect(screen.getByText('https://askask.internal.app/projects/enterprise-ai-chatbot')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '4. Computer-Use' }));
    expect(screen.getByText('https://workbench.internal.app/tools/computer-use-agent')).toBeInTheDocument();
  });

  it('runs gated Antigravity Workbench typewriter -> Send -> Approval Gate -> Final Summary flow', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Start Interactive Tour/i }));

    const sendBtn = screen.getAllByRole('button', { name: /^Send$/i })[0];
    expect(sendBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Workbench engineering prompt composer/i }));
    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(sendBtn).not.toBeDisabled();
    fireEvent.click(sendBtn);

    act(() => {
      vi.advanceTimersByTime(1400);
    });

    const approveBtn = screen.getByRole('button', { name: /Approve & Continue/i });
    fireEvent.click(approveBtn);

    act(() => {
      vi.advanceTimersByTime(1300);
    });

    expect(screen.getAllByText(/18 passed in 0\.74s/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Thought for 1\.6s/i)).toBeInTheDocument();
  });

  it('runs WebApp Studio Visual Edit -> Click KPI -> Apply Edit with skeleton & DOM morph', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '2. Studio' }));
    fireEvent.click(screen.getByRole('button', { name: /Visual Edit/i }));
    expect(screen.getByText('EDITING')).toBeInTheDocument();

    const kpiBlock = document.getElementById('studioKpiBlock');
    expect(kpiBlock).not.toBeNull();
    fireEvent.click(kpiBlock!);

    fireEvent.click(screen.getByRole('button', { name: /Apply Edit/i }));
    act(() => {
      vi.advanceTimersByTime(1600);
    });

    expect(screen.getByText('1.2h (2 Near SLA)')).toBeInTheDocument();
    expect(screen.getByText('Synced')).toBeInTheDocument();
  });

  it('runs AskAsk* Tester input -> Expected -> AI Review -> Save T005 -> 5x regression stagger', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '3. AskAsk*' }));

    const qInput = screen.getByLabelText(/1\. Tester Question/i);
    fireEvent.change(qInput, { target: { value: 'Does unused leave carry over past Q1?' } });

    const askSendBtns = screen.getAllByRole('button', { name: /^Send$/i });
    const askSendBtn = askSendBtns.find((btn) => !btn.hasAttribute('disabled'));
    expect(askSendBtn).toBeDefined();
    fireEvent.click(askSendBtn!);

    expect(screen.getByText(/Enterprise Chatbot:/i)).toBeInTheDocument();

    const expInput = screen.getByLabelText(/2\. Expected Answer/i);
    fireEvent.change(expInput, { target: { value: 'Mention 5-day cap and Mar 31 cutoff.' } });

    fireEvent.click(screen.getByRole('button', { name: /3\. AI Review/i }));
    act(() => {
      vi.advanceTimersByTime(600);
    });

    fireEvent.click(screen.getByRole('button', { name: /4\. Save to Suite/i }));
    expect(screen.getByText('T005 (New)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /5\. Run All Tests \(5x\)/i }));
    act(() => {
      vi.advanceTimersByTime(2400);
    });

    expect(screen.getByText('80.0%')).toBeInTheDocument();
    expect(screen.getByText('60.0%')).toBeInTheDocument();
    expect(screen.getByText(/FLAKY 0\.8/i)).toBeInTheDocument();
    expect(screen.getByText(/FAIL 0\.2/i)).toBeInTheDocument();
  });

  it('runs Computer-Use Agent left chat -> virtual screen cursor & field typing -> contact sheet summary', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '4. Computer-Use' }));
    fireEvent.click(screen.getByRole('button', { name: /CUA request composer/i }));

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const cuaSendBtn = screen
      .getAllByRole('button', { name: /^Send$/i })
      .find((btn) => !btn.hasAttribute('disabled'));
    expect(cuaSendBtn).toBeDefined();
    fireEvent.click(cuaSendBtn!);

    act(() => {
      vi.advanceTimersByTime(5500);
    });

    expect(screen.getByText(/BUG CAUGHT:/i)).toBeInTheDocument();
    expect(screen.getByText('f05')).toBeInTheDocument();
    expect(screen.getByText('SAVED')).toBeInTheDocument();
  });

  it('runs WebApp Studio Mission 2 drag-to-crop table flow', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '2. Studio' }));
    fireEvent.click(screen.getByRole('tab', { name: /2\. Drag to Crop Table/i }));
    fireEvent.click(screen.getByRole('button', { name: /Visual Edit/i }));

    const tableBlock = document.getElementById('studioTableBlock');
    expect(tableBlock).not.toBeNull();

    fireEvent.pointerDown(tableBlock!, { button: 0, clientX: 20, clientY: 20 });
    fireEvent.pointerMove(window, { clientX: 160, clientY: 90 });
    fireEvent.pointerUp(window, { clientX: 160, clientY: 90 });

    fireEvent.click(screen.getByRole('button', { name: /Apply Edit/i }));
    act(() => {
      vi.advanceTimersByTime(1600);
    });

    expect(screen.getByText(/Recent Submissions · Search \+ Q4 Filter/i)).toBeInTheDocument();
  });

  it('runs Computer-Use Agent Scenario 2 feature demo recording flow', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '4. Computer-Use' }));
    fireEvent.click(screen.getByRole('tab', { name: /2\. Record New Feature Video/i }));
    fireEvent.click(screen.getByRole('button', { name: /CUA request composer/i }));

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const cuaSendBtn = screen
      .getAllByRole('button', { name: /^Send$/i })
      .find((btn) => !btn.hasAttribute('disabled'));
    expect(cuaSendBtn).toBeDefined();
    fireEvent.click(cuaSendBtn!);

    act(() => {
      vi.advanceTimersByTime(5500);
    });

    expect(screen.getByText(/RECORDED:/i)).toBeInTheDocument();
    expect(screen.getByText(/Release Demo Recorded \(ok: true\)/i)).toBeInTheDocument();
  });

  it('renders dedicated /journey route with Timeline, Skills, and Education', () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/journey']}>
          <Routes>
            <Route path="/journey" element={<JourneyPage />} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByRole('heading', { name: 'My Journey' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Skills & Knowledge' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Education' })).toBeInTheDocument();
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
