import '@testing-library/jest-dom/vitest'

vi.mock('../api/client', async () => import('./fixtures/clientMock'))
