export {}

declare global {
  type BluetoothServiceUUID = string | number
  type BluetoothCharacteristicUUID = string | number

  interface BluetoothLEScanFilter {
    name?: string
    namePrefix?: string
    services?: BluetoothServiceUUID[]
  }

  interface RequestDeviceOptions {
    filters?: BluetoothLEScanFilter[]
    optionalServices?: BluetoothServiceUUID[]
    acceptAllDevices?: boolean
  }

  interface Bluetooth {
    requestDevice(options: RequestDeviceOptions): Promise<BluetoothDevice>
  }

  interface BluetoothDevice extends EventTarget {
    readonly id: string
    readonly name?: string
    readonly gatt?: BluetoothRemoteGATTServer
  }

  interface BluetoothRemoteGATTServer {
    readonly connected: boolean
    readonly device: BluetoothDevice
    connect(): Promise<BluetoothRemoteGATTServer>
    disconnect(): void
    getPrimaryService(service: BluetoothServiceUUID): Promise<BluetoothRemoteGATTService>
  }

  interface BluetoothRemoteGATTService {
    readonly uuid: string
    getCharacteristic(characteristic: BluetoothCharacteristicUUID): Promise<BluetoothRemoteGATTCharacteristic>
  }

  interface BluetoothRemoteGATTCharacteristic extends EventTarget {
    readonly uuid: string
    readonly value?: DataView
    readValue(): Promise<DataView>
    writeValue(value: BufferSource): Promise<void>
    writeValueWithoutResponse?: (value: BufferSource) => Promise<void>
    startNotifications(): Promise<BluetoothRemoteGATTCharacteristic>
    stopNotifications(): Promise<BluetoothRemoteGATTCharacteristic>
  }

  interface Navigator {
    readonly bluetooth?: Bluetooth
  }
}
