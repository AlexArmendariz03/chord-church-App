"use client"

import { CopyOutlined, ReloadOutlined } from "@ant-design/icons"
import { App, Button, Form, Input, Modal, Space, Typography } from "antd"
import type { UserListItem } from "@/features/users/types"
import { MAX_NAME_LENGTH } from "../../server/user-input"

const { Paragraph } = Typography

// Lo que se muestra una sola vez después de crear o restablecer, para pasárselo al usuario
export type Credentials = { username: string; password: string; isNew: boolean }

export const CredentialsModal = ({ credentials, onClose }: { credentials: Credentials | null; onClose: () => void }) => {
  const { message } = App.useApp()

  const copy = async () => {
    if (!credentials) return
    try {
      await navigator.clipboard.writeText(`Usuario: ${credentials.username}\nContraseña: ${credentials.password}`)
      message.success("Copiado")
    } catch {
      message.error("No se pudo copiar; selecciona el texto y cópialo a mano")
    }
  }

  return (
    <Modal
      open={Boolean(credentials)} title={credentials?.isNew ? "Usuario creado" : "Contraseña restablecida"}
      onCancel={onClose}
      footer={[
        <Button
          key="copy" icon={<CopyOutlined />}
          onClick={copy}>
          Copiar
        </Button>,
        <Button
          key="done" type="primary"
          onClick={onClose}>
          Listo
        </Button>
      ]}>
      <Paragraph>Pásale estos datos. La contraseña no se vuelve a mostrar.</Paragraph>
      <div className="users-credentials">
        <span>Usuario</span><strong>{credentials?.username}</strong>
        <span>Contraseña</span><strong>{credentials?.password}</strong>
      </div>
    </Modal>
  )
}

type RenameModalProps = {
  // La cuenta a la que se le cambia el nombre; null cierra el diálogo
  user: UserListItem | null
  saving: boolean
  onCancel: () => void
  onSave: (name: string) => void
}

// Cómo se le saluda en la app; vacío vuelve a usar el usuario
export const RenameModal = ({ user, saving, onCancel, onSave }: RenameModalProps) => {
  const [form] = Form.useForm<{ name?: string }>()
  return (
    <Modal
      open={Boolean(user)} title={`Nombre de "${user?.username ?? ""}"`}
      onCancel={onCancel} okText="Guardar nombre"
      cancelText="Cancelar" confirmLoading={saving}
      onOk={() => form.submit()} destroyOnHidden>
      <Form
        form={form} layout="vertical"
        onFinish={({ name }) => onSave(name ?? "")} requiredMark={false}
        initialValues={{ name: user?.name ?? "" }} preserve={false}>
        <Form.Item
          name="name" label="Nombre"
          extra="Déjalo vacío para que se le salude con su usuario."
          rules={[{ max: MAX_NAME_LENGTH, message: `Hasta ${MAX_NAME_LENGTH} caracteres` }]}>
          <Input
            autoComplete="off" placeholder="Ej. Juan Pérez"
            autoFocus />
        </Form.Item>
      </Form>
    </Modal>
  )
}

// Campo de contraseña con "Generar", que la llena con una al azar
export const PasswordField = ({ onGenerate }: { onGenerate: () => void }) => (
  <Form.Item label="Contraseña" required>
    <Space.Compact style={{ width: "100%" }}>
      <Form.Item
        name="password" noStyle
        rules={[{ required: true, min: 8, message: "Al menos 8 caracteres" }]}>
        <Input className="users-password-input" autoComplete="new-password" />
      </Form.Item>
      <Button icon={<ReloadOutlined />} onClick={onGenerate}>Generar</Button>
    </Space.Compact>
  </Form.Item>
)
