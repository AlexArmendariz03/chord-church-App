import type { PropsWithChildren } from "react"
import { Layout as ALayout } from "antd"
import { ClarityIdentify } from "@/features/analytics/client/clarity"
import { AccountTheme } from "@/features/layout/client/components/account-theme"
import HeaderBar from "@/features/layout/client/components/header"
import { SessionProvider } from "@/features/auth/client/session-provider"
import { findChurchSafely } from "@/features/churches/server/church-queries"
import { findAccountInfo } from "@/features/layout/server/theme-queries"
import { touchIfStale } from "@/features/users/server/last-seen-queries"
import { DisabledAccount } from "@/features/auth/client/components/disabled-account"
import { AppTour } from "@/features/tour/client/app-tour"
import { getSessionUser } from "@/shared/server/session"

// Marco de todas las páginas con sesión (encabezado, menú y recorrido). El grupo (app) no cambia
// las URLs; login y términos quedan fuera.
export default async function AppLayout({ children }: PropsWithChildren) {
  const user = await getSessionUser()
  const [account, church] = user
    ? await Promise.all([findAccountInfo(user), findChurchSafely(user.churchId)])
    : [null, null]

  // Una cuenta desactivada desde Usuarios ya no ve la app aunque su sesión siga vigente
  if (account?.active === false) return <DisabledAccount />
  // Para Usuarios: quién entra y quién no
  if (user && account) await touchIfStale(user, account.lastSeenAt)

  return (
    <SessionProvider
      user={user} church={church}
      name={account?.name}>
      <ALayout className="layout">
        <HeaderBar />
        <div className="content">{children}</div>
      </ALayout>
      <AppTour />
      <AccountTheme theme={account?.theme ?? null} />
      <ClarityIdentify />
    </SessionProvider>
  )
}
