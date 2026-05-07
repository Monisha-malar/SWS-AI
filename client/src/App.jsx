import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import Header from "./components/Header";
import UploadBox from "./components/UploadBox";
import Chatbot from "./components/Chatbot";
import DocumentTable from "./components/DocumentTable";

const API_URL = "http://localhost:5000";

function App() {
  const [documentsRefreshKey, setDocumentsRefreshKey] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notificationsError, setNotificationsError] = useState("");

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/notifications`);
      setNotifications(response.data);
      setNotificationsError("");
    } catch {
      setNotificationsError(
        "Notifications are unavailable. Please check that the backend is running."
      );
    }
  }, []);

  useEffect(() => {
    fetchNotifications();

    const socket = io(API_URL, {
      transports: ["websocket", "polling"],
    });

    socket.on("new-notification", (notification) => {
      setNotifications((current) => [notification, ...current]);
    });

    return () => socket.disconnect();
  }, [fetchNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications]
  );

  const refreshDocuments = () => {
    setDocumentsRefreshKey((key) => key + 1);
  };

  const markNotificationRead = async (id) => {
    try {
      const response = await axios.patch(
        `${API_URL}/api/notifications/${id}/read`
      );
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === id ? response.data : notification
        )
      );
    } catch {
      setNotificationsError("Could not mark that notification as read.");
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await axios.patch(`${API_URL}/api/notifications/read-all`);
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, read: true }))
      );
    } catch {
      setNotificationsError("Could not mark notifications as read.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f7ff] text-[#111827]">
      <Header
        notifications={notifications}
        unreadCount={unreadCount}
        notificationsError={notificationsError}
        onMarkRead={markNotificationRead}
        onMarkAllRead={markAllNotificationsRead}
        onRefreshNotifications={fetchNotifications}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <UploadBox apiUrl={API_URL} onUploadSuccess={refreshDocuments} />
        <Chatbot apiUrl={API_URL} />
        <DocumentTable apiUrl={API_URL} refreshKey={documentsRefreshKey} />
      </main>
    </div>
  );
}

export default App;
