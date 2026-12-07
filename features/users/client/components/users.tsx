"use client"

import { PlusOutlined, SearchOutlined } from "@ant-design/icons"
import { App, Button, Card, Empty, Form, Input, Modal, Select, Space, Typography } from "antd"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useSession } from "@/features/auth/client/session-provider"
import { errorMessage } from "@/shared/client/api"
import { ASSIGNABLE_ROLES, ROLE_LABELS, type AssignableRole, type Role } from "@/shared/auth/permissions"
import type { CurrentChurch } from "@/features/churches/types"
import type { UserListItem } from "@/features/users/types"
import { generatePassword } from "../../password"
import { MAX_NAME_LENGTH } from "../../server/user-input"
import { usersApiFor } from "../users-api"
import { activityOf } from "@/features/users/last-seen"
import { CredentialsModal, PasswordField, RenameModal, type Credentials } from "./user-dialogs"
import { UsersActivity, type ActivityFilter } from "./users-activity"
import { UserRow } from "./user-row"

const { Paragraph, Title } = Typography

// Qué puede hacer cada rol, para elegirlo al crear un usuario
const ROLE_DESCRIPTIONS: Record<Role, string> = {
  master: "Todas las iglesias, con sus usuarios",
  leader: "Alabanzas, servicios y En curso con la vista del dirigente",
  musico: "Ver servicios y alabanzas, y seguir En curso con acordes",
  proyeccion: "Proyectar el orden del servicio; puede seguir al dirigente si lo enciende"
}

const ROLE_OPTIONS_WITH_HELP = ASSIGNABLE_ROLES.map(role => ({
  value: role,
  label: (
    <span className="users-role-option">
      <strong>{ROLE_LABELS[role]}</strong>
      <span>{ROLE_DESCRIPTIONS[role]}</span>
    </span>
  )
}))

type NewUserValues = { username: string; name?: string; role: AssignableRole; password: string }

// Con muchos usuarios se busca por nombre o por usuario, sin importar acentos ni mayúsculas
const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
type PasswordValues = { password: string }

type UsersProps = {
  // Con iglesia, administra los usuarios de esa iglesia dentro de su página (solo el master);
  // sin ella, es la página Usuarios con los de la iglesia de la sesión
  church?: CurrentChurch
  // Después de crear un usuario, para que la página de la iglesia actualice su total
  onUserCreated?: () => void
}

const Users = ({ church: targetChurch, onUserCreated }: UsersProps) => {
  const { message, modal } = App.useApp()
  const { user: sessionUser, church: sessionChurch, role: sessionRole } = useSession()
  const church = targetChurch ?? sessionChurch
  const usersApi = useMemo(() => usersApiFor(targetChurch?.id), [targetChurch?.id])
  const [users, setUsers] = useState<UserListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  // El usuario al que se le restablece la contraseña
  const [resetting, setResetting] = useState<UserListItem | null>(null)
  const [credentials, setCredentials] = useState<Credentials | null>(null)
  // El usuario al que se le cambia el nombre
  const [renaming, setRenaming] = useState<UserListItem | null>(null)
  const [search, setSearch] = useState("")
  const [activity, setActivity] = useState<ActivityFilter>("all")
  // Contraseña al azar con la que abren los formularios de crear y restablecer
  const [initialPassword, setInitialPassword] = useState("")
  const [newUserForm] = Form.useForm<NewUserValues>()
  const [passwordForm] = Form.useForm<PasswordValues>()

  const visibleUsers = useMemo(() => {
    const query = normalize(search.trim())
    // Por último acceso solo se filtran las cuentas que pueden entrar
    const byActivity = activity === "all" ? users : users.filter(user => user.active && activityOf(user.lastSeenAt) === activity)
    return query ? byActivity.filter(user => normalize(`${user.name ?? ""} ${user.username}`).includes(query)) : byActivity
  }, [activity, search, users])

  const loadUsers = useCallback(() =>
    usersApi.list()
      .then(setUsers)
      .catch(error => message.error(errorMessage(error, "No se pudieron cargar los usuarios")))
      .finally(() => setLoading(false)), [message, usersApi])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const openCreate = () => {
    setInitialPassword(generatePassword())
    setIsCreating(true)
  }

  const openReset = (user: UserListItem) => {
    setInitialPassword(generatePassword())
    setResetting(user)
  }

  const createUser = async (values: NewUserValues) => {
    setSaving(true)
    try {
      const created = await usersApi.create(values)
      setIsCreating(false)
      setCredentials({ username: created.username, password: values.password, isNew: true })
      onUserCreated?.()
      await loadUsers()
    } catch (error) {
      message.error(errorMessage(error, "Error al crear el usuario"))
    } finally {
      setSaving(false)
    }
  }

  const resetPassword = async ({ password }: PasswordValues) => {
    if (!resetting) return
    setSaving(true)
    try {
      await usersApi.update(resetting.id, { password })
      setCredentials({ username: resetting.username, password, isNew: false })
      setResetting(null)
    } catch (error) {
      message.error(errorMessage(error, "Error al restablecer la contraseña"))
    } finally {
      setSaving(false)
    }
  }

  const changeRole = (user: UserListItem, role: AssignableRole) => modal.confirm({
    title: "Cambiar rol",
    content: `¿Cambiar a "${user.username}" de ${ROLE_LABELS[user.role]} a ${ROLE_LABELS[role]}? El cambio se aplica la próxima vez que inicie sesión.`,
    okText: "Cambiar rol",
    cancelText: "Cancelar",
    onOk: async () => {
      try {
        await usersApi.update(user.id, { role })
        message.success(`Ahora "${user.username}" es ${ROLE_LABELS[role]}`)
        await loadUsers()
      } catch (error) {
        message.error(errorMessage(error, "Error al cambiar el rol"))
      }
    }
  })

  const rename = async (name: string) => {
    if (!renaming) return
    setSaving(true)
    try {
      await usersApi.update(renaming.id, { name })
      setRenaming(null)
      await loadUsers()
    } catch (error) {
      message.error(errorMessage(error, "Error al guardar el nombre"))
    } finally {
      setSaving(false)
    }
  }

  // Desactivar no borra nada: la cuenta deja de poder entrar hasta que se vuelva a activar
  const toggleActive = (user: UserListItem) => {
    const activate = !user.active
    modal.confirm({
      title: activate ? "Activar cuenta" : "Desactivar cuenta",
      content: activate
        ? `"${user.username}" podrá volver a entrar con su contraseña de siempre.`
        : `"${user.username}" ya no podrá entrar. No se borra nada y la puedes volver a activar cuando quieras.`,
      okText: activate ? "Activar" : "Desactivar",
      okButtonProps: activate ? undefined : { danger: true },
      cancelText: "Cancelar",
      onOk: async () => {
        try {
          await usersApi.update(user.id, { active: activate })
          message.success(activate ? `"${user.username}" está activa` : `"${user.username}" quedó desactivada`)
          await loadUsers()
        } catch (error) {
          message.error(errorMessage(error, "Error al cambiar la cuenta"))
        }
      }
    })
  }

  return (
    // Dentro de la página de una iglesia ya hay margen alrededor
    <div style={targetChurch ? undefined : { padding: 24 }}>
      <Space
        orientation="vertical" size={20}
        style={{ width: "100%" }}>
        <Card>
          <div className="page-header">
            <div>
              <Title level={targetChurch ? 3 : 2} style={{ margin: 0 }}>Usuarios</Title>
              <Paragraph type="secondary" style={{ margin: 0 }}>
                {church ? <>Cuentas de <strong>{church.name}</strong>. </> : null}
                Crea cuentas, cambia su nombre o su rol, restablece su contraseña o desactívalas.
              </Paragraph>
            </div>
            <Button
              type="primary" icon={<PlusOutlined />}
              onClick={openCreate}>
              Nuevo usuario
            </Button>
          </div>
        </Card>

        <Card loading={loading}>
          {users.length > 0 && <UsersActivity
            users={users} value={activity}
            onChange={setActivity} />}
          {users.length > 6 && (
            <Input
              allowClear prefix={<SearchOutlined />}
              placeholder="Buscar por nombre o usuario" aria-label="Buscar usuarios"
              value={search} onChange={event => setSearch(event.target.value)}
              className="users-search" />
          )}
          {users.length === 0 ? <Empty description="Todavía no hay usuarios" /> : visibleUsers.length === 0 ? (
            <Empty description={search.trim() ? `Nadie coincide con "${search.trim()}"` : "Nadie en este grupo"} image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <div className="list-panel">
              {visibleUsers.map(user => (
                <UserRow
                  key={user.id} user={user}
                  isMe={user.username === sessionUser?.username} sessionRole={sessionRole}
                  onChangeRole={role => changeRole(user, role)} onResetPassword={() => openReset(user)}
                  onRename={() => setRenaming(user)} onToggleActive={() => toggleActive(user)} />
              ))}
            </div>
          )}
        </Card>
      </Space>

      <Modal
        open={isCreating} title="Nuevo usuario"
        onCancel={() => setIsCreating(false)} okText="Crear usuario"
        cancelText="Cancelar" confirmLoading={saving}
        onOk={() => newUserForm.submit()} destroyOnHidden>
        {/* El modal monta el formulario al abrirse: los valores iniciales van aquí, no con setFieldsValue */}
        <Form
          form={newUserForm} layout="vertical"
          onFinish={createUser} requiredMark={false}
          initialValues={{ username: "", role: "musico", password: initialPassword }} preserve={false}>
          <Form.Item
            name="username" label="Usuario"
            extra="En minúsculas, sin espacios ni acentos. Así lo escribirá al iniciar sesión."
            rules={[
              { required: true, message: "Escribe el usuario" },
              { pattern: /^\s*[a-zA-Z0-9._-]{3,40}\s*$/, message: "De 3 a 40 letras sin acentos, números, punto o guion" }
            ]}>
            <Input autoComplete="off" placeholder="Ej. jperez" />
          </Form.Item>
          <Form.Item
            name="name" label="Nombre (opcional)"
            extra="Con este nombre se le saluda en la app."
            rules={[{ max: MAX_NAME_LENGTH, message: `Hasta ${MAX_NAME_LENGTH} caracteres` }]}>
            <Input autoComplete="off" placeholder="Ej. Juan Pérez" />
          </Form.Item>
          <Form.Item name="role" label="Rol">
            <Select options={ROLE_OPTIONS_WITH_HELP} labelRender={({ value }) => ROLE_LABELS[value as Role]} />
          </Form.Item>
          <PasswordField onGenerate={() => newUserForm.setFieldsValue({ password: generatePassword() })} />
        </Form>
      </Modal>

      <Modal
        open={Boolean(resetting)} title={`Restablecer contraseña de "${resetting?.username ?? ""}"`}
        onCancel={() => setResetting(null)} okText="Guardar contraseña"
        cancelText="Cancelar" confirmLoading={saving}
        onOk={() => passwordForm.submit()} destroyOnHidden>
        <Paragraph type="secondary">
          La contraseña anterior deja de funcionar. Las sesiones que ya estén abiertas siguen hasta que expiren.
        </Paragraph>
        <Form
          form={passwordForm} layout="vertical"
          onFinish={resetPassword} requiredMark={false}
          initialValues={{ password: initialPassword }} preserve={false}>
          <PasswordField onGenerate={() => passwordForm.setFieldsValue({ password: generatePassword() })} />
        </Form>
      </Modal>

      <RenameModal
        user={renaming} saving={saving}
        onCancel={() => setRenaming(null)} onSave={rename} />

      <CredentialsModal credentials={credentials} onClose={() => setCredentials(null)} />
    </div>
  )
}

export default Users
