import { decodeJwtPayload, formatExpiry, truncateJwt } from '../utils/jwtUtils';

describe('jwtUtils', () => {
  describe('decodeJwtPayload', () => {
    it('returns null for null/undefined', () => {
      expect(decodeJwtPayload(null)).toBeNull();
      expect(decodeJwtPayload(undefined)).toBeNull();
      expect(decodeJwtPayload('')).toBeNull();
    });

    it('decodes a valid JWT payload', () => {
      // header.payload.signature — payload is base64url of {"sub":"alice","role":"USER"}
      const payload = btoa(JSON.stringify({ sub: 'alice', role: 'USER' }))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
      const token = `header.${payload}.sig`;
      const result = decodeJwtPayload(token);
      expect(result).toEqual({ sub: 'alice', role: 'USER' });
    });

    it('returns null for malformed token', () => {
      expect(decodeJwtPayload('notajwt')).toBeNull();
    });
  });

  describe('formatExpiry', () => {
    it('returns Unknown for null/undefined', () => {
      expect(formatExpiry(null)).toBe('Unknown');
      expect(formatExpiry(undefined)).toBe('Unknown');
    });

    it('returns formatted date string for valid exp', () => {
      const exp = Math.floor(Date.now() / 1000) + 3600;
      const result = formatExpiry(exp);
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(5);
    });
  });

  describe('truncateJwt', () => {
    it('returns — for null/empty', () => {
      expect(truncateJwt(null)).toBe('—');
      expect(truncateJwt('')).toBe('—');
    });

    it('truncates valid JWT', () => {
      const token = 'header.payloadpayloadpayloadpayload.sig';
      const result = truncateJwt(token);
      expect(result).toContain('header.');
      expect(result).toContain('…');
    });

    it('handles non-3-part tokens', () => {
      const result = truncateJwt('a'.repeat(50));
      expect(result).toContain('…');
    });
  });
});
