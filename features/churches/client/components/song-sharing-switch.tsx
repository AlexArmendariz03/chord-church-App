"use client"

import { App, Switch, Typography } from "antd"
import { useState } from "react"
import { errorMessage } from "@/shared/client/api"
import type { ChurchListItem } from "@/features/churches/types"
import { churchesApi } from "../churches-api"
import { plural } from "./church-actions"

const { Text } = Typography

type SongSharingSwitchProps = {
  church: ChurchListItem
  // Después de cambiar, para que la página muestre el nuevo estado
  onChanged: () => void
}

// En la página de la iglesia (solo el master): "Compartir su cancionero". Encenderlo copia todas sus
// alabanzas a las demás iglesias (y a las que se creen después); cada copia es de la iglesia que la
// recibe. Apagarlo no borra nada: solo deja de copiar a las iglesias nuevas.
export const SongSharingSwitch = ({ church, onChanged }: SongSharingSwitchProps) => {
  const { message, modal } = App.useApp()
  const [saving, setSaving] = useState(false)

  const save = async (share: boolean) => {
    setSaving(true)
    try {
      const { copied } = await churchesApi.setSharing(church.id, share)
      if (!share) message.success("Ya no se comparte. Las iglesias que recibieron sus alabanzas se quedan con sus copias.")
      else if (copied.churches === 0) message.success("Se compartirá con las iglesias que se creen")
      else if (copied.songs === 0) message.success("Las demás iglesias ya tenían todas sus alabanzas")
      else message.success(`Se copiaron ${plural(copied.songs, "alabanza", "alabanzas")} a ${plural(copied.churches, "iglesia", "iglesias")}`)
      onChanged()
    } catch (error) {
      message.error(errorMessage(error, "Error al compartir el cancionero"))
    } finally {
      setSaving(false)
    }
  }

  const toggle = (share: boolean) => {
    if (!share) {
      save(false)
      return
    }
    modal.confirm({
      title: `Compartir el cancionero de ${church.name}`,
      content: (
        <>
          <p>
            Se copian sus {plural(church.songs, "alabanza", "alabanzas")} a las demás iglesias, sin repetir las que ya
            tengan con el mismo nombre. Las iglesias que se creen después también las recibirán.
          </p>
          <p>
            Cada copia es de la iglesia que la recibe: la pueden editar o borrar, y si después cambias una aquí, allá
            no cambia.
          </p>
        </>
      ),
      okText: "Compartir y copiar",
      cancelText: "Cancelar",
      onOk: () => save(true)
    })
  }

  return (
    <label className="church-sharing">
      <Switch
        checked={church.shareSongs} loading={saving}
        onChange={toggle} aria-label="Compartir su cancionero con las demás iglesias" />
      <span>
        <Text strong>Compartir su cancionero</Text>
        <Text type="secondary" className="church-sharing-hint">
          {church.shareSongs
            ? "Sus alabanzas se copiaron a las demás iglesias y se copian a las nuevas. Apágalo y vuelve a encenderlo para copiar las que agregues."
            : "Copia sus alabanzas a las demás iglesias; cada una se queda con su copia."}
        </Text>
      </span>
    </label>
  )
}
