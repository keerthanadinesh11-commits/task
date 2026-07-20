import { isValidPassword, passwordChecks, PASSWORD_MESSAGE } from '../utils/passwordPolicy';

describe('passwordPolicy', () => {
  describe('isValidPassword', () => {
    it('rejects null and undefined', () => {
      expect(isValidPassword(null)).toBe(false);
      expect(isValidPassword(undefined)).toBe(false);
    });

    it('rejects empty string', () => {
      expect(isValidPassword('')).toBe(false);
    });

    it('rejects password too short', () => {
      expect(isValidPassword('Aa1!')).toBe(false);
    });

    it('rejects missing uppercase', () => {
      expect(isValidPassword('abcd1!')).toBe(false);
    });

    it('rejects missing lowercase', () => {
      expect(isValidPassword('ABCD1!')).toBe(false);
    });

    it('rejects missing digit', () => {
      expect(isValidPassword('Abcdef!')).toBe(false);
    });

    it('rejects missing special character', () => {
      expect(isValidPassword('Abcdef1')).toBe(false);
    });

    it('accepts a valid password', () => {
      expect(isValidPassword('Admin123!')).toBe(true);
    });

    it('accepts minimum valid password', () => {
      expect(isValidPassword('Abcd1!')).toBe(true);
    });

    it('accepts long complex password', () => {
      expect(isValidPassword('MyStr0ng#P@ssword!')).toBe(true);
    });
  });

  describe('passwordChecks', () => {
    it('returns all false for empty string', () => {
      const checks = passwordChecks('');
      expect(checks.upper).toBe(false);
      expect(checks.lower).toBe(false);
      expect(checks.digit).toBe(false);
      expect(checks.special).toBe(false);
      expect(checks.length).toBe(false);
    });

    it('returns all true for strong password', () => {
      const checks = passwordChecks('Admin123!');
      expect(checks.upper).toBe(true);
      expect(checks.lower).toBe(true);
      expect(checks.digit).toBe(true);
      expect(checks.special).toBe(true);
      expect(checks.length).toBe(true);
    });

    it('returns correct flags for partial match', () => {
      const checks = passwordChecks('abc');
      expect(checks.lower).toBe(true);
      expect(checks.upper).toBe(false);
      expect(checks.digit).toBe(false);
      expect(checks.special).toBe(false);
      expect(checks.length).toBe(false);
    });

    it('handles null gracefully', () => {
      const checks = passwordChecks(null);
      expect(checks.upper).toBe(false);
      expect(checks.length).toBe(false);
    });
  });

  describe('PASSWORD_MESSAGE', () => {
    it('is a non-empty string', () => {
      expect(typeof PASSWORD_MESSAGE).toBe('string');
      expect(PASSWORD_MESSAGE.length).toBeGreaterThan(10);
    });
  });
});
