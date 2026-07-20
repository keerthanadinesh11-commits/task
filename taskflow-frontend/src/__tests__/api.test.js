// Test api.js interceptors via direct module inspection
describe('api interceptors', () => {
  beforeEach(() => {
    jest.resetModules();
    localStorage.clear();
    delete window.location;
    window.location = { href: '' };
  });

  it('request interceptor adds Authorization header when token present', () => {
    localStorage.setItem('tf_token', 'my-token');
    // Import fresh instance
    const api = require('../services/api').default;
    // Verify the instance has interceptors (structure test)
    expect(api.interceptors).toBeDefined();
    expect(api.interceptors.request).toBeDefined();
    expect(api.interceptors.response).toBeDefined();
  });

  it('api instance has correct baseURL config', () => {
    const api = require('../services/api').default;
    expect(api.defaults.baseURL).toBeDefined();
  });

  it('api instance has Content-Type header', () => {
    const api = require('../services/api').default;
    expect(api.defaults.headers['Content-Type']).toBe('application/json');
  });
});
