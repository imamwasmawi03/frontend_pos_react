declare module "react-light-notifications" {
  import type { ComponentType, ReactNode } from "react";

  export interface NotificationOptions {
    title?: ReactNode;
    message: ReactNode;
    showCloseButton?: boolean;
    timeOut?: number;
    priority?: boolean;
    onClick?: () => void;
    bgColor?: string;
    iconClassName?: string;
  }

  export interface NotificationManagerApi {
    info(options: NotificationOptions | string): void;
    success(options: NotificationOptions | string): void;
    warning(options: NotificationOptions | string): void;
    error(options: NotificationOptions | string): void;
    custom(options: NotificationOptions | string): void;
    remove(notification: { id: string }): void;
    addChangeListener(callback: (queue: unknown[]) => void): void;
    removeChangeListener(callback: (queue: unknown[]) => void): void;
  }

  export const NotificationManager: NotificationManagerApi;
  export const NotificationContainer: ComponentType<{
    enterTimeout?: number;
    leaveTimeout?: number;
  }>;
  export const Notifications: ComponentType<Record<string, unknown>>;
  export const NotificationTypes: Record<string, string>;

  const NotificationsDefault: ComponentType<Record<string, unknown>>;
  export default NotificationsDefault;
}
