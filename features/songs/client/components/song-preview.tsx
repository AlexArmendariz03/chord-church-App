"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { EditOutlined, FullscreenExitOutlined, FullscreenOutlined } from "@ant-design/icons"
import { Alert, Button, Drawer, Grid, Skeleton, Space, Switch } from "antd"
import { useRouter } from "next/navigation"
import { formatSemitones, transposeKey } from "@/shared/lyrics/transpose"
import { useSession } from "@/features/auth/client/session-provider"
import { errorMessage } from "@/shared/client/api"
import type { SongDetail, SongListItem } from "@/features/songs/types"
import { LivePreview } from "../editor/live-preview"
import { useSongsScope } from "../songs-scope"

// Solo hace falta saber cuál es, cómo se llama y su tono original (sirve la de un servicio)
type PreviewSong = Pick<SongListItem, "id" | "name" | "key">

type SongPreviewProps = {
  // La alabanza abierta; null cierra el panel
  song: PreviewSong | null
  onClose: () => void
}

// Panel para ensayar una alabanza: la letra con acordes como en En curso, en el tono que se quiera.
// Solo lectura; el tono y los acordes cambian en esta pantalla, no en la alabanza guardada.
export const SongPreview = ({ song, onClose }: SongPreviewProps) => {
  const isWide = Grid.useBreakpoint().md ?? true

  return (
    <Drawer
      open={Boolean(song)} onClose={onClose}
      placement="right" size={isWide ? 640 : "100%"}
      title={song?.name} rootClassName="song-preview-drawer">
      {/* Con key, cada alabanza abre en su tono original y con los acordes visibles */}
      {song && <SongPreviewBody key={song.id} song={song} />}
    </Drawer>
  )
}

// A− / A+ al ensayar, como en En curso
const FONT_SIZES = { min: 14, start: 20, max: 40, step: 2 }

const SongPreviewBody = ({ song }: { song: PreviewSong }) => {
  const router = useRouter()
  const { api: songsApi, basePath } = useSongsScope()
  const { can } = useSession()
  const [detail, setDetail] = useState<SongDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [semitones, setSemitones] = useState(0)
  const [showChords, setShowChords] = useState(true)
  const [fontSize, setFontSize] = useState(FONT_SIZES.start)
  // Pantalla completa del panel para ensayar con la letra grande (no existe en el iPhone)
  const panelRef = useRef<HTMLDivElement>(null)
  const [canFullscreen] = useState(() => typeof document !== "undefined" && document.fullscreenEnabled)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === panelRef.current)
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else panelRef.current?.requestFullscreen().catch(() => {})
  }
  const transpose = useMemo(() => ({ semitones, key: song.key }), [semitones, song.key])
  const isTransposed = semitones !== 0

  useEffect(() => {
    songsApi.get(song.id)
      .then(setDetail)
      .catch(loadError => setError(errorMessage(loadError, "No se pudo cargar la alabanza")))
  }, [song.id, songsApi])

  return (
    <div className={`song-preview ${isFullscreen ? "is-fullscreen" : ""}`} ref={panelRef}>
      <div className="song-preview-toolbar">
        <Space.Compact>
          <Button aria-label="Bajar medio tono" onClick={() => setSemitones(semitones - 1)}>♭</Button>
          <Button
            className={`current-service-key-badge ${isTransposed ? "is-transposed" : ""}`}
            disabled={!isTransposed} onClick={() => setSemitones(0)}
            title={isTransposed ? `Original: ${song.key}. Clic para volver al tono original` : "Tono original"}>
            Tono: {transposeKey(song.key, semitones)}
            {isTransposed && <span className="current-service-key-shift">{formatSemitones(semitones)}</span>}
          </Button>
          <Button aria-label="Subir medio tono" onClick={() => setSemitones(semitones + 1)}>♯</Button>
        </Space.Compact>
        <label className="current-service-chords-toggle">
          <Switch
            size="small" checked={showChords}
            onChange={setShowChords} />
          Acordes
        </label>
        <Space.Compact>
          <Button
            aria-label="Letra más chica" disabled={fontSize <= FONT_SIZES.min}
            onClick={() => setFontSize(size => Math.max(FONT_SIZES.min, size - FONT_SIZES.step))}>
            A−
          </Button>
          <Button
            aria-label="Letra más grande" disabled={fontSize >= FONT_SIZES.max}
            onClick={() => setFontSize(size => Math.min(FONT_SIZES.max, size + FONT_SIZES.step))}>
            A+
          </Button>
        </Space.Compact>
        {canFullscreen && (
          <Button
            icon={isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
            onClick={toggleFullscreen}>
            {isFullscreen ? "Salir" : "Pantalla completa"}
          </Button>
        )}
        {can("manageSongs") && (
          <Button
            icon={<EditOutlined />} className="song-preview-edit"
            onClick={() => router.push(`${basePath}/editar?id=${song.id}`)}>
            Editar
          </Button>
        )}
      </div>

      {error && (
        <Alert
          type="error" title={error}
          showIcon />
      )}
      {!error && !detail && <Skeleton active paragraph={{ rows: 8 }} />}
      {detail && (
        <LivePreview
          lyrics={detail.lyrics} showChords={showChords}
          transpose={transpose} fontSize={fontSize} />
      )}
    </div>
  )
}
