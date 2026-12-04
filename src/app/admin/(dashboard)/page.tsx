import Link from "next/link";
import { AppointmentCard } from "@/components/admin/AppointmentCard";
import { Card, EmptyState, StatCard } from "@/components/admin/ui";
import { requirePage } from "@/server/access";
import { agendaStaffId, canAccess } from "@/server/auth";
import { dashboardStats, recentStats } from "@/server/admin";
import { ADMIN_NAV } from "@/server/admin-pages";
import { toAppointmentView } from "@/server/admin-view";
import { listStaff, staffDisplayName } from "@/server/repo/catalog";
import { notificationStatus } from "@/server/notifications";
import { formatDateKey, todayKey } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await requirePage("dashboard");
  const scopedStaff = agendaStaffId(session);
  const [stats, staff, recent] = await Promise.all([
    dashboardStats(new Date(), scopedStaff),
    listStaff({ activeOnly: true }),
    recentStats(new Date(), scopedStaff),
  ]);
  const shortcuts = ADMIN_NAV.filter((item) => item.id !== "dashboard" && canAccess(session, item.id));
  const staffOptions = staff
    .filter((member) => !scopedStaff || member.id === scopedStaff)
    .map((member) => ({
      id: member.id,
      name: staffDisplayName(member),
    }));
  const channels = notificationStatus();
  const money = (value: number) => `${new Intl.NumberFormat("fr-FR").format(value)} EGP`;

  return (
    <div>
      <header>
        <p className="text-gradient text-[11px] font-semibold tracking-[0.28em] uppercase">
          Tableau de bord
        </p>
        <h1 className="font-display mt-2 text-3xl text-ink sm:text-4xl">
          {formatDateKey(todayKey(), { withYear: true })}
        </h1>
      </header>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Rendez-vous aujourd'hui"
          value={String(stats.todayCount)}
          hint={stats.pendingCount ? `${stats.pendingCount} en attente` : "Tous confirmés"}
        />
        <StatCard label="Rendez-vous demain" value={String(stats.tomorrowCount)} />
        <StatCard
          label="Chiffre estimé du jour"
          value={money(stats.todayRevenue)}
          hint={`${money(stats.weekRevenue)} sur 7 jours`}
        />
        <StatCard label="Taux d'occupation" value={`${stats.occupancy} %`} hint="Sur la journée" />
        <StatCard label="Clientes enregistrées" value={String(stats.customerCount)} />
        {canAccess(session, "parametres") ? (
        <StatCard
          label="Notifs équipe"
          value={channels.ntfy || channels.telegram ? "Actives" : "À activer"}
              hint={
            channels.ntfy
              ? "Après attribution dans l'admin"
              : "Voir Paramètres"
          }
        />
        ) : null}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card title={`${recent.days} derniers jours`}>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Rendez-vous" value={String(recent.bookings)} hint={`${recent.cancelled} annulés (${recent.cancelRate} %)`} />
            <StatCard label="Chiffre estimé" value={money(recent.revenue)} />
            <StatCard label="Réservés en ligne" value={`${recent.onlineShare} %`} hint="Le reste via l'admin" />
            {scopedStaff ? null : (
              <StatCard label="Nouvelles clientes" value={String(recent.newCustomers)} />
            )}
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-[10px] tracking-[0.2em] text-rose uppercase">Prestations les plus réservées</h3>
              {recent.topServices.length ? (
                <ol className="mt-3 space-y-2 text-sm">
                  {recent.topServices.map((item, index) => (
                    <li key={item.name} className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
                      <span className="text-ink">{index + 1}. {item.name}</span>
                      <span className="shrink-0 text-ink-soft">{item.count}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-sm text-ink-soft">Pas encore de rendez-vous sur la période.</p>
              )}
            </div>
            {scopedStaff ? null : (
              <div>
                <h3 className="text-[10px] tracking-[0.2em] text-rose uppercase">Rendez-vous par personne</h3>
                {recent.perStaff.length ? (
                  <ul className="mt-3 space-y-2 text-sm">
                    {recent.perStaff.map((item) => (
                      <li key={item.name} className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
                        <span className="text-ink">{item.name}</span>
                        <span className="shrink-0 text-ink-soft">{item.count}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-ink-soft">Pas encore de rendez-vous sur la période.</p>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card title="Raccourcis">
          <nav className="grid gap-2" aria-label="Raccourcis de l'administration">
            {shortcuts.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center justify-between rounded-xl border border-line bg-white/70 px-4 py-3 text-sm text-ink transition-colors hover:border-terracotta/50 hover:bg-blush/20"
              >
                {item.label}
                <span aria-hidden="true" className="text-ink-soft">→</span>
              </Link>
            ))}
          </nav>
        </Card>
      </div>

      <div className="mt-8">
        <Card
          title="Prochains rendez-vous"
          action={
            canAccess(session, "calendrier") ? (
            <Link
              href="/admin/calendrier"
              className="nav-link text-[10px] tracking-[0.18em] text-ink-soft uppercase hover:text-ink"
            >
              Voir le calendrier
            </Link>
            ) : undefined
          }
        >
          {stats.upcoming.length ? (
            <div className="space-y-3">
              {stats.upcoming.map((entry) => (
                <AppointmentCard
                  key={entry.appointment.id}
                  appointment={toAppointmentView(entry)}
                  staff={staffOptions}
                />
              ))}
            </div>
          ) : (
            <EmptyState>Aucun rendez-vous à venir pour le moment.</EmptyState>
          )}
        </Card>
      </div>
    </div>
  );
}
