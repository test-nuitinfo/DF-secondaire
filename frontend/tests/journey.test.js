import { describe, expect, it } from 'vitest';
import {
  BORDER_AT, EVENTS, TUNNEL, depthAt, eventsBetween, isInTunnel, networkZoneAt, phaseAt, sideAt, speedAt, turbulenceAt,
} from '../src/traversee/journey.js';
import { journeyReducer } from '../src/traversee/TraverseeProvider.jsx';

describe('traversee/journey', () => {
  it('phases dans l’ordre Folkestone → Coquelles', () => {
    expect(phaseAt(0)).toBe('boarding');
    expect(phaseAt(TUNNEL.start + 0.01)).toBe('entry');
    expect(phaseAt(0.2)).toBe('undersea');
    expect(phaseAt(BORDER_AT + 0.01)).toBe('border');
    expect(phaseAt(0.9)).toBe('approach');
    expect(phaseAt(0.99)).toBe('exit');
    expect(phaseAt(1)).toBe('arrived');
  });
  it('tunnel, côté de la frontière et profondeur', () => {
    expect(isInTunnel(0.01)).toBe(false);
    expect(isInTunnel(0.5)).toBe(true);
    expect(isInTunnel(0.99)).toBe(false);
    expect(sideAt(0.2)).toBe('uk');
    expect(sideAt(0.6)).toBe('fr');
    expect(depthAt(0)).toBe(0);
    expect(depthAt(0.55)).toBe(75);
    expect(speedAt(0.5)).toBe(140);
    expect(speedAt(0.5, false)).toBe(0);
  });
  it('zones réseau simulées', () => {
    expect(networkZoneAt(0)).toBe('good');
    expect(networkZoneAt(0.3)).toBe('offline');
    expect(networkZoneAt(0.85)).toBe('unstable');
    expect(networkZoneAt(1)).toBe('good');
  });
  it('remous actifs uniquement dans leur fenêtre', () => {
    expect(turbulenceAt(0.31)).toMatchObject({ intensity: 'light' });
    expect(turbulenceAt(0.71)).toMatchObject({ intensity: 'strong' });
    expect(turbulenceAt(0.5)).toBeNull();
  });
  it('événements déclenchés une seule fois', () => {
    const evs = eventsBetween(0, 0.5);
    expect(evs.map((e) => e.id)).toEqual(['tunnel_entry', 'undersea', 'turbulence_1', 'border']);
    expect(eventsBetween(0, 0.5, ['tunnel_entry', 'undersea', 'turbulence_1', 'border'])).toEqual([]);
  });
  it('reducer : un trajet complet déclenche tous les événements et arrive', () => {
    let s = journeyReducer({ status: 'idle', progress: 0, fired: [], log: [] }, { type: 'START' });
    for (let i = 0; i < 200; i++) s = journeyReducer(s, { type: 'TICK', delta: 0.01 });
    expect(s.status).toBe('arrived');
    expect(s.progress).toBe(1);
    expect(s.fired).toEqual(EVENTS.map((e) => e.id));
    expect(s.log).toHaveLength(EVENTS.length);
  });
  it('reducer : pas d’avancée en pause', () => {
    let s = journeyReducer({ status: 'idle', progress: 0, fired: [], log: [] }, { type: 'START' });
    s = journeyReducer(s, { type: 'PAUSE', reason: 'family' });
    const before = s.progress;
    s = journeyReducer(s, { type: 'TICK', delta: 0.2 });
    expect(s.progress).toBe(before);
    expect(s.pauseReason).toBe('family');
  });
});
