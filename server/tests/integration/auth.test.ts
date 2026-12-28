import { emailService } from '../../src/shared/email/emailService';
import { findOrCreateGoogleUser } from '../../src/modules/auth/googleLogin.service';
import { userRepository } from '../../src/modules/user/user.repository';
import { call, createAdmin, createUser, testPassword, useTestApp } from '../helpers/testApp';

useTestApp();

const waitForEmail = async (sendSpy: jest.SpyInstance): Promise<string> => {
  for (let attempt = 0; attempt < 50 && sendSpy.mock.calls.length === 0; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return sendSpy.mock.calls[0][0].html as string;
};

describe('registration and login', () => {
  it('registers and logs in exactly as the specification describes', async () => {
    const account = { name: 'Asha', email: 'Asha@Example.com', password: testPassword, role: 'PLANNER' };
    const registered = await call('post', '/auth/register', null, account).expect(201);
    expect(registered.body).toEqual({ message: 'User registered successfully', userId: expect.any(String) });

    const { body } = await call('post', '/auth/login', null, { email: 'asha@example.com', password: testPassword }).expect(200);
    expect(body).toMatchObject({ accessToken: expect.any(String), refreshToken: expect.any(String), user: { name: 'Asha', role: 'PLANNER' } });
    expect(JSON.stringify(body)).not.toContain('passwordHash');
  });

  it('refuses a repeated email, weak passwords and the admin role', async () => {
    const { email } = await createUser();
    const account = { name: 'Copy', email, password: testPassword, role: 'PLANNER' };
    await call('post', '/auth/register', null, account).expect(409);
    const weak = await call('post', '/auth/register', null, { ...account, email: 'weak@example.com', password: 'short' }).expect(400);
    expect(weak.body.error.details[0].field).toBe('password');
    await call('post', '/auth/register', null, { ...account, email: 'boss@example.com', role: 'SUPER_ADMIN' }).expect(400);
  });

  it('answers the same for a wrong password and an unknown email', async () => {
    const { email } = await createUser();
    const wrong = await call('post', '/auth/login', null, { email, password: 'WrongPass123' }).expect(401);
    const unknown = await call('post', '/auth/login', null, { email: 'nobody@example.com', password: 'WrongPass123' }).expect(401);
    expect(wrong.body.error).toEqual(unknown.body.error);
  });

  it('blocks NoSQL injection and requests without a valid token', async () => {
    await call('post', '/auth/login', null, { email: { $ne: null }, password: { $ne: null } }).expect(400);
    await call('get', '/auth/profile').expect(401);
    await call('get', '/auth/profile', { accessToken: 'not-a-token' }).expect(401);
  });
});

describe('sessions', () => {
  it('rotates refresh tokens and closes the session when an old one is reused', async () => {
    const user = await createUser();
    const first = await call('post', '/auth/refresh', null, { refreshToken: user.refreshToken }).expect(200);
    expect(first.body.refreshToken).not.toBe(user.refreshToken);

    await call('post', '/auth/refresh', null, { refreshToken: user.refreshToken }).expect(401);
    await call('post', '/auth/refresh', null, { refreshToken: first.body.refreshToken }).expect(401);
  });

  it('ends the session on logout', async () => {
    const user = await createUser();
    await call('post', '/auth/logout', null, { refreshToken: user.refreshToken }).expect(200);
    await call('post', '/auth/refresh', null, { refreshToken: user.refreshToken }).expect(401);
  });

  it('cuts off a suspended account at once', async () => {
    const [admin, user] = [await createAdmin(), await createUser()];
    await call('put', `/admin/users/${user.id}/status`, admin, { status: 'SUSPENDED' }).expect(200);
    await call('get', '/auth/profile', user).expect(401);
    await call('post', '/auth/login', null, { email: user.email, password: testPassword }).expect(403);
  });
});

describe('profile', () => {
  it('updates allowed fields and ignores the role', async () => {
    const user = await createUser();
    const { body } = await call('put', '/auth/profile', user, { name: 'New Name', phone: '+919876543210', role: 'SUPER_ADMIN' }).expect(200);
    expect(body).toMatchObject({ name: 'New Name', phone: '+919876543210', role: 'PLANNER' });
    await call('put', '/auth/profile', user, { avatarUrl: 'javascript:alert(1)' }).expect(400);
  });
});

describe('password reset', () => {
  it('changes the password with the emailed code and logs out other devices', async () => {
    const user = await createUser();
    const sendSpy = jest.spyOn(emailService, 'send').mockResolvedValue();
    await call('post', '/auth/forgot-password', null, { email: user.email }).expect(200);
    const otp = /\b\d{6}\b/.exec(await waitForEmail(sendSpy))?.[0];
    const reset = { email: user.email, newPassword: 'BrandNew456' };

    await call('post', '/auth/reset-password', null, { ...reset, otp: otp === '000000' ? '111111' : '000000' }).expect(400);
    await call('post', '/auth/reset-password', null, { ...reset, otp }).expect(200);
    await call('post', '/auth/reset-password', null, { ...reset, otp }).expect(400);
    await call('post', '/auth/login', null, { email: user.email, password: 'BrandNew456' }).expect(200);
    await call('post', '/auth/refresh', null, { refreshToken: user.refreshToken }).expect(401);
    sendSpy.mockRestore();
  });

  it('stops accepting guesses after five attempts', async () => {
    const user = await createUser();
    const sendSpy = jest.spyOn(emailService, 'send').mockResolvedValue();
    await call('post', '/auth/forgot-password', null, { email: user.email });
    const otp = /\b\d{6}\b/.exec(await waitForEmail(sendSpy))?.[0];
    const wrongCode = otp === '000000' ? '111111' : '000000';
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await call('post', '/auth/reset-password', null, { email: user.email, otp: wrongCode, newPassword: 'BrandNew456' }).expect(400);
    }
    await call('post', '/auth/reset-password', null, { email: user.email, otp, newPassword: 'BrandNew456' }).expect(400);
    sendSpy.mockRestore();
  });

  it('does not reveal unknown emails', async () => {
    const { body } = await call('post', '/auth/forgot-password', null, { email: 'nobody@example.com' }).expect(200);
    expect(body.message).toContain('If this email has an account');
  });
});

describe('Google login', () => {
  const googleProfile = (id: string, email: string, verified = true) =>
    ({ id, displayName: 'Google Person', emails: [{ value: email, verified }], photos: [] }) as never;

  it('creates a new account once and finds it again', async () => {
    const created = await findOrCreateGoogleUser(googleProfile('g-1', 'google@example.com'), 'VENDOR');
    const found = await findOrCreateGoogleUser(googleProfile('g-1', 'google@example.com'), 'PLANNER');
    expect(created.role).toBe('VENDOR');
    expect(found.id).toBe(created.id);
  });

  it('removes the unproven password when it links an existing account', async () => {
    const user = await createUser();
    await findOrCreateGoogleUser(googleProfile('g-2', user.email), 'PLANNER');
    const linkedUser = await userRepository.findByEmailWithPassword(user.email);
    expect(linkedUser?.passwordHash).toBeNull();
    await call('post', '/auth/login', null, { email: user.email, password: testPassword }).expect(401);
  });

  it('refuses unverified emails and is hidden when it is not configured', async () => {
    await expect(findOrCreateGoogleUser(googleProfile('g-3', 'x@example.com', false), 'PLANNER')).rejects.toMatchObject({ statusCode: 403 });
    expect((await call('get', '/auth/options').expect(200)).body).toEqual({ isGoogleLoginEnabled: false });
    await call('get', '/auth/google').expect(404);
  });
});
