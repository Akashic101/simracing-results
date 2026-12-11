import { describe, expect, it } from 'vitest';
import { hasRole, isAdminPath, modDiscordId } from './mods.ts';

const MOD = '830821073171251230';

describe('modDiscordId', () => {
	it('prefers the account, then the Discord identity, then the sign-in metadata', () => {
		const user = {
			user_metadata: { provider_id: '333333333333333333' },
			identities: [{ provider: 'discord', id: '222222222222222222' }]
		};
		expect(modDiscordId(user, { discord_id: '111111111111111111' })).toBe('111111111111111111');
		expect(modDiscordId(user, null)).toBe('222222222222222222');
		expect(modDiscordId({ user_metadata: { provider_id: '333333333333333333' } }, null)).toBe(
			'333333333333333333'
		);
	});

	it('ignores values that are not Discord ids', () => {
		expect(modDiscordId({ user_metadata: { provider_id: '../x' } }, null)).toBeNull();
		expect(modDiscordId({ user_metadata: {} }, { discord_id: '' })).toBeNull();
	});
});

describe('hasRole', () => {
	it('needs one of the allowed roles', () => {
		expect(hasRole(['1', MOD], [MOD])).toBe(true);
		expect(hasRole(['1', '2'], [MOD])).toBe(false);
		expect(hasRole([], [MOD])).toBe(false);
	});
});

describe('isAdminPath', () => {
	it('covers /admin and everything below it only', () => {
		expect(isAdminPath('/admin')).toBe(true);
		expect(isAdminPath('/admin/achievements')).toBe(true);
		expect(isAdminPath('/administrator')).toBe(false);
		expect(isAdminPath('/drivers/admin')).toBe(false);
	});
});
