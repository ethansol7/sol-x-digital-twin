import { Suspense, lazy, useCallback, useMemo, useState } from 'react'
import './App.css'
import { ControlPanel } from './components/ControlPanel'
import { DeveloperPanel } from './components/DeveloperPanel'
import { LandingScreen } from './components/LandingScreen'
import { ModuleStackRail } from './components/ModuleStackRail'
import { StatusBar } from './components/StatusBar'
import { getModuleDefinition } from './config/moduleRegistry'
import { useBleLamp } from './hooks/useBleLamp'
import type { SolCommand, SolLampPayload, SolModule, SolPowerStatus } from './types/solx'
import {
  createDefaultModules,
  createExamplePayload,
  createSimulatedModule,
  parseLampMessage,
  stringifyLampPayload,
} from './utils/lampMessages'

type AppMode = 'simulation' | 'bluetooth'
type AppScreen = 'landing' | 'main'

const LampScene = lazy(() => import('./components/LampScene').then((module) => ({ default: module.LampScene })))

function App() {
  const [screen, setScreen] = useState<AppScreen>('landing')
  const [mode, setMode] = useState<AppMode>('simulation')
  const [modules, setModules] = useState<SolModule[]>(() => createDefaultModules())
  const [powerStatus, setPowerStatus] = useState<SolPowerStatus | undefined>({
    source: 'battery',
    batteryLevel: 86,
    charging: false,
  })
  const [selectedModuleId, setSelectedModuleId] = useState('base')
  const [lastRawJson, setLastRawJson] = useState<string>()
  const [isDeveloperOpen, setIsDeveloperOpen] = useState(false)
  const [idleRotation, setIdleRotation] = useState(true)
  const [simulationCounter, setSimulationCounter] = useState(1)
  const [localLogs, setLocalLogs] = useState<string[]>([])

  const addLocalLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })

    setLocalLogs((current) => [`${timestamp} ${message}`, ...current].slice(0, 50))
  }, [])

  const applyLampPayload = useCallback((payload: SolLampPayload, rawMessage?: string) => {
    setModules((currentModules) => {
      const namesById = new Map(currentModules.map((module) => [module.id, module.name]))
      return payload.modules.map((module) => ({
        ...module,
        name: module.name ?? namesById.get(module.id),
      }))
    })
    setPowerStatus(payload.power)
    setLastRawJson(rawMessage ?? stringifyLampPayload(payload))
  }, [])

  const ble = useBleLamp({
    onPayload: applyLampPayload,
  })

  const effectiveSelectedModuleId = modules.some((module) => module.id === selectedModuleId)
    ? selectedModuleId
    : modules[0]?.id

  const selectedModule = useMemo(
    () => modules.find((module) => module.id === effectiveSelectedModuleId) ?? modules[0],
    [modules, effectiveSelectedModuleId],
  )

  const derivedRawJson = useMemo(
    () =>
      stringifyLampPayload({
        modules,
        power: powerStatus,
      }),
    [modules, powerStatus],
  )

  const rawJson = lastRawJson ?? derivedRawJson

  const logs = useMemo(() => [...localLogs, ...ble.logs], [ble.logs, localLogs])

  const sendCommand = useCallback(
    async (command: SolCommand) => {
      setLastRawJson(undefined)

      if (mode === 'bluetooth') {
        await ble.sendCommand(command)
      } else {
        addLocalLog(`SIM TX ${JSON.stringify(command)}`)
      }
    },
    [addLocalLog, ble, mode],
  )

  const updateModule = useCallback((moduleId: string, updater: (module: SolModule) => SolModule) => {
    setModules((currentModules) =>
      currentModules.map((module) => (module.id === moduleId ? updater(module) : module)),
    )
    setLastRawJson(undefined)
  }, [])

  const handlePowerChange = useCallback(
    (moduleId: string, isOn: boolean) => {
      updateModule(moduleId, (module) => ({
        ...module,
        state: isOn ? 'on' : 'off',
        brightness: isOn && module.brightness === 0 ? getModuleDefinition(module.type).defaultBrightness : module.brightness,
      }))
      void sendCommand({ target: moduleId, command: 'power', value: isOn })
    },
    [sendCommand, updateModule],
  )

  const handleBrightnessChange = useCallback(
    (moduleId: string, brightness: number) => {
      updateModule(moduleId, (module) => ({
        ...module,
        brightness,
        state: brightness > 0 ? 'on' : 'off',
      }))
      void sendCommand({ target: moduleId, command: 'setBrightness', value: brightness })
    },
    [sendCommand, updateModule],
  )

  const handleColorChange = useCallback(
    (moduleId: string, color: string) => {
      updateModule(moduleId, (module) => ({
        ...module,
        color,
      }))
      void sendCommand({ target: moduleId, command: 'setColor', value: color })
    },
    [sendCommand, updateModule],
  )

  const handleRename = useCallback(
    (moduleId: string, name: string) => {
      updateModule(moduleId, (module) => ({
        ...module,
        name,
      }))
      void sendCommand({ target: moduleId, command: 'rename', value: name })
    },
    [sendCommand, updateModule],
  )

  const handleAddSimulatedModule = useCallback(
    (type: string) => {
      setMode('simulation')
      setScreen('main')
      setModules((currentModules) => {
        if (type === 'SOLX_BASE') {
          setSelectedModuleId('base')
          return createDefaultModules()
        }

        const nextCounter = simulationCounter + 1
        const baseModules = currentModules.some((module) => module.type === 'SOLX_BASE')
          ? currentModules
          : createDefaultModules()
        const nextModule = createSimulatedModule(type, simulationCounter)
        setSimulationCounter(nextCounter)
        setSelectedModuleId(nextModule.id)
        addLocalLog(`SIM added ${type}`)
        return [...baseModules, nextModule]
      })
      setLastRawJson(undefined)
    },
    [addLocalLog, simulationCounter],
  )

  const handleResetSimulation = useCallback(() => {
    setMode('simulation')
    setScreen('main')
    setModules(createDefaultModules())
    setPowerStatus({
      source: 'battery',
      batteryLevel: 86,
      charging: false,
    })
    setSelectedModuleId('base')
    setSimulationCounter(1)
    setLastRawJson(undefined)
    addLocalLog('SIM reset to base')
  }, [addLocalLog])

  const handleRemoveTopModule = useCallback(() => {
    setModules((currentModules) => {
      if (currentModules.length <= 1) {
        return currentModules
      }

      const nextModules = currentModules.slice(0, -1)
      setSelectedModuleId(nextModules.at(-1)?.id ?? 'base')
      addLocalLog('SIM removed top module')
      return nextModules
    })
    setLastRawJson(undefined)
  }, [addLocalLog])

  const handleRefresh = useCallback(() => {
    if (mode === 'bluetooth') {
      void ble.refreshStructure()
      void ble.sendCommand({ target: 'base', command: 'refresh' })
    } else {
      addLocalLog('SIM structure refreshed')
      setLastRawJson(undefined)
    }
  }, [addLocalLog, ble, mode])

  const handleApplyRawJson = useCallback(
    (rawMessage: string) => {
      const payload = parseLampMessage(rawMessage)

      if (!payload) {
        addLocalLog('JSON apply failed')
        return false
      }

      setMode('simulation')
      setScreen('main')
      applyLampPayload(payload, rawMessage)
      setSelectedModuleId(payload.modules[0]?.id ?? 'base')
      addLocalLog('JSON applied to digital twin')
      return true
    },
    [addLocalLog, applyLampPayload],
  )

  const handleLoadExample = useCallback(() => {
    const payload = createExamplePayload()
    setMode('simulation')
    setScreen('main')
    applyLampPayload(payload, stringifyLampPayload(payload))
    setSelectedModuleId(payload.modules[0]?.id ?? 'base')
    addLocalLog('SIM loaded example stack')
  }, [addLocalLog, applyLampPayload])

  const handleStartSimulation = useCallback(() => {
    handleResetSimulation()
    handleLoadExample()
  }, [handleLoadExample, handleResetSimulation])

  const handleConnect = useCallback(() => {
    setMode('bluetooth')
    setScreen('main')
    void ble.connect()
  }, [ble])

  if (screen === 'landing') {
    return (
      <LandingScreen
        connectionState={ble.connectionState}
        isBluetoothSupported={ble.isBluetoothSupported}
        onConnect={handleConnect}
        onSimulation={handleStartSimulation}
      />
    )
  }

  return (
    <main className="app-shell">
      <StatusBar
        mode={mode}
        connectionState={ble.connectionState}
        deviceName={ble.deviceName}
        powerStatus={powerStatus}
        idleRotation={idleRotation}
        onRefresh={handleRefresh}
        onToggleIdleRotation={() => setIdleRotation((current) => !current)}
      />

      <section className="workspace">
        <ModuleStackRail modules={modules} selectedModuleId={selectedModule?.id} onSelectModule={setSelectedModuleId} />
        <Suspense fallback={<section className="scene-shell scene-loading">Loading digital twin</section>}>
          <LampScene
            modules={modules}
            selectedModuleId={selectedModule?.id}
            idleRotation={idleRotation}
            onSelectModule={setSelectedModuleId}
          />
        </Suspense>
        <ControlPanel
          module={selectedModule}
          onPowerChange={handlePowerChange}
          onBrightnessChange={handleBrightnessChange}
          onColorChange={handleColorChange}
          onRename={handleRename}
        />
      </section>

      <DeveloperPanel
        isOpen={isDeveloperOpen}
        rawJson={rawJson}
        logs={logs}
        canSimulate={mode === 'simulation'}
        onToggle={() => setIsDeveloperOpen((current) => !current)}
        onAddSimulatedModule={handleAddSimulatedModule}
        onResetSimulation={handleResetSimulation}
        onRemoveTopModule={handleRemoveTopModule}
        onApplyRawJson={handleApplyRawJson}
      />
    </main>
  )
}

export default App
