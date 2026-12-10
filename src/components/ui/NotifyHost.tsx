import { useEffect, useState, type ReactNode } from "react";
import { NotificationManager } from "react-light-notifications";

type NotificationType = "info" | "success" | "warning" | "error" | "custom";

interface ManagerNotification {
  id: string;
  type: NotificationType;
  title?: ReactNode;
  message?: ReactNode;
  showCloseButton?: boolean;
  timeOut?: number;
  bgColor?: string;
  iconClassName?: string;
  onClick?: () => void;
}

function Toast({ item }: { item: ManagerNotification }) {
  const timeOut = item.timeOut ?? 5000;

  useEffect(() => {
    if (!timeOut) return;

    const timer = window.setTimeout(
      () => NotificationManager.remove(item),
      timeOut,
    );
    return () => window.clearTimeout(timer);
  }, [item, timeOut]);

  const handleClick = () => {
    item.onClick?.();
    NotificationManager.remove(item);
  };

  const style =
    item.type === "custom" && item.bgColor
      ? { backgroundColor: item.bgColor }
      : undefined;

  return (
    <div
      className={`notification notification-${item.type} ${
        item.iconClassName ?? ""
      }`}
      style={style}
    >
      {item.showCloseButton !== false && (
        <span
          className="close-button"
          onClick={() => NotificationManager.remove(item)}
        >
          <i className="close-icon" />
        </span>
      )}
      <div onClick={handleClick}>
        {item.title ? <h4 className="title">{item.title}</h4> : null}
        <div className="notification-message" role="alert">
          <div className="message">{item.message}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * Host notifikasi `react-light-notifications`.
 *
 * Container bawaan library memakai `ReactDOM.findDOMNode` yang sudah dihapus
 * di React 19. Host ini memakai `NotificationManager` dan stylesheet library
 * yang sama, tetapi merender toast dengan komponen React modern.
 */
export function NotifyHost() {
  const [items, setItems] = useState<ManagerNotification[]>([]);

  useEffect(() => {
    const handleChange = (queue: unknown[]) =>
      setItems([...(queue as ManagerNotification[])]);

    NotificationManager.addChangeListener(handleChange);
    return () => NotificationManager.removeChangeListener(handleChange);
  }, []);

  return (
    <div
      className={`notification-container ${
        items.length === 0 ? "notification-container-empty" : ""
      }`}
      aria-live="polite"
      aria-atomic="false"
    >
      {items.map((item) => (
        <Toast key={item.id} item={item} />
      ))}
    </div>
  );
}
