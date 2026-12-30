import { describe, expect, it } from 'vitest';
import { buildDiscordAvatarUrl, parseDiscordFriendsJson } from './discordImporter';

describe('buildDiscordAvatarUrl', () => {
  it('builds a CDN avatar URL when a hash is provided', () => {
    expect(buildDiscordAvatarUrl('123456789012345678', 'abc123hash')).toBe(
      'https://cdn.discordapp.com/avatars/123456789012345678/abc123hash.png?size=256',
    );
  });

  it('builds a deterministic default Discord embed avatar when hash is missing', () => {
    const url = buildDiscordAvatarUrl('123456789012345678', null);
    expect(url).toMatch(/^https:\/\/cdn\.discordapp\.com\/embed\/avatars\/[0-5]\.png$/);
  });
});

describe('parseDiscordFriendsJson', () => {
  it('parses Discord Data Package user.json and keeps only type === 1 friends', () => {
    const raw = JSON.stringify({
      relationships: [
        {
          id: '111111111111111111',
          type: 1,
          nickname: 'Bestie',
          user: {
            id: '111111111111111111',
            username: 'alice_dev',
            global_name: 'Alice',
            avatar: 'hash_alice',
          },
        },
        {
          id: '222222222222222222',
          type: 2, // Blocked -> must be ignored
          user: {
            id: '222222222222222222',
            username: 'blocked_user',
          },
        },
        {
          id: '333333333333333333',
          type: 1,
          user: {
            id: '333333333333333333',
            username: 'bob',
            global_name: 'Bob',
            avatar: null,
          },
        },
        {
          id: '444444444444444444',
          type: 3, // Pending incoming -> must be ignored
          user: { id: '444444444444444444', username: 'pending' },
        },
      ],
    });

    const friends = parseDiscordFriendsJson(raw);
    expect(friends).toHaveLength(2);
    expect(friends[0]).toMatchObject({
      id: '111111111111111111',
      displayName: 'Bestie',
      username: 'alice_dev',
      avatarUrl: 'https://cdn.discordapp.com/avatars/111111111111111111/hash_alice.png?size=256',
      source: 'data-package',
    });
    expect(friends[1].displayName).toBe('Bob');
    expect(friends[1].avatarUrl).toMatch(/embed\/avatars\/[0-5]\.png$/);
  });

  it('parses Discord Web scraper JSON array and deduplicates by id', () => {
    const raw = JSON.stringify([
      { id: '100', displayName: 'Noxis', username: 'noxis_gg', avatarUrl: 'https://cdn.discordapp.com/avatars/100/a.png' },
      { id: '100', displayName: 'Noxis Duplicate', username: 'noxis_gg', avatarUrl: null },
      { id: '200', displayName: 'Milo', avatarUrl: null },
    ]);

    const friends = parseDiscordFriendsJson(raw);
    expect(friends).toHaveLength(2);
    expect(friends[0].displayName).toBe('Noxis');
    expect(friends[1].displayName).toBe('Milo');
  });

  it('parses newer Discord Data Package user.json with string type "FRIEND"', () => {
    const raw = JSON.stringify({
      relationships: [
        {
          id: '542427568733945866',
          type: 'FRIEND',
          nickname: null,
          user_ignored: false,
          user: {
            id: '542427568733945866',
            username: 'goat_user',
            global_name: 'TheGoat',
            avatar: '1c8121b9513b60e64f06d6b7325ae56f',
            discriminator: '0',
          },
        },
        {
          id: '999999999999999999',
          type: 'BLOCKED',
          user: {
            id: '999999999999999999',
            username: 'blocked_person',
          },
        },
      ],
    });

    const friends = parseDiscordFriendsJson(raw);
    expect(friends).toHaveLength(1);
    expect(friends[0]).toMatchObject({
      id: '542427568733945866',
      displayName: 'TheGoat',
      username: 'goat_user',
      avatarUrl:
        'https://cdn.discordapp.com/avatars/542427568733945866/1c8121b9513b60e64f06d6b7325ae56f.png?size=256',
      source: 'data-package',
    });
  });

  it('throws a clear error on invalid JSON', () => {
    expect(() => parseDiscordFriendsJson('{broken')).toThrow(/JSON invalide/);
  });
});
