/** Without accents or capitals, so "elodie" finds "Élodie". */
export function plain(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
}

/** Where the first word typed is in a name, to show why it was found. */
export function matchedPart(name: string, query: string) {
  const word = plain(query).split(/\s+/).find(Boolean)
  if (!word) return null
  // Accents are dropped letter by letter, so positions stay those of the name.
  const letters = [...name]
  const starts = letters.map(
    (_, index) => letters.slice(0, index).join("").length
  )
  const text = letters.map((letter) => plain(letter))
  for (let from = 0; from < text.length; from++) {
    let found = ""
    for (let to = from; to < text.length && found.length < word.length; to++) {
      found += text[to]
      if (found === word) return [starts[from], starts[to] + letters[to].length]
    }
  }
  return null
}

/** Whether a text holds every word typed, in any order. */
export function holdsWords(text: string, query: string) {
  const held = plain(text)
  return plain(query)
    .split(/\s+/)
    .every((word) => held.includes(word))
}
