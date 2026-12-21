import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as authService from '@/features/auth/authService';
import SignUpScreen from '@/app/sign-up';

jest.mock('@/features/auth/authService', () => ({ signUp: jest.fn() }));

const signUp = authService.signUp as jest.Mock;

beforeEach(() => jest.clearAllMocks());

async function fillIn(name: string) {
  await renderRouter({ 'sign-up': SignUpScreen, 'sign-in': () => null }, { initialUrl: '/sign-up' });
  await fireEvent.changeText(screen.getByLabelText('Name'), name);
  await fireEvent.changeText(screen.getByLabelText('Email'), 'alice@example.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'secret12');
  await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
}

test('creates the account with name, email and password', async () => {
  signUp.mockResolvedValue({ uid: 'alice' });
  await fillIn('Alice');
  expect(signUp).toHaveBeenCalledWith('alice@example.com', 'secret12', 'Alice');
});

test('shows the mapped message when the email is taken', async () => {
  signUp.mockRejectedValue({ code: 'auth/email-already-in-use' });
  await fillIn('Alice');
  expect(await screen.findByText("There's already an account with that email. Try signing in.")).toBeTruthy();
});

test('asks for a name before creating the account', async () => {
  await fillIn('  ');
  expect(screen.getByText('Add your name so we know what to call you.')).toBeTruthy();
  expect(signUp).not.toHaveBeenCalled();
});

test('asks for email and password before creating the account', async () => {
  await renderRouter({ 'sign-up': SignUpScreen, 'sign-in': () => null }, { initialUrl: '/sign-up' });
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Alice');
  await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
  expect(screen.getByText('Type your email and password.')).toBeTruthy();
  expect(signUp).not.toHaveBeenCalled();
});

test('is drawn in the wall colors: light text, dark fields, a lamplight button', async () => {
  await renderRouter({ 'sign-up': SignUpScreen, 'sign-in': () => null }, { initialUrl: '/sign-up' });
  expect(screen.getByRole('header', { name: 'Create an account' })).toHaveStyle({ color: '#f4ede0' });
  expect(screen.getByText('Email')).toHaveStyle({ color: '#f4ede0' });
  expect(screen.getByLabelText('Email')).toHaveStyle({ backgroundColor: '#16302f', color: '#f4ede0' });
  expect(screen.getByRole('button', { name: 'Create account' })).toHaveStyle({ backgroundColor: '#f3d9a4' });
});
