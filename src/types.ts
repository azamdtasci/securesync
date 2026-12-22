/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DeviceStatus = "ARMED" | "DISARMED" | "TRIGGERED";

export interface SecurityDevice {
  id: string;
  name: string;
  type: "backpack" | "luggage" | "bicycle" | "vault" | "other";
  status: DeviceStatus;
  battery: number; // Percentage
  signal: "EXCELLENT" | "GOOD" | "POOR" | "DISCONNECTED";
  sensitivity: number; // 1 to 100 threshold
  lastActive: string;
  location: {
    lat: number;
    lng: number;
    name: string;
  };
  securityPin: string; // 4-digit arm/disarm code
  isSilentMode: boolean;
  smsNotifications: boolean;
}

export interface AlertLog {
  id: string;
  deviceId: string;
  deviceName: string;
  timestamp: string;
  vibrationLevel: number; // 0-100%
  status: "CRITICAL" | "WARNING" | "SYSTEM";
  message: string;
  resolved: boolean;
  resolvedAt?: string;
}

export interface VibrationReading {
  time: string;
  value: number;
  threshold: number;
}
