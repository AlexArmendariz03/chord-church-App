"use client"

import { EditOutlined, KeyOutlined, StopOutlined, UndoOutlined, UserOutlined } from "@ant-design/icons"
import { Avatar, Button, Dropdown, Select, Tag, Tooltip, Typography } from "antd"
import { ROLE_LABELS, ROLES, type AssignableRole, type Role } from "@/shared/auth/permissions"
import { activityOf, lastSeenLabel } from "@/features/users/last-seen"
import type { UserListItem } from "@/features/users/types"

const { Text } = Typography

// El master aparece para mostrar el rol de su cuenta, pero no se puede elegir (solo con create-user)
const ROLE_OPTIONS = ROLES.map(role => ({ value: role, label: ROLE_LABELS[role], disabled: role === "master" }))

type UserRowProps = {
  user: UserListItem
  isMe: boolean
  sessionRole?: Role
  onChangeRole: (role: AssignableRole) => void
  onResetPassword: () => void
  onRename: () => void
  onToggleActive: () => void
}

// Una cuenta en Usuarios: su nombre (y el usuario con el que entra), el rol, "Restablecer contraseña"
// y "Más" con el nombre y desactivar. Las cuentas master solo las cambia otro master.
export const UserRow = ({ user, isMe, sessionRole, onChangeRole, onResetPassword, onRename, onToggleActive }: UserRowProps) => {
  const isProtected = user.role === "master" && sessionRole !== "master"
  const roleLocked = isMe || user.role === "master"
  const moreItems = [
    { key: "name", icon: <EditOutlined />, label: user.name ? "Cambiar nombre" : "Poner nombre", onClick: onRename },
    ...(isMe ? [] : [user.active
      ? { key: "active", icon: <StopOutlined />, label: "Desactivar cuenta", danger: true, onClick: onToggleActive }
      : { key: "active", icon: <UndoOutlined />, label: "Activar cuenta", onClick: onToggleActive }])
  ]

  return (
    <div className={`users-row ${user.active ? "" : "is-inactive"}`}>
      <div className="users-row-name">
        <Avatar icon={<UserOutlined />} size={36} />
        <span className="users-row-identity">
          <Text strong>{user.name || user.username}</Text>
          {user.name && <Text type="secondary" className="users-row-username">{user.username}</Text>}
          <Text type="secondary" className={`users-row-seen is-${activityOf(user.lastSeenAt)}`}>{lastSeenLabel(user.lastSeenAt)}</Text>
        </span>
        {isMe && <Text type="secondary">(tú)</Text>}
        {!user.active && <Tag>Desactivada</Tag>}
      </div>
      <div className="users-row-actions">
        <Tooltip title={isMe ? "No puedes cambiar tu propio rol" : user.role === "master" ? "El rol master no se cambia desde la app" : undefined}>
          <Select
            value={user.role} options={ROLE_OPTIONS}
            disabled={roleLocked || !user.active} aria-label={`Rol de ${user.username}`}
            onChange={role => role !== "master" && onChangeRole(role)}
            className="users-role-select" />
        </Tooltip>
        {!isProtected && (
          <>
            <Button
              icon={<KeyOutlined />} disabled={!user.active}
              onClick={onResetPassword}>
              Restablecer contraseña
            </Button>
            <Dropdown menu={{ items: moreItems }} trigger={["click"]}>
              <Button aria-label={`Más acciones para ${user.username}`}>Más</Button>
            </Dropdown>
          </>
        )}
      </div>
    </div>
  )
}
