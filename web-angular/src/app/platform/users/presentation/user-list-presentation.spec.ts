import { userFixture } from '../user.fixture';
import { userRowActions } from './user-list-presentation';

const text = (key: string) => key;
const ids = (actions: readonly { id: string }[]) => actions.map((action) => action.id);

describe('User row actions', () => {
  it('offers web-next actions for an active account the actor may manage', () => {
    expect(
      ids(
        userRowActions(
          { ...userFixture, isLocked: true },
          { edit: true, command: () => true },
          text,
          false,
        ),
      ),
    ).toEqual(['view', 'edit', 'toggle', 'unlock', 'revoke', 'archive']);
  });

  it('limits archived accounts to view and restore, and respects missing grants', () => {
    expect(
      ids(
        userRowActions(
          { ...userFixture, lifecycleStatus: 'archived' },
          { edit: true, command: (command) => command === 'restore' },
          text,
          false,
        ),
      ),
    ).toEqual(['view', 'restore']);
    expect(
      ids(userRowActions(userFixture, { edit: false, command: () => false }, text, false)),
    ).toEqual(['view']);
  });
});
