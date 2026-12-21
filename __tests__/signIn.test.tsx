import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as authService from '@/features/auth/authService';
import SignInScreen from '@/app/sign-in';

jest.mock('@/features/auth/authService', () => ({
  signIn: jest.fn(),
  sendReset: jest.fn(),
}));

const signIn = authService.signIn as jest.Mock;
const sendReset = authService.sendReset as jest.Mock;

beforeEach(() => jest.clearAllMocks());

async function renderSignIn() {
  await renderRouter({ 'sign-in': SignInScreen, 'sign-up': () => null }, { initialUrl: '/sign-in' });
  await fireEvent.changeText(screen.getByLabelText('Email'), 'alice@example.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'secret12');
}

test('shows the mapped message when sign-in fails', async () => {
  signIn.mockRejectedValue({ code: 'auth/invalid-credential' });
  await renderSignIn();
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText("That email and password don't match.")).toBeTruthy();
  expect(signIn).toHaveBeenCalledWith('alice@example.com', 'secret12');
});

test('disables the button while signing in', async () => {
  let finish: () => void = () => {};
  signIn.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  await renderSignIn();
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
  await act(async () => finish());
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});

test('"Forgot password?" sends a reset for the typed email and confirms', async () => {
  sendReset.mockResolvedValue(undefined);
  await renderSignIn();
  await fireEvent.press(screen.getByRole('button', { name: 'Forgot password?' }));
  expect(await screen.findByText('Check your email for a reset link.')).toBeTruthy();
  expect(sendReset).toHaveBeenCalledWith('alice@example.com');
});

test('asks for both fields before calling Firebase', async () => {
  await renderRouter({ 'sign-in': SignInScreen, 'sign-up': () => null }, { initialUrl: '/sign-in' });
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByText('Type your email and password.')).toBeTruthy();
  expect(signIn).not.toHaveBeenCalled();
});

test('is drawn in the wall colors: light text, dark fields, a lamplight button', async () => {
  await renderRouter({ 'sign-in': SignInScreen, 'sign-up': () => null }, { initialUrl: '/sign-in' });
  expect(screen.getByRole('header', { name: 'Sign in' })).toHaveStyle({ color: '#f4ede0' });
  expect(screen.getByText('Email')).toHaveStyle({ color: '#f4ede0' });
  expect(screen.getByLabelText('Email')).toHaveStyle({ backgroundColor: '#16302f', color: '#f4ede0' });
  expect(screen.getByRole('button', { name: 'Sign in' })).toHaveStyle({ backgroundColor: '#f3d9a4' });
});
