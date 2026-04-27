import { Suspense, lazy, useCallback, useMemo, useState } from 'react'
import './App.css'
import { BaseRegistrationModal } from './components/BaseRegistrationModal'
import { ControlPanel } from './components/ControlPanel'
import { DeveloperPanel, type SimulatedModuleRequest } from './components/DeveloperPanel'
import { LandingScreen } from './components/LandingScreen'
import { ModuleStackRail } from './components/ModuleStackRail'
import { StatusBar } from './components/StatusBar'
import { getModuleDefinition, isBaseModule } from './config/moduleRegistry'
import { useBleLamp } from './hooks/useBleLamp'
import type { BaseProfile, SolColorId, SolCommand, SolLampPayload, SolModule, SolPowerStatus } from './types/solx'
import { clearBaseProfiles, loadBaseProfiles, saveBaseProfiles, setStoredModuleColor, upsertBaseProfile } from './utils/baseProfiles'
import {
  createDefaultModules,
  createExamplePayload,
  createSimulatedModule,
  parseLampMessage,
  stringifyLampPayload,
} from './utils/lampMessages'

type AppMode = 'simulation' | 'bluetooth'
type AppScreen = 'landing' | 'main'

interface PendingBaseRegistration {
  baseId: string
  suggestedName: string
  suggestedColor: SolColorId
}

const LampScene = lazy(() => import('./components/LampScene').then((module) => ({ default: module.LampScene })))

function App() {
  const [screen, setScreen] = useState<AppScreen>('landing')
  const [mode, setMode] = useState<AppMode>('simulation')
  const [baseProfiles, setBaseProfiles] = useState<BaseProfile[]>(() => loadBaseProfiles())
  const [activeBaseId, setActiveBaseId] = useState('base_001')
  const [pendingBaseRegistration, setPendingBaseRegistration] = useState<PendingBaseRegistration>()
  const [modules, setModules] = useState<SolModule[]>(() => createDefaultModules('base_001'))
  const [powerStatus, setPowerStatus] = useState<SolPowerStatus | undefined>({
    source: 'battery',
    batteryLevel: 86,
    charging: false,
  })
  const [selectedModuleId, setSelectedModuleId] = useState('base_001')
  const [lastRawJson, setLastRawJson] = useState<string>()
  const [isDeveloperOpen, setIsDeveloperOpen] = useState(false)
  const [idleRotation, setIdleRotation] = useState(true)
  const [simulationCounter, setSimulationCounter] = useState(4)
  const [localLogs, setLocalLogs] = useState<string[]>([])

  const addLocalLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })

    setLocalLogs((current) => [`${timestamp} ${message}`, ...current].slice(0, 50))
  }, [])

  const persistBaseProfiles = useCallback((updater: (profiles: BaseProfile[]) => BaseProfile[]) => {
    setBaseProfiles((currentProfiles) => {
      const nextProfiles = updater(currentProfiles)
      saveBaseProfiles(nextProfiles)
      return nextProfiles
    })
  }, [])

  const applyLampPayload = useCallback(
    (payload: SolLampPayload, rawMessage?: string) => {
      const baseModule = payload.modules.find(isBaseModule)
      const baseId = payload.baseId ?? baseModule?.id ?? activeBaseId
      const baseProfile = baseProfiles.find((profile) => profile.id === baseId)
      const nextModules = applyProfileToModules(payload.modules, baseId, baseProfile)

      setActiveBaseId(baseId)
      setModules((currentModules) => {
        const namesById = new Map(currentModules.map((module) => [module.id, module.name]))
        return nextModules.map((module) => ({
          ...module,
          name: module.name ?? namesById.get(module.id),
        }))
      })
      setPowerStatus(payload.power)
      setLastRawJson(rawMessage ?? stringifyLampPayload({ ...payload, baseId, modules: nextModules }))

      if (!baseProfile && baseModule) {
        setPendingBaseRegistration({
          baseId,
          suggestedName: baseModule.name ?? 'Prototype Base',
          suggestedColor: baseModule.color ?? 'translucent_white',
        })
      }
    },
    [activeBaseId, baseProfiles],
  )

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
        baseId: activeBaseId,
        modules,
        power: powerStatus,
      }),
    [activeBaseId, modules, powerStatus],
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
    (moduleId: string, color: SolColorId) => {
      const module = modules.find((candidate) => candidate.id === moduleId)
      const isBase = module ? isBaseModule(module) : false

      updateModule(moduleId, (currentModule) => ({
        ...currentModule,
        color,
      }))

      if (isBase) {
        persistBaseProfiles((profiles) => {
          const existingProfile = profiles.find((profile) => profile.id === moduleId)
          return upsertBaseProfile(profiles, {
            id: moduleId,
            name: existingProfile?.name ?? module?.name ?? 'Prototype Base',
            color,
            moduleColors: existingProfile?.moduleColors ?? {},
          })
        })
        void sendCommand({ target: moduleId, command: 'setBaseColor', value: color })
      } else if (activeBaseId) {
        persistBaseProfiles((profiles) => setStoredModuleColor(profiles, activeBaseId, moduleId, color))
        void sendCommand({ target: moduleId, command: 'setColor', value: color })
      }
    },
    [activeBaseId, modules, persistBaseProfiles, sendCommand, updateModule],
  )

  const handleRename = useCallback(
    (moduleId: string, name: string) => {
      const module = modules.find((candidate) => candidate.id === moduleId)

      updateModule(moduleId, (currentModule) => ({
        ...currentModule,
        name,
      }))

      if (module && isBaseModule(module)) {
        persistBaseProfiles((profiles) => {
          const existingProfile = profiles.find((profile) => profile.id === moduleId)
          return upsertBaseProfile(profiles, {
            id: moduleId,
            name: name.trim() || existingProfile?.name || 'Prototype Base',
            color: existingProfile?.color ?? module.color ?? 'translucent_white',
            moduleColors: existingProfile?.moduleColors ?? {},
          })
        })
      }

      void sendCommand({ target: moduleId, command: 'rename', value: name })
    },
    [modules, persistBaseProfiles, sendCommand, updateModule],
  )

  const handleAddSimulatedModule = useCallback(
    (request: SimulatedModuleRequest) => {
      setMode('simulation')
      setScreen('main')
      setModules((currentModules) => {
        const nextModule = createSimulatedModule(request.type, simulationCounter, {
          color: request.color,
          state: request.state,
          brightness: request.brightness,
        })

        setSimulationCounter((current) => current + 1)
        setSelectedModuleId(nextModule.id)
        addLocalLog(`SIM added ${request.type}`)

        if (isBaseModule(nextModule)) {
          setActiveBaseId(nextModule.id)
          setPendingBaseRegistration({
            baseId: nextModule.id,
            suggestedName: nextModule.name ?? 'Prototype Base',
            suggestedColor: nextModule.color ?? request.color,
          })
          return [nextModule]
        }

        const baseModules = currentModules.some(isBaseModule) ? currentModules : createDefaultModules(activeBaseId)
        return [...baseModules, nextModule]
      })
      setLastRawJson(undefined)
    },
    [activeBaseId, addLocalLog, simulationCounter],
  )

  const handleResetSimulation = useCallback(() => {
    setMode('simulation')
    setScreen('main')
    const baseProfile = baseProfiles.find((profile) => profile.id === activeBaseId)
    const baseModules = applyProfileToModules(createDefaultModules(activeBaseId), activeBaseId, baseProfile)
    setModules(baseModules)
    setPowerStatus({
      source: 'battery',
      batteryLevel: 86,
      charging: false,
    })
    setSelectedModuleId(activeBaseId)
    setLastRawJson(undefined)
    addLocalLog('SIM reset to base')
  }, [activeBaseId, addLocalLog, baseProfiles])

  const handleRemoveTopModule = useCallback(() => {
    setModules((currentModules) => {
      if (currentModules.length <= 1) {
        return currentModules
      }

      const nextModules = currentModules.slice(0, -1)
      setSelectedModuleId(nextModules.at(-1)?.id ?? activeBaseId)
      addLocalLog('SIM removed top module')
      return nextModules
    })
    setLastRawJson(undefined)
  }, [activeBaseId, addLocalLog])

  const handleMoveSelectedModule = useCallback(
    (direction: 'up' | 'down') => {
      setModules((currentModules) => {
        const selectedIndex = currentModules.findIndex((module) => module.id === effectiveSelectedModuleId)

        if (selectedIndex <= 0) {
          return currentModules
        }

        const targetIndex = direction === 'up' ? selectedIndex + 1 : selectedIndex - 1

        if (targetIndex <= 0 || targetIndex >= currentModules.length) {
          return currentModules
        }

        const nextModules = [...currentModules]
        const selected = nextModules[selectedIndex]
        const target = nextModules[targetIndex]
        nextModules[selectedIndex] = target
        nextModules[targetIndex] = selected
        addLocalLog(`SIM moved selected module ${direction}`)
        return nextModules
      })
      setLastRawJson(undefined)
    },
    [addLocalLog, effectiveSelectedModuleId],
  )

  const handleRefresh = useCallback(() => {
    if (mode === 'bluetooth') {
      void ble.refreshStructure()
      void ble.sendCommand({ target: activeBaseId, command: 'refresh' })
    } else {
      addLocalLog('SIM structure refreshed')
      setLastRawJson(undefined)
    }
  }, [activeBaseId, addLocalLog, ble, mode])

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
      setSelectedModuleId(payload.modules[0]?.id ?? activeBaseId)
      addLocalLog('JSON applied to digital twin')
      return true
    },
    [activeBaseId, addLocalLog, applyLampPayload],
  )

  const handleLoadExample = useCallback(() => {
    const payload = createExamplePayload()
    setMode('simulation')
    setScreen('main')
    applyLampPayload(payload, stringifyLampPayload(payload))
    setSelectedModuleId(payload.modules[0]?.id ?? payload.baseId ?? activeBaseId)
    addLocalLog('SIM loaded RFID example stack')
  }, [activeBaseId, addLocalLog, applyLampPayload])

  const handleStartSimulation = useCallback(() => {
    handleLoadExample()
  }, [handleLoadExample])

  const handleOpenRegisteredBase = useCallback(
    (baseId: string) => {
      const baseProfile = baseProfiles.find((profile) => profile.id === baseId)
      const baseModules = applyProfileToModules(createDefaultModules(baseId), baseId, baseProfile)
      setMode('simulation')
      setScreen('main')
      setActiveBaseId(baseId)
      setModules(baseModules)
      setSelectedModuleId(baseId)
      setPowerStatus({
        source: 'battery',
        batteryLevel: 86,
        charging: false,
      })
      setLastRawJson(undefined)
      addLocalLog(`Loaded registered base ${baseProfile?.name ?? baseId}`)
    },
    [addLocalLog, baseProfiles],
  )

  const handleConnect = useCallback(() => {
    setMode('bluetooth')
    setScreen('main')
    void ble.connect()
  }, [ble])

  const handleRegisterBase = useCallback(
    (profile: { id: string; name: string; color: SolColorId }) => {
      persistBaseProfiles((profiles) =>
        upsertBaseProfile(profiles, {
          ...profile,
          moduleColors: profiles.find((candidate) => candidate.id === profile.id)?.moduleColors ?? {},
        }),
      )
      setModules((currentModules) =>
        currentModules.map((module) =>
          module.id === profile.id
            ? {
                ...module,
                name: profile.name,
                color: profile.color,
              }
            : module,
        ),
      )
      setActiveBaseId(profile.id)
      setPendingBaseRegistration(undefined)
      addLocalLog(`Registered base ${profile.name}`)
      void sendCommand({ target: profile.id, command: 'setBaseColor', value: profile.color })
    },
    [addLocalLog, persistBaseProfiles, sendCommand],
  )

  const handleResetLocalStorage = useCallback(() => {
    if (!window.confirm('Reset all locally saved SOL X base profiles?')) {
      return
    }

    clearBaseProfiles()
    setBaseProfiles([])
    setPendingBaseRegistration(undefined)
    addLocalLog('Local base profiles cleared')
  }, [addLocalLog])

  if (screen === 'landing') {
    return (
      <LandingScreen
        connectionState={ble.connectionState}
        isBluetoothSupported={ble.isBluetoothSupported}
        baseProfiles={baseProfiles}
        onConnect={handleConnect}
        onSimulation={handleStartSimulation}
        onOpenBase={handleOpenRegisteredBase}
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
        selectedModuleId={selectedModule?.id}
        onToggle={() => setIsDeveloperOpen((current) => !current)}
        onAddSimulatedModule={handleAddSimulatedModule}
        onResetSimulation={handleResetSimulation}
        onRemoveTopModule={handleRemoveTopModule}
        onMoveSelectedModule={handleMoveSelectedModule}
        onResetLocalStorage={handleResetLocalStorage}
        onApplyRawJson={handleApplyRawJson}
      />

      {pendingBaseRegistration && (
        <BaseRegistrationModal
          baseId={pendingBaseRegistration.baseId}
          suggestedName={pendingBaseRegistration.suggestedName}
          suggestedColor={pendingBaseRegistration.suggestedColor}
          onRegister={handleRegisterBase}
        />
      )}
    </main>
  )
}

function applyProfileToModules(modules: SolModule[], baseId: string, baseProfile?: BaseProfile) {
  return modules.map((module) => {
    if (isBaseModule(module)) {
      return {
        ...module,
        id: module.id || baseId,
        name: baseProfile?.name ?? module.name,
        color: baseProfile?.color ?? module.color ?? 'translucent_white',
      }
    }

    return {
      ...module,
      color: baseProfile?.moduleColors[module.id] ?? module.color,
    }
  })
}

export default App
