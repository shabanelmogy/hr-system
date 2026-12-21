import { fixtureItem } from '../../../../../testing/fixture-item';
import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { RealtimeEvents, type RealtimeEvent } from '../../../../platform/realtime/public-api';
import { AuthSession, type Session } from '../../../../platform/auth/session.public-api';
import { sessionFixture } from '../../../../platform/auth/auth.fixture';
import { FiscalContextService } from '../services/fiscal-context-service';
import { fiscalContextFixture as fixture } from '../fiscal-context.fixture';
import { FiscalContextState } from './fiscal-context-state';
import { UnsavedChanges } from '../../../../shared/data/public-api';
describe('Accounting context scope and outcome owner', () => {
  const permitted = { ...sessionFixture, permissions: ['FiscalYears:View'] };
  function setup(initial: Session = sessionFixture) {
    const events = new Subject<RealtimeEvent>();
    const watch = vi.fn((_current: () => boolean) => events.asObservable());
    const user = signal<Session | null>(initial),
      pending = signal(false);
    let current = fixture;
    const service = {
      read: vi.fn(() => of(current)),
      select: vi.fn(async (id: number) => {
        current = {
          ...fixture,
          selectedFiscalYear: fixture.availableFiscalYears.find((y) => y.id === id)!,
          hasUserOverride: id !== 1,
        };
        return current;
      }),
    };
    const auth = {
      user,
      pending,
      readIdentity: computed(() => (pending() ? null : user())),
      runScopedContextUpdate: vi.fn(async (action: () => Promise<boolean>) => {
        pending.set(true);
        try {
          return await action();
        } catch {
          user.set(null);
          return false;
        } finally {
          pending.set(false);
          if (user()) user.set({ ...user()! });
        }
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        FiscalContextState,
        { provide: RealtimeEvents, useValue: { watch } },
        { provide: AuthSession, useValue: auth },
        { provide: FiscalContextService, useValue: service },
      ],
    });
    const state = TestBed.inject(FiscalContextState);
    TestBed.tick();
    return { user, state, auth, service, events, watch };
  }
  it('coalesces fiscal hints and reconnects, discarding pending hints when company access changes', () => {
    vi.useFakeTimers();
    try {
      const { state, service, user, events, watch } = setup();
      expect(watch).not.toHaveBeenCalled();
      user.set(permitted);
      TestBed.tick();
      const refresh = vi.fn();
      const subscription = state.changes.subscribe(refresh);
      const hint = (resource: string) =>
        events.next({
          kind: 'change',
          change: {
            resource,
            action: 'SetCurrent',
            entityId: '1',
            eventId: 'event',
            occurredAtUtc: '2026-12-20T12:00:00Z',
          },
        });
      hint('currencies');
      vi.advanceTimersByTime(300);
      expect(refresh).not.toHaveBeenCalled();
      hint('fiscal-years');
      hint('fiscal-years');
      vi.advanceTimersByTime(300);
      expect(refresh).toHaveBeenCalledOnce();
      expect(service.read).toHaveBeenCalledTimes(2);
      events.next({ kind: 'reconcile' });
      vi.advanceTimersByTime(300);
      expect(refresh).toHaveBeenCalledTimes(2);
      hint('fiscal-years');
      user.set({ ...permitted, companyId: 99 });
      TestBed.tick();
      expect(watch).toHaveBeenCalledTimes(2);
      user.set(sessionFixture);
      TestBed.tick();
      expect(events.observed).toBe(false);
      vi.advanceTimersByTime(300);
      expect(refresh).toHaveBeenCalledTimes(2);
      subscription.unsubscribe();
    } finally {
      vi.useRealTimers();
    }
  });
  it('makes zero reads without the exact permission/global scope and masks an old header on company replacement', () => {
    const { user, state, service } = setup();
    expect(service.read).not.toHaveBeenCalled();
    expect(state.visible()).toBe(false);
    user.set(permitted);
    TestBed.tick();
    expect(state.context()).toEqual(fixture);
    user.set({ ...permitted, companyId: 2 });
    expect(state.context()).toBeNull();
    TestBed.tick();
    user.set({ ...permitted, roles: ['super_admin'] });
    expect(state.context()).toBeNull();
    expect(state.visible()).toBe(false);
  });
  it('guards unlisted/current choices and commits only after the shared barrier', async () => {
    const { state, service, auth } = setup(permitted);
    expect(await state.select(1)).toBe(false);
    expect(await state.select(9)).toBe(false);
    expect(service.select).not.toHaveBeenCalled();
    expect(await state.select(2)).toBe(true);
    TestBed.tick();
    expect(state.context()?.selectedFiscalYear?.id).toBe(2);
    expect(auth.runScopedContextUpdate).toHaveBeenCalledOnce();
  });
  it('recovers a lost response by reading actual context without repeating the write', async () => {
    const { state, service } = setup(permitted);
    service.select.mockRejectedValueOnce(Error('lost response'));
    service.read.mockReturnValue(
      of({
        ...fixture,
        selectedFiscalYear: fixtureItem(fixture.availableFiscalYears, 1),
        hasUserOverride: true,
      }),
    );
    expect(await state.select(2)).toBe(true);
    expect(service.select).toHaveBeenCalledOnce();
    expect(state.error()).toBeNull();
  });
  it('keeps verified old context on denial, and fails closed if recovery cannot verify it', async () => {
    const { state, service, user } = setup(permitted);
    service.select.mockRejectedValue(Error('denied'));
    expect(await state.select(2)).toBe(false);
    expect(state.error()).toBe('fiscalYears.context.switchError');
    service.read.mockReturnValue(throwError(() => Error('offline')));
    expect(await state.select(2)).toBe(false);
    expect(user()).toBeNull();
    expect(state.context()).toBeNull();
  });
  it('quarantines old registered drafts when an external read verifies another working year', () => {
    const { state, service, user } = setup(permitted);
    const invalidate = vi.fn();
    TestBed.inject(UnsavedChanges).register({
      read: () => ({
        identity: 'year-editor',
        revision: 1,
        active: true,
        unsaved: true,
        pending: false,
      }),
      invalidate,
    });
    service.read.mockReturnValue(
      of({
        ...fixture,
        selectedFiscalYear: fixtureItem(fixture.availableFiscalYears, 1),
        hasUserOverride: true,
      }),
    );
    user.set({ ...permitted });
    TestBed.tick();
    expect(state.context()?.selectedFiscalYear?.id).toBe(2);
    expect(invalidate).toHaveBeenCalledOnce();
  });
});
