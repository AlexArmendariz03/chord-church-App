// Compartir el cancionero de una iglesia con las demás: se copian sus alabanzas, sin repetir las
// que la otra iglesia ya tiene con el mismo nombre (sin importar acentos, mayúsculas ni espacios).

export const songNameKey = (name: string) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim()

// Las alabanzas de origen que faltan en la iglesia que recibe (tampoco repite las del origen entre sí)
export const songsToCopy = <Song extends { name: string }>(source: Song[], existingNames: string[]) => {
  const seen = new Set(existingNames.map(songNameKey))
  return source.filter(song => {
    const key = songNameKey(song.name)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}
