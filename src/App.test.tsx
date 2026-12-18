import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('cleans the sample data and shows the summary', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /try the sample data/i }))

    const stats = screen.getByText('Rows out').closest('div')!
    expect(within(stats).getByText('61')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /rejected/i })).toHaveTextContent('4')
    expect(screen.getByText('liam.murphy48@example.com')).toBeInTheDocument()
  })

  it('explains why rows were rejected', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /try the sample data/i }))
    await user.click(screen.getByRole('tab', { name: /rejected/i }))
    expect(screen.getByText("invalid phone: '12345'")).toBeInTheDocument()
  })

  it('filters contacts by search', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /try the sample data/i }))
    await user.type(screen.getByRole('searchbox', { name: /search contacts/i }), 'liam.murphy48')
    expect(screen.getAllByRole('row')).toHaveLength(2) // header + one match
  })

  it('loads an uploaded file', async () => {
    const user = userEvent.setup()
    render(<App />)
    const file = new File(['First Name,Last Name,Email\nann,lee,ann@example.com\n'], 'mine.csv', { type: 'text/csv' })
    await user.upload(screen.getByLabelText(/upload csv file/i), file)
    expect(await screen.findByText('mine.csv')).toBeInTheDocument()
    expect(screen.getByText('ann@example.com')).toBeInTheDocument()
  })

  it('updates results when a required field is relaxed', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /try the sample data/i }))
    await user.click(screen.getByText('Cleaning rules'))
    await user.click(screen.getByRole('checkbox', { name: 'First name' }))
    expect(screen.getByRole('tab', { name: /rejected/i })).toHaveTextContent('3')
  })
})
