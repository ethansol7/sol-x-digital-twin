export const BLE_CONFIG = {
  deviceNamePrefix: 'SOL X',
  serviceUuid: '6f6c7853-0001-4f4c-5820-000000000001',
  moduleNotifyCharacteristicUuid: '6f6c7853-0002-4f4c-5820-000000000001',
  commandWriteCharacteristicUuid: '6f6c7853-0003-4f4c-5820-000000000001',
} as const

export const BLE_NOTES = [
  'Replace these placeholder UUIDs with the ESP32 firmware service and characteristic UUIDs.',
  'The notify characteristic should emit UTF-8 JSON for the complete module stack.',
  'The write characteristic should accept UTF-8 JSON commands terminated by a newline.',
]
