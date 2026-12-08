"use client"

import { App, Switch, Typography } from "antd"
import { useState } from "react"
import { errorMessage } from "@/shared/client/api"
import { MASTER_CHURCH_NAME } from "@/features/churches/song-sharing"
import type { ChurchListItem } from "@/features/churches/types"
import { churchesApi } from "../churches-api"
import { plural } from "./church-actions"

const { Text } = Typography

type SongSharingSwitchProps = {
  church: ChurchListItem
  // Después de cambiar, para que la página muestre el nuevo estado y cuántas alabanzas tiene
  onChanged: () => void
}

// En la página de cada iglesia menos El Palomar (solo el master): "Recibir el cancionero de El Palomar".
// Encenderlo le copia las alabanzas del Palomar; las copias son de esta iglesia y nada de lo que haga
// con ellas toca al Palomar. Apagarlo no borra nada.
export const SongSharingSwitch = ({ church, onChanged }: SongSharingSwitchProps) => {
  const { message, modal } = App.useApp()
  const [saving, setSaving] = useState(false)

  const save = async (receive: boolean) => {
    setSaving(true)
    try {
      const { copied } = await churchesApi.setSharing(church.id, receive)
      if (!receive) message.success(`Ya no recibe el cancionero de ${MASTER_CHURCH_NAME}. Sus alabanzas se quedan como están.`)
      else if (copied === 0) message.success(`${church.name} ya tenía todas las alabanzas de ${MASTER_CHURCH_NAME}`)
      else message.success(`Se copiaron ${plural(copied, "alabanza", "alabanzas")} de ${MASTER_CHURCH_NAME} a ${church.name}`)
      onChanged()
    } catch (error) {
      message.error(errorMessage(error, "Error al copiar el cancionero"))
    } finally {
      setSaving(false)
    }
  }

  const toggle = (receive: boolean) => {
    if (!receive) {
      save(false)
      return
    }
    modal.confirm({
      title: `Copiar el cancionero de ${MASTER_CHURCH_NAME} a ${church.name}`,
      content: (
        <>
          <p>
            Se copian a {church.name} las alabanzas de {MASTER_CHURCH_NAME}, sin repetir las que ya tenga con el mismo nombre.
          </p>
          <p>
            Las copias son de {church.name}: las puede editar, borrar y usar en sus servicios. Nada de lo que haga con ellas
            cambia el cancionero de {MASTER_CHURCH_NAME}, y si después cambias una en {MASTER_CHURCH_NAME}, aquí no cambia.
          </p>
        </>
      ),
      okText: "Copiar cancionero",
      cancelText: "Cancelar",
      onOk: () => save(true)
    })
  }

  return (
    <label className="church-sharing">
      <Switch
        checked={church.receiveSongs} loading={saving}
        onChange={toggle} aria-label={`Recibir el cancionero de ${MASTER_CHURCH_NAME}`} />
      <span>
        <Text strong>Recibir el cancionero de {MASTER_CHURCH_NAME}</Text>
        <Text type="secondary" className="church-sharing-hint">
          {church.receiveSongs
            ? `Ya tiene copia de las alabanzas de ${MASTER_CHURCH_NAME}. Apágalo y vuelve a encenderlo para copiar las que se agreguen allá.`
            : `Copia a esta iglesia las alabanzas de ${MASTER_CHURCH_NAME}; las copias son suyas.`}
        </Text>
      </span>
    </label>
  )
}
