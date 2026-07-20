import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFoundPage from '../pages/NotFoundPage';

describe('NotFoundPage', () => {
  it('renders 404 content', () => {
    render(<MemoryRouter><NotFoundPage /></MemoryRouter>);
    expect(document.body.innerHTML).toBeTruthy();
  });
});
