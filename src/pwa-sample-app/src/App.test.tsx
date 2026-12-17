import React from 'react';
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from './App';

test('renders the PWA sample home page', () => {
  const { getByRole, getByText } = render(<App />);
  expect(getByText('PWA Samples')).toBeInTheDocument();
  expect(getByRole('link', { name: 'Source code available' })).toBeInTheDocument();
});
