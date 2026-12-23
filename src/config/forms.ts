/** Each form's name and field names. Netlify reads them at build time, from the hidden forms vite.config.ts adds to index.html. */
const always = ['subject', 'email']
export const forms = {
  swatch: { name: 'swatch-kit', subject: 'Swatch kit request', fields: [...always, 'name', 'studio', 'samples', 'colour-pom-box', 'deliver-to'], files: 0 },
  brief: {
    name: 'formal-quote', subject: 'Formal quote request',
    fields: [...always, 'quote-for', 'studio', 'website', 'project-location', 'rug', 'quality', 'size', 'area', 'customs-code', 'estimated-retail-guide', 'exchange-rates-from', 'notes', 'files'],
    files: 5,
  },
  list: { name: 'trade-list', subject: 'New trade list member', fields: always, files: 0 },
}
export type FormId = keyof typeof forms
export const fieldName = (label: string) => label.toLowerCase().replaceAll(' ', '-')
export const fileField = (i: number) => `file-${i + 1}`
