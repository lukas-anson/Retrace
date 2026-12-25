import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { renderApp } from '../test/renderApp';

it('asks for the code and the test it failed', () => {
  renderApp('/');
  expect(screen.getByLabelText('Your code')).toBeInTheDocument();
  expect(screen.getByLabelText('Failing test input')).toBeInTheDocument();
  expect(screen.getByLabelText('Expected output')).toBeInTheDocument();
});
