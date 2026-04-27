import { useCallback, useEffect, useRef, useState } from 'react'
import { BLE_CONFIG } from '../config/bluetooth'
import type { SolCommand, SolLampPayload } from '../types/solx'
import { parseLampMessage } from '../utils/lampMessages'

export type BluetoothConnectionState =
  | 'idle'
  | 'scanning'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'unsupported'
  | 'error'

interface UseBleLampOptions {
  onPayload: (payload: SolLampPayload, rawMessage: string) => void
}

export function useBleLamp({ onPayload }: UseBleLampOptions) {
  const [connectionState, setConnectionState] = useState<BluetoothConnectionState>('idle')
  const [deviceName, setDeviceName] = useState<string>()
  const [logs, setLogs] = useState<string[]>([])
  const deviceRef = useRef<BluetoothDevice | null>(null)
  const serverRef = useRef<BluetoothRemoteGATTServer | null>(null)
  const notifyCharacteristicRef = useRef<BluetoothRemoteGATTCharacteristic | null>(null)
  const commandCharacteristicRef = useRef<BluetoothRemoteGATTCharacteristic | null>(null)
  const decoderRef = useRef(new TextDecoder())
  const encoderRef = useRef(new TextEncoder())

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })

    setLogs((current) => [`${timestamp} ${message}`, ...current].slice(0, 80))
  }, [])

  const handleIncomingValue = useCallback(
    (value: DataView) => {
      const rawMessage = decoderRef.current.decode(value.buffer).trim()

      if (!rawMessage) {
        return
      }

      addLog(`RX ${rawMessage}`)

      const parsed = parseLampMessage(rawMessage)

      if (parsed) {
        onPayload(parsed, rawMessage)
      } else {
        addLog('RX ignored: message was not valid SOL X JSON')
      }
    },
    [addLog, onPayload],
  )

  const handleCharacteristicValue = useCallback(
    (event: Event) => {
      const characteristic = event.target as BluetoothRemoteGATTCharacteristic

      if (characteristic.value) {
        handleIncomingValue(characteristic.value)
      }
    },
    [handleIncomingValue],
  )

  const handleDisconnected = useCallback(() => {
    setConnectionState('disconnected')
    addLog('Device disconnected')
  }, [addLog])

  const connect = useCallback(async () => {
    if (!navigator.bluetooth) {
      setConnectionState('unsupported')
      addLog('Web Bluetooth is not available in this browser')
      return false
    }

    try {
      setConnectionState('scanning')
      addLog('Scanning for SOL X base')

      const device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: BLE_CONFIG.deviceNamePrefix }],
        optionalServices: [BLE_CONFIG.serviceUuid],
      })

      deviceRef.current = device
      setDeviceName(device.name ?? 'SOL X')
      device.addEventListener('gattserverdisconnected', handleDisconnected)
      setConnectionState('connecting')
      addLog(`Connecting to ${device.name ?? device.id}`)

      const server = await device.gatt?.connect()

      if (!server) {
        throw new Error('Device did not expose a GATT server')
      }

      serverRef.current = server
      const service = await server.getPrimaryService(BLE_CONFIG.serviceUuid)
      const notifyCharacteristic = await service.getCharacteristic(BLE_CONFIG.moduleNotifyCharacteristicUuid)
      const commandCharacteristic = await service.getCharacteristic(BLE_CONFIG.commandWriteCharacteristicUuid)

      notifyCharacteristicRef.current = notifyCharacteristic
      commandCharacteristicRef.current = commandCharacteristic

      notifyCharacteristic.addEventListener('characteristicvaluechanged', handleCharacteristicValue)
      await notifyCharacteristic.startNotifications()
      addLog('Notifications enabled')

      try {
        const initialValue = await notifyCharacteristic.readValue()
        handleIncomingValue(initialValue)
      } catch {
        addLog('Initial module read skipped')
      }

      setConnectionState('connected')
      return true
    } catch (error) {
      setConnectionState('error')
      addLog(error instanceof Error ? `Connection failed: ${error.message}` : 'Connection failed')
      return false
    }
  }, [addLog, handleCharacteristicValue, handleDisconnected, handleIncomingValue])

  const disconnect = useCallback(() => {
    notifyCharacteristicRef.current?.removeEventListener('characteristicvaluechanged', handleCharacteristicValue)
    deviceRef.current?.removeEventListener('gattserverdisconnected', handleDisconnected)
    serverRef.current?.disconnect()
    commandCharacteristicRef.current = null
    notifyCharacteristicRef.current = null
    serverRef.current = null
    setConnectionState('disconnected')
    addLog('Disconnected from SOL X')
  }, [addLog, handleCharacteristicValue, handleDisconnected])

  const refreshStructure = useCallback(async () => {
    const notifyCharacteristic = notifyCharacteristicRef.current

    if (!notifyCharacteristic) {
      addLog('Refresh skipped: no notify characteristic')
      return
    }

    try {
      const value = await notifyCharacteristic.readValue()
      handleIncomingValue(value)
      addLog('Structure refreshed')
    } catch (error) {
      addLog(error instanceof Error ? `Refresh failed: ${error.message}` : 'Refresh failed')
    }
  }, [addLog, handleIncomingValue])

  const sendCommand = useCallback(
    async (command: SolCommand) => {
      const commandCharacteristic = commandCharacteristicRef.current

      if (!commandCharacteristic) {
        addLog(`TX skipped: ${JSON.stringify(command)}`)
        return false
      }

      const payload = encoderRef.current.encode(`${JSON.stringify(command)}\n`)

      try {
        if (commandCharacteristic.writeValueWithoutResponse) {
          await commandCharacteristic.writeValueWithoutResponse(payload)
        } else {
          await commandCharacteristic.writeValue(payload)
        }

        addLog(`TX ${JSON.stringify(command)}`)
        return true
      } catch (error) {
        addLog(error instanceof Error ? `TX failed: ${error.message}` : 'TX failed')
        return false
      }
    },
    [addLog],
  )

  useEffect(
    () => () => {
      notifyCharacteristicRef.current?.removeEventListener('characteristicvaluechanged', handleCharacteristicValue)
      deviceRef.current?.removeEventListener('gattserverdisconnected', handleDisconnected)
      serverRef.current?.disconnect()
    },
    [handleCharacteristicValue, handleDisconnected],
  )

  return {
    connectionState,
    deviceName,
    logs,
    isBluetoothSupported: Boolean(navigator.bluetooth),
    connect,
    disconnect,
    refreshStructure,
    sendCommand,
  }
}
