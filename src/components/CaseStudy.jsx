import Reveal from './Reveal'

// Figures for a project that has a `caseStudy` in src/data/projects.js. Every block is optional.
// stats:   [{ value, label, note }]
// compare: { title, note, before, after, rows: [{ label, before, after }] }   before and after are column names
// chart:   { title, note, bars: [{ label, value }] }                    bars start at zero
// steps:   { title, items: [{ when, text }] }
// done:    { title, items: [{ name, text }] }
// limits:  { title, items: [text] }
// source:  text
export default function CaseStudy({ stats, compare, chart, steps, done, limits, source }) {
  const top = chart && Math.max(...chart.bars.map((b) => b.value))

  return (
    <section className="wrap case">
      {stats && (
        <Reveal>
          <dl className="case__stats">
            {stats.map((s) => (
              <div key={s.label} className="case__stat">
                <dt>{s.label}</dt>
                <dd className="lg">{s.value}</dd>
                {s.note && <dd className="case__note">{s.note}</dd>}
              </div>
            ))}
          </dl>
        </Reveal>
      )}

      {compare && (
        <Reveal className="case__block">
          <h2 className="md">{compare.title}</h2>
          <div>
            <table className="case__table">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">What was checked</span>
                  </th>
                  <th scope="col">{compare.before || 'Before'}</th>
                  <th scope="col">{compare.after || 'After'}</th>
                </tr>
              </thead>
              <tbody>
                {compare.rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    <td>{r.before}</td>
                    <td>{r.after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {compare.note && <p className="case__note">{compare.note}</p>}
          </div>
        </Reveal>
      )}

      {steps && (
        <Reveal className="case__block">
          <h2 className="md">{steps.title}</h2>
          <ol className="case__rows">
            {steps.items.map((s) => (
              <li key={s.when}>
                <span className="case__key">{s.when}</span>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
        </Reveal>
      )}

      {chart && (
        <Reveal className="case__block">
          <h2 className="md">{chart.title}</h2>
          <div>
            <dl className="case__chart">
              {chart.bars.map((b) => (
                <div key={b.label}>
                  <dt>{b.label}</dt>
                  <dd style={{ '--size': b.value / top }}>{b.value}</dd>
                </div>
              ))}
            </dl>
            {chart.note && <p className="case__note">{chart.note}</p>}
          </div>
        </Reveal>
      )}

      {done && (
        <Reveal className="case__block">
          <h2 className="md">{done.title}</h2>
          <ul className="case__rows">
            {done.items.map((d) => (
              <li key={d.name}>
                <span className="case__key">{d.name}</span>
                <span>{d.text}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      )}

      {limits && (
        <Reveal className="case__block">
          <h2 className="md">{limits.title}</h2>
          <ul className="case__limits">
            {limits.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Reveal>
      )}

      {source && <p className="case__note case__source">{source}</p>}
    </section>
  )
}
