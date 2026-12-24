/** Everything the business is likely to change lives in this file. */
export const site = {
  brandName: 'Nouée',
  brandLine: 'Bespoke Hand-Knotted Rugs',

  /** Where enquiries go. Also printed in the footer. */
  email: 'info@thenouee.com',
  /** Linked from the footer, in this order. */
  social: [
    { name: 'Instagram', url: 'https://www.instagram.com/the_nouee/' },
    // A share link. Replace it with the page's own address once it has one.
    { name: 'Facebook', url: 'https://www.facebook.com/share/1CnkuvNFMs/' },
  ],

  /** Printed in the footer once an office has an address, phone or email. */
  offices: [
    { name: 'Kathmandu workshop', address: '', phone: '', email: '' },
    { name: 'London trade desk', address: '', phone: '', email: '' },
    { name: 'Munich trade desk', address: '', phone: '', email: '' },
  ],

  /**
   * On Netlify the forms are handled by Netlify Forms, so this stays empty.
   * On another host, set the URL of a form service that accepts a multipart POST.
   * With neither, the visitor is asked to send the finished request by email.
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
  /** Customs details printed on the page. While `rex` (the exporter's registered number) is empty, the page says nothing about EU preferential origin. */
  compliance: { hsWool: '5701.10', hsSilk: '5701.90', rex: '' },
  upload: { maxFiles: 5, maxMb: 7, accept: 'image/*,.pdf' },
} as const

/** Smallest and largest side accepted by the custom size inputs, in cm. */
export const sizeLimitsCm = { min: 60, max: 1000 } as const

/** Cut pile height in metres, used by the 3D preview. */
export const pileHeightM = { 60: 0.012, 100: 0.009 } as const
