const steps = [
  { when: 'Within 48 hours', title: 'Brief and CAD preview', text: 'Send your drawings, a room or a paint reference. We match it to Pantone or ARS yarn and return a drawing at exact scale.' },
  { when: 'On deposit', title: 'The loom is set', text: 'A 50% deposit starts the work. Your yarn is dyed and the first knots are tied.' },
  { when: '6 to 10 weeks', title: 'Weekly videos', text: 'Every week you see the rug grow, from loom to wash, through knotting, carving and finishing.' },
  { when: '5 to 7 days', title: 'Approval and delivery', text: 'You approve the washed rug and pay the balance. DHL or FedEx flies it from Kathmandu to your door.' },
]

export function Process() {
  return (
    <section id="process" className="gutter scroll-mt-[72px] py-[clamp(110px,20vh,220px)]">
      <h2 className="text-center">From loom to door</h2>
      <ol className="mt-16 grid md:mt-24 md:grid-cols-2 md:gap-y-16 xl:grid-cols-4">
        {steps.map((s) => (
          <li key={s.title} className="border-t border-ink pb-12 pt-5 md:pb-0 md:pr-10">
            <p className="text-muted">{s.when}</p>
            <h3 className="lead mt-8 md:mt-14">{s.title}</h3>
            <p className="mt-3 max-w-[36ch] text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
