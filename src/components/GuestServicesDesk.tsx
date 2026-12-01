import { useMemo } from "react";
import { useHotel, useNow } from "@/lib/hotel-store";
import { Card, Button } from "@/components/ui-kit";
import { Icon } from "@/components/Icon";
import { lateBy, orderText, slaFor, type GuestOrder } from "@/lib/guest-services";
import { cn } from "@/lib/utils";

const clock = (ms?: number) => (ms ? new Date(ms).toTimeString().slice(0, 5) : "");

/** Manager: guest SOS from the room page, and any guest request running late. */
export function ManagerGuestAlerts() {
  const { smart, staffById, advanceOrder } = useHotel();
  const now = useNow(20_000);
  const sos = smart.orders.filter((o) => o.category === "sos" && o.status !== "delivered");
  const late = smart.orders
    .filter((o) => o.category !== "sos" && lateBy(o, now) > 0)
    .sort((a, b) => a.sentAt - b.sentAt);
  if (!sos.length && !late.length) return null;
  return (
    <div className="mb-5 space-y-3">
      {sos.map((o) => (
        <Card key={o.id} className="flex flex-wrap items-center gap-4 border border-error/40 bg-error/5 p-4">
          <span className="grid size-11 place-items-center rounded-full bg-error text-on-primary">
            <Icon name="emergency_home" size={22} filled />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-title text-error">Guest emergency · Room {o.roomNumber}</p>
            <p className="text-body text-on-surface-variant">
              Sent from the room page at {clock(o.sentAt)}
              {o.status === "on_the_way" ? ` · security on the way since ${clock(o.onWayAt)}` : ""}
            </p>
          </div>
          {o.status === "sent" ? (
            <Button variant="danger" icon="local_police" onClick={() => advanceOrder(o.id, "on_the_way")}>
              Send security
            </Button>
          ) : (
            <Button variant="success" icon="task_alt" onClick={() => advanceOrder(o.id, "delivered")}>
              Resolved
            </Button>
          )}
        </Card>
      ))}
      {late.length > 0 && (
        <Card className="border border-warning/40 p-4">
          <div className="flex items-center gap-2">
            <Icon name="timer" size={20} className="text-warning" filled />
            <p className="text-title text-on-surface">
              {late.length} guest {late.length === 1 ? "request is" : "requests are"} late
            </p>
          </div>
          <ul className="mt-3 divide-y divide-outline-variant/50">
            {late.map((o) => (
              <LateRow key={o.id} o={o} now={now} who={o.staffId ? (staffById(o.staffId)?.name ?? "Housekeeping") : "Reception"} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function LateRow({ o, now, who }: { o: GuestOrder; now: number; who: string }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <span className="text-title w-24 shrink-0 text-on-surface">Room {o.roomNumber}</span>
      <span className="text-body min-w-0 flex-1 truncate text-on-surface">{orderText(o)}</span>
      <span className="text-label text-on-surface-variant">
        {who} · {o.status === "on_the_way" ? "on the way" : "not picked up"}
      </span>
      <span className="text-label rounded-full bg-warning/10 px-2.5 py-0.5 font-semibold text-warning">
        {lateBy(o, now)} min over {slaFor(o)} min
      </span>
    </li>
  );
}

/** Reception: front-desk asks from the room page, and every room's extras for check-out. */
export function ReceptionGuestDesk() {
  const { smart, rooms, advanceOrder } = useHotel();
  const now = useNow(20_000);
  const asks = smart.orders.filter((o) => o.dept === "front_office" && o.status !== "delivered");
  const bills = useMemo(
    () =>
      Object.entries(smart.folio)
        .filter(([, lines]) => lines.length)
        .map(([roomId, lines]) => ({
          room: rooms.find((r) => r.id === roomId),
          lines,
          total: lines.reduce((n, l) => n + l.amount, 0),
        }))
        .filter((b) => b.room)
        .sort((a, b) => a.room!.number.localeCompare(b.room!.number)),
    [smart.folio, rooms],
  );
  return (
    <div className="mb-5 grid gap-4 lg:grid-cols-2">
      <Card className="p-4">
        <div className="flex items-center gap-2">
          <Icon name="qr_code_2" size={20} className="text-primary" />
          <p className="text-title text-on-surface">Front desk requests</p>
          <span className="text-label-sm ms-auto text-on-surface-subtle">From the in-room QR page</span>
        </div>
        {asks.length === 0 ? (
          <p className="text-body mt-3 text-on-surface-subtle">No open requests.</p>
        ) : (
          <ul className="mt-3 divide-y divide-outline-variant/50">
            {asks.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="text-title w-24 shrink-0 text-on-surface">Room {o.roomNumber}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-body truncate text-on-surface">{orderText(o)}</p>
                  <p className="text-label-sm text-on-surface-subtle">
                    {clock(o.sentAt)}
                    {o.note ? ` · “${o.note}”` : ""}
                    {o.charge ? ` · QAR ${o.charge} on delivery` : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "text-label-sm rounded-full px-2 py-0.5 font-semibold",
                    lateBy(o, now) ? "bg-warning/10 text-warning" : "bg-primary-container text-primary",
                  )}
                >
                  {lateBy(o, now) ? "Late" : "New"}
                </span>
                <Button variant="primary" icon="task_alt" onClick={() => advanceOrder(o.id, "delivered")}>
                  Done
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2">
          <Icon name="receipt_long" size={20} className="text-primary" />
          <p className="text-title text-on-surface">Extras on room bills</p>
          <span className="text-label-sm ms-auto text-on-surface-subtle">Charged at check-out</span>
        </div>
        {bills.length === 0 ? (
          <p className="text-body mt-3 text-on-surface-subtle">No extras yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {bills.map((b) => (
              <li key={b.room!.id} className="rounded-2xl bg-surface-container-low p-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-title text-on-surface">Room {b.room!.number}</span>
                  <span className="text-title font-semibold text-on-surface">QAR {b.total}</span>
                </div>
                <ul className="mt-1.5 space-y-0.5">
                  {b.lines.map((l, i) => (
                    <li key={`${l.orderId}-${i}`} className="text-body flex justify-between text-on-surface-variant">
                      <span>
                        {l.qty} × {l.label} <span className="text-label-sm text-on-surface-subtle">· {clock(l.at)}</span>
                      </span>
                      <span>QAR {l.amount}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
