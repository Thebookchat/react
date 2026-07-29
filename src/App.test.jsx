import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { store } from './store/store';
import App from './App';

test('renders the app shell', () => {
  const { container } = render(
    <Provider store={store}>
      <App />
    </Provider>
  );

  expect(screen.getByText(/Events with Nested Activities/i)).toBeDefined();
  expect(container.querySelector('.flow-panel')?.className).toContain('sticky');
  expect(screen.getByRole('button', { name: /collapse/i })).toBeDefined();
});
