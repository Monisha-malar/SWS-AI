import { CheckCheck } from "lucide-react";

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function NotificationPanel({ notifications, error, onMarkRead, onMarkAllRead }) {
  const hasUnread = notifications.some((notification) => !notification.read);

  return (
    <section className="absolute right-0 mt-3 w-[min(92vw,420px)] overflow-hidden rounded-lg border border-blue-100 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-blue-50 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-[#111827]">
            Notifications
          </h2>
          <p className="text-xs text-[#6b7280]">Persistent backend alerts</p>
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          disabled={!hasUnread}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          <CheckCheck size={14} aria-hidden="true" />
          Read all
        </button>
      </div>

      {error && (
        <div className="border-b border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="max-h-[420px] overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-[#6b7280]">
            No notifications yet.
          </div>
        ) : (
          notifications.map((notification) => (
            <article
              key={notification.id}
              className={`border-b border-blue-50 px-4 py-3 last:border-b-0 ${
                notification.read ? "bg-white" : "bg-blue-50"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#111827]">
                    {notification.message}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6b7280]">
                    <span className="rounded-full bg-green-100 px-2 py-0.5 font-semibold uppercase tracking-[0.08em] text-green-700">
                      {notification.type}
                    </span>
                    <span>{formatDate(notification.timestamp)}</span>
                    <span>{notification.read ? "Read" : "Unread"}</span>
                  </div>
                </div>

                {!notification.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(notification.id)}
                    className="shrink-0 rounded-md border border-blue-200 px-2.5 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-blue-700 transition hover:bg-blue-100"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

export default NotificationPanel;
