/** Everything the business is likely to change lives in this file. */
export const site = {
  brandName: 'Nouée',
  brandLine: 'Bespoke Hand-Knotted Rugs',

  /** Printed in the footer. Leave a field empty and the page says the details are still to come. */
  offices: [
    { name: 'Kathmandu workshop', address: '', phone: '', email: '' },
    { name: 'London trade desk', address: '', phone: '', email: '' },
    { name: 'Munich trade desk', address: '', phone: '', email: '' },
  ],

  /**
   * Where the forms are sent, as a multipart POST.
   * While this is empty nothing is delivered, and the confirmation says so.
   */
  formEndpoint: '',

  /** The note in the swatch kit form. `showDispatch` swaps in the dispatch note. */
  swatchKits: {
    showDispatch: false,
    dispatchNote: 'Each kit is curated to your project brief and dispatched via DHL within 5–7 days.',
    note: 'Tell us about your project and we will be in touch personally.',
  },

  responseHours: 48,
  leadTimeWeeks: { min: 6, max: 10 },
  /** Origin and safety details printed on the page. */
  compliance: { hsWool: '5701.10', hsSilk: '5701.90', rex: 'NPREX6016439360140NPTEPC' },
  upload: { maxFiles: 5, maxMb: 10, accept: 'image/*,.pdf' },
} as const

/** Smallest and largest side accepted by the custom size inputs, in cm. */
export const sizeLimitsCm = { min: 60, max: 1000 } as const

/** Cut pile height in metres, used by the 3D preview. */
export const pileHeightM = { 60: 0.012, 100: 0.009 } as const
