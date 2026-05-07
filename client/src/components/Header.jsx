import { useEffect, useRef, useState } from "react";
import { Bell, FileText } from "lucide-react";
import NotificationPanel from "./NotificationPanel";

function Header({
  notifications,
  unreadCount,
  notificationsError,
  onMarkRead,
  onMarkAllRead,
  onRefreshNotifications,
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-blue-100 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-lg bg-blue-600 text-white shadow-sm">
            <FileText size={24} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-600">
              DOCUMENT DASHBOARD
            </p>
            <h1 className="text-xl font-bold text-[#111827] sm:text-2xl">
              Document Management
            </h1>
          </div>
        </div>

        <div className="relative" ref={panelRef}>
          <button
            type="button"
            onClick={() => {
              setOpen((value) => !value);
              onRefreshNotifications();
            }}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg border border-blue-100 bg-white text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-label="Open notifications"
          >
            <Bell size={21} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-2 -top-2 grid min-h-6 min-w-6 place-items-center rounded-full bg-blue-600 px-1.5 text-xs font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {open && (
            <NotificationPanel
              notifications={notifications}
              error={notificationsError}
              onMarkRead={onMarkRead}
              onMarkAllRead={onMarkAllRead}
            />
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
