"use client"

import { LogoutOutlined, StopOutlined } from "@ant-design/icons"
import { Button, Result } from "antd"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { authApi } from "../auth-api"

// Lo que ve una cuenta desactivada desde Usuarios si su sesión seguía abierta
export const DisabledAccount = () => {
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)

  const logout = async () => {
    setLeaving(true)
    try {
      await authApi.logout()
    } finally {
      router.replace("/login")
      router.refresh()
    }
  }

  return (
    <div className="disabled-account">
      <Result
        icon={<StopOutlined />}
        title="Tu cuenta está desactivada"
        subTitle="Pide a quien administra los usuarios de tu iglesia que la vuelva a activar."
        extra={(
          <Button
            type="primary" icon={<LogoutOutlined />}
            loading={leaving} onClick={logout}>
            Cerrar sesión
          </Button>
        )} />
    </div>
  )
}
