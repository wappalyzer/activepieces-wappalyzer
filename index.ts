import { createAction, createPiece, PieceAuth, Property } from '@activepieces/pieces-framework'

const auth = PieceAuth.SecretText({
  displayName: 'API key',
  description: 'Use a Wappalyzer API v3 key or sandbox_example for sample results.',
  required: true,
})

const operations = [
  ['lookup', 'Look Up Website', 'Website URL or domain', 'Identify the technologies used by a website.', 'lookups', 'targets'],
  ['resolve', 'Resolve Company', 'Company name', 'Find a likely website for a company.', 'companies/resolve', 'name'],
  ['verify', 'Verify Email', 'Email address', 'Check whether an email address is deliverable.', 'verify', 'emails'],
] as const

export const wappalyzer = createPiece({
  displayName: 'Wappalyzer',
  description: 'Identify website technologies, find company domains and verify email addresses.',
  logoUrl: 'https://www.wappalyzer.com/images/logo/icon-purple.png',
  authors: ['wappalyzer'],
  minimumSupportedRelease: '0.88.2',
  auth,
  triggers: [],
  actions: operations.map(([name, displayName, label, description, path, field]) =>
    createAction({
      name, displayName, description, auth,
      props: {
        input: Property.ShortText({ displayName: label, required: true }),
        requestKey: Property.ShortText({
          displayName: 'Idempotency key',
          description: 'Use a unique key per operation. Reuse it only when retrying the same input.',
          required: false,
        }),
      },
      async run({ auth, propsValue }) {
        const value = propsValue.input.trim()
        if (!value) throw new Error(label + ' is required.')
        const key = propsValue.requestKey?.trim()
        const token = typeof auth === 'string' ? auth : auth.secret_text
        if (!token?.trim()) throw new Error('Missing Wappalyzer API key.')
        const response = await fetch('https://api.wappalyzer.com/v3/' + path, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + token.trim(),
            'Content-Type': 'application/json',
            ...(key && { 'Idempotency-Key': key }),
          },
          redirect: 'error',
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({ [field]: field === 'name' ? value : [value] }),
        })
        if (!response.ok) {
          const wait = response.headers.get('retry-after')
          throw new Error('Wappalyzer returned HTTP ' + response.status + (wait ? '. Retry after ' + wait + ' seconds.' : '.'))
        }
        return response.json()
      },
    })
  ),
})
