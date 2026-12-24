/** Everything the business is likely to change lives in this file. */
export const site = {
  brandName: 'Nouée',
  brandLine: 'Bespoke Hand-Knotted Rugs',

  /** Where enquiries go. Also printed in the footer. */
  email: 'info@thenouee.com',
  /** Linked from the footer, in this order. `profile` marks a page's own address, which search engines are told about. */
  social: [
    { name: 'Instagram', url: 'https://www.instagram.com/the_nouee/', profile: true },
    // Share links. Once the pages' own addresses are known, use those and set `profile` to true.
    { name: 'Facebook', url: 'https://www.facebook.com/share/19rP9R8Hnm/', profile: false },
    { name: 'Pinterest', url: 'https://pin.it/4MsDoANeE', profile: false },
  ],

  /** Printed in the footer once an office has an address, phone or email. */
  offices: [
    { name: 'Kathmandu workshop', address: '', phone: '', email: '' },
    { name: 'London trade desk', address: '', phone: '', email: '' },
    { name: 'Munich trade desk', address: '', phone: '', email: '' },
  ],

  /** The script that emails the forms, public/contact.php. It has its own copy of the address above. Netlify handles the forms itself. */
  formEndpoint: '/contact.php',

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
