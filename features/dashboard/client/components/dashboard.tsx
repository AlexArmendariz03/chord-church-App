"use client"

import { AppstoreAddOutlined, CalendarOutlined, PlayCircleOutlined, UnorderedListOutlined } from "@ant-design/icons"
import { Alert, Button, Card, Col, Empty, Row, Typography } from "antd"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { useSession } from "@/features/auth/client/session-provider"
import { ServiceCard } from "@/features/services/client/components/service-card"
import { SongPreview } from "@/features/songs/client/components/song-preview"
import { servicesApi } from "@/features/services/client/services-api"
import { ROLE_LABELS, type Role } from "@/shared/auth/permissions"
import { useConfirmDelete } from "@/shared/client/use-confirm-delete"
import type { ServiceSummary } from "@/features/services/types"

const { Meta } = Card
const { Title, Paragraph } = Typography

// Lo que cada rol hace en la app, bajo el saludo
const SUBTITLES: Record<Role, string> = {
  master: "Administra alabanzas, servicios y todo lo de la app.",
  leader: "Administra alabanzas y arma los próximos servicios.",
  musico: "Toca una alabanza para ensayarla en su tono y abre el servicio en vivo el día que toque.",
  proyeccion: "Abre Proyectar el día del servicio: la letra sale grande y tú eliges qué alabanza se proyecta (o enciende Seguir al dirigente)."
}

const LEADER_SHORTCUTS = [
  {
    path: "/alabanzas",
    title: "Alabanzas",
    description: "Crea y edita letras y tonos",
    icon: <UnorderedListOutlined className="dashboard-card-icon" />
  },
  {
    path: "/servicios",
    title: "Servicios",
    description: "Arma las canciones de cada fecha",
    icon: <AppstoreAddOutlined className="dashboard-card-icon" />
  },
  {
    path: "/en-curso",
    title: "En curso",
    description: "Sigue las letras en vivo",
    icon: <PlayCircleOutlined className="dashboard-card-icon" />
  }
]

const Dashboard = () => {
  const router = useRouter()
  const confirmDelete = useConfirmDelete()
  const { role, can, displayName: userName } = useSession()
  const canManage = can("manageServices")
  const canGoLive = can("goLive")
  // Proyección no entra a En curso: abre la letra para proyectar
  const canProject = can("projectLyrics") && !canGoLive
  // Las alabanzas de cada servicio se abren para ensayarlas
  const canViewSongs = can("viewSongs")
  const [previewSong, setPreviewSong] = useState<ServiceSummary["songs"][number]["song"] | null>(null)
  const [services, setServices] = useState<ServiceSummary[]>([])
  const [loadingService, setLoadingService] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const loadServices = useCallback(() => {
    servicesApi.upcoming()
      .then(data => {
        setServices(data)
        setLoadError(false)
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoadingService(false))
  }, [])

  useEffect(() => {
    loadServices()
  }, [loadServices])

  const retry = () => {
    setLoadingService(true)
    loadServices()
  }

  const navigateTo = (path: string) => {
    router.push(path)
  }

  const deleteService = (service: ServiceSummary) => confirmDelete({
    title: "Eliminar servicio",
    content: `¿Seguro que deseas eliminar "${service.title}"? Esta acción no se puede deshacer.`,
    remove: () => servicesApi.remove(service.id),
    success: "Servicio eliminado",
    onDeleted: loadServices
  })

  return (
    <div className="dashboard">
      <div className="dashboard-hero">
        <Title
          level={2} style={{ margin: "0 0 6px" }}>
          Hola, {userName || (role && ROLE_LABELS[role])}
        </Title>
        <Paragraph className="dashboard-subtitle">
          {role && SUBTITLES[role]}
        </Paragraph>

        {canManage ? (
          // En el teléfono los tres atajos van en una fila compacta, para que el próximo servicio
          // quede en la primera pantalla
          <Row gutter={[{ xs: 8, sm: 20 }, 20]} data-tour="atajos">
            {LEADER_SHORTCUTS.map(({ path, title, description, icon }) => (
              <Col
                key={path} xs={8}
                sm={8}>
                <Card
                  hoverable className="dashboard-card"
                  onClick={() => navigateTo(path)}>
                  <div className="dashboard-card-content">
                    <div className="dashboard-card-icon-wrap">{icon}</div>
                    <Meta
                      title={title} description={description}
                      className="dashboard-card-meta" />
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        ) : null}
      </div>

      <Card
        className="next-service-card" data-tour="proximos"
        loading={loadingService}
        title={(
          <span className="next-service-title">
            <CalendarOutlined /> Próximos servicios
          </span>
        )}>
        {loadError ? (
          <Alert
            type="error" showIcon
            title="No se pudieron cargar los servicios"
            action={<Button size="small" onClick={retry}>Reintentar</Button>} />
        ) : services.length ? (
          <div className="service-list">
            {services.map((service, index) => (
              <ServiceCard
                key={service.id} service={service}
                isNext={index === 0}
                onOpen={canGoLive
                  ? () => navigateTo(`/en-curso?servicio=${service.id}`)
                  : canProject ? () => navigateTo(`/proyectar?servicio=${service.id}`) : undefined}
                openLabel={canProject ? "Proyectar" : undefined}
                onEdit={canManage ? () => navigateTo(`/servicios?edit=${service.id}`) : undefined}
                onDelete={canManage ? () => deleteService(service) : undefined}
                onOpenSong={canViewSongs ? setPreviewSong : undefined} />
            ))}
          </div>
        ) : (
          <Empty
            description={canManage ? "Aún no hay servicios programados" : "No hay servicios programados por ahora"}
            image={Empty.PRESENTED_IMAGE_SIMPLE}>
            {canManage && (
              <Button
                type="primary" onClick={() => navigateTo("/servicios")}>
                Crear el primero
              </Button>
            )}
          </Empty>
        )}
      </Card>

      <SongPreview song={previewSong} onClose={() => setPreviewSong(null)} />
    </div>
  )
}

export default Dashboard
