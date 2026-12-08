// Recibir el cancionero de El Palomar: se copian sus alabanzas a la iglesia que lo pide, sin repetir
// las que ya tiene con el mismo nombre (sin importar acentos, mayúsculas ni espacios).

// El Palomar es la iglesia master: la fuente del cancionero que reciben las demás
export const MASTER_CHURCH_ID = "el-palomar"
export const MASTER_CHURCH_NAME = "El Palomar"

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
