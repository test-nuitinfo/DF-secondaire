import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../src/App.jsx';

describe('App (intégration)', () => {
  it('affiche l’accueil puis démarre la traversée', async () => {
    window.location.hash = '#/';
    render(<App />);
    const start = await screen.findByTestId('start-crossing');
    expect(screen.getByTestId('connection-indicator')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(start);
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(window.location.hash).toBe('#/traversee');
    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
  });
});
