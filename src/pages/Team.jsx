import { TEAM } from '../data/team.generated.js'

// Accent colors for the bar beside each name; they repeat down the page.
const ACCENTS = [
  { bar: 'border-forest-600', text: 'text-forest-600' },
  { bar: 'border-sand-600', text: 'text-sand-700' },
  { bar: 'border-forest-400', text: 'text-forest-700' },
  { bar: 'border-bark-500', text: 'text-bark-600' },
]

function Person({ person, index }) {
  // People sit two to a row. Rows 1, 3, 5… have the photo on the left;
  // rows 2, 4, 6… have it on the right.
  const photoRight = Math.floor(index / 2) % 2 === 1
  const accent = ACCENTS[index % ACCENTS.length]
  return (
    <article className={`flex flex-col sm:flex-row gap-6 ${photoRight ? 'sm:flex-row-reverse' : ''}`}>
      <div className="w-full max-w-[16rem] sm:max-w-none sm:w-2/5 shrink-0">
        {person.photo ? (
          <img
            src={person.photo}
            alt={person.name}
            className="w-full aspect-[4/5] object-cover rounded-md bg-sand-100"
          />
        ) : (
          <div className="w-full aspect-[4/5] rounded-md bg-sand-100" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`border-l-4 ${accent.bar} pl-3 mb-4`}>
          <h2 className="text-bark-800 text-xl font-semibold leading-snug">{person.name}</h2>
          {person.role && <p className={`${accent.text} text-lg font-medium leading-snug`}>{person.role}</p>}
        </div>
        {person.bio.map((p, i) => (
          <p key={i} className="text-bark-600 text-base leading-relaxed mb-3">{p}</p>
        ))}
      </div>
    </article>
  )
}

export default function Team() {
  return (
    <div className="min-h-screen bg-white pt-24 pb-16 px-6 font-sans">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-forest-800 text-4xl font-bold mb-10">Team</h1>
        {TEAM.length === 0 ? (
          <p className="text-bark-400 text-sm">Coming soon.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-14">
            {TEAM.map((person, i) => (
              <Person key={person.slug} person={person} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
