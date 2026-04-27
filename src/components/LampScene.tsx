import { ContactShadows, Html, OrbitControls, useGLTF } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Color, Material, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, type Group } from 'three'
import { getColorPreset } from '../config/colorPresets'
import { getStackEntries, getStackHeight, type ModuleDefinition, type StackEntry } from '../config/moduleRegistry'
import type { SolModule } from '../types/solx'

interface LampSceneProps {
  modules: SolModule[]
  selectedModuleId?: string
  idleRotation: boolean
  onSelectModule: (moduleId: string) => void
}

const SCENE_SCALE = 2.35

export function LampScene({ modules, selectedModuleId, idleRotation, onSelectModule }: LampSceneProps) {
  const stackHeight = getStackHeight(modules) * SCENE_SCALE
  const [hoveredModuleId, setHoveredModuleId] = useState<string>()

  return (
    <section className="scene-shell hills-scene" aria-label="SOL X digital twin">
      <Canvas camera={{ position: [1.35, 1.08, 2.18], fov: 38 }} shadows dpr={[1, 2]} gl={{ alpha: true, preserveDrawingBuffer: true }}>
        <fog attach="fog" args={['#dff4ee', 3.8, 7.8]} />
        <hemisphereLight args={['#e8fbff', '#bcd99f', 1.45]} />
        <directionalLight position={[2.4, 4.4, 1.4]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-1.2, 0.45, 1.1]} intensity={0.75} color="#fff4d7" />
        <Suspense fallback={null}>
          <ProceduralHills />
          <GroundedStack
            modules={modules}
            selectedModuleId={selectedModuleId}
            hoveredModuleId={hoveredModuleId}
            idleRotation={idleRotation}
            onSelectModule={onSelectModule}
            onHoverModule={setHoveredModuleId}
          />
        </Suspense>
        <ContactShadows position={[0, 0.006, 0]} opacity={0.33} scale={2.1} blur={2.6} far={1.8} />
        <OrbitControls
          enablePan={false}
          minDistance={0.85}
          maxDistance={3.4}
          minPolarAngle={0.52}
          maxPolarAngle={1.72}
          target={[0, Math.max(0.24, stackHeight * 0.48), 0]}
        />
      </Canvas>
      <div className="scene-caption">
        <span>{modules.length} modules</span>
        <span>{Math.round(getStackHeight(modules) * 100)} cm stack</span>
      </div>
    </section>
  )
}

function ProceduralHills() {
  const grassBlades = useMemo(
    () =>
      Array.from({ length: 72 }, (_, index) => {
        const angle = index * 2.399
        const radius = 0.48 + ((index * 37) % 100) / 100
        return {
          x: Math.cos(angle) * radius,
          z: Math.sin(angle) * radius,
          rotation: angle + Math.PI / 8,
          height: 0.035 + ((index * 13) % 18) / 1000,
        }
      }),
    [],
  )

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, 0]} receiveShadow>
        <circleGeometry args={[4.6, 128]} />
        <meshStandardMaterial color="#9fd47a" roughness={0.86} metalness={0.02} />
      </mesh>
      <mesh position={[-1.7, -0.18, -1.7]} scale={[1.8, 0.44, 0.9]} receiveShadow>
        <sphereGeometry args={[1, 48, 20]} />
        <meshStandardMaterial color="#8fc76c" roughness={0.82} />
      </mesh>
      <mesh position={[1.55, -0.24, -1.95]} scale={[2.2, 0.52, 0.95]} receiveShadow>
        <sphereGeometry args={[1, 48, 20]} />
        <meshStandardMaterial color="#a8d985" roughness={0.84} />
      </mesh>
      <mesh position={[0.2, -0.28, -2.65]} scale={[3.0, 0.58, 1.15]} receiveShadow>
        <sphereGeometry args={[1, 64, 20]} />
        <meshStandardMaterial color="#c0e3a0" roughness={0.88} />
      </mesh>
      {grassBlades.map((blade) => (
        <mesh
          key={`${blade.x}-${blade.z}`}
          position={[blade.x, blade.height / 2, blade.z]}
          rotation={[0, blade.rotation, 0.12]}
          castShadow
        >
          <coneGeometry args={[0.006, blade.height, 4]} />
          <meshStandardMaterial color="#7fb55d" roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

function GroundedStack({
  modules,
  selectedModuleId,
  hoveredModuleId,
  idleRotation,
  onSelectModule,
  onHoverModule,
}: LampSceneProps & {
  hoveredModuleId?: string
  onHoverModule: (moduleId: string | undefined) => void
}) {
  const groupRef = useRef<Group>(null)
  const entries = useMemo(() => getStackEntries(modules), [modules])

  useFrame((_, delta) => {
    if (groupRef.current && idleRotation) {
      groupRef.current.rotation.y += delta * 0.08
    }
  })

  return (
    <group ref={groupRef} scale={SCENE_SCALE} position={[0, 0.012, 0]}>
      {entries.map((entry) => (
        <ModuleVisual
          key={entry.module.id}
          entry={entry}
          isSelected={entry.module.id === selectedModuleId}
          isHovered={entry.module.id === hoveredModuleId}
          onSelectModule={onSelectModule}
          onHoverModule={onHoverModule}
        />
      ))}
    </group>
  )
}

function ModuleVisual({
  entry,
  isSelected,
  isHovered,
  onSelectModule,
  onHoverModule,
}: {
  entry: StackEntry
  isSelected: boolean
  isHovered: boolean
  onSelectModule: (moduleId: string) => void
  onHoverModule: (moduleId: string | undefined) => void
}) {
  const { module, definition } = entry
  const hasModel = useModelAvailability(definition.modelPath)
  const isActive = definition.canLight && module.state === 'on'
  const opacity = definition.canLight && module.state === 'off' ? 0.3 : getColorPreset(module.color)?.opacity ?? 0.74

  return (
    <group
      position={[0, entry.bottom, 0]}
      onPointerOver={(event) => {
        event.stopPropagation()
        onHoverModule(module.id)
      }}
      onPointerOut={(event) => {
        event.stopPropagation()
        onHoverModule(undefined)
      }}
      onClick={(event) => {
        event.stopPropagation()
        onSelectModule(module.id)
      }}
    >
      {hasModel ? (
        <Suspense fallback={<FallbackModule module={module} definition={definition} isActive={isActive} opacity={opacity} />}>
          <GLBModule module={module} definition={definition} />
        </Suspense>
      ) : (
        <FallbackModule module={module} definition={definition} isActive={isActive} opacity={opacity} />
      )}
      {isActive && <ActiveGlow module={module} definition={definition} brightness={module.brightness ?? definition.defaultBrightness ?? 60} />}
      {isHovered && !isSelected && <SelectionHalo definition={definition} opacity={0.42} radiusBoost={0.035} />}
      {isSelected && <SelectionHalo definition={definition} opacity={0.88} radiusBoost={0.07} />}
      {isSelected && <ModuleFloatingLabel entry={entry} />}
    </group>
  )
}

function GLBModule({ module, definition }: { module: SolModule; definition: ModuleDefinition }) {
  const { scene } = useGLTF(definition.modelPath)
  const model = useMemo(() => {
    const clonedScene = scene.clone(true)
    const preset = getColorPreset(module.color)

    if (preset) {
      clonedScene.traverse((child) => {
        if (!(child instanceof Mesh)) {
          return
        }

        child.castShadow = true
        child.receiveShadow = true
        child.material = Array.isArray(child.material)
          ? child.material.map((material) => cloneMaterialWithPreset(material, preset, module.state === 'on' && definition.canLight))
          : cloneMaterialWithPreset(child.material, preset, module.state === 'on' && definition.canLight)
      })
    }

    return clonedScene
  }, [definition.canLight, module.color, module.state, scene])

  return (
    <primitive
      object={model}
      position={[0, definition.modelYOffset ?? 0, 0]}
      scale={definition.modelScale ?? [1, 1, 1]}
    />
  )
}

function FallbackModule({
  module,
  definition,
  isActive,
  opacity,
}: {
  module: SolModule
  definition: ModuleDefinition
  isActive: boolean
  opacity: number
}) {
  const preset = getColorPreset(module.color)
  const materialColor = preset?.tint ?? definition.accentColor
  const glowColor = preset?.glow ?? '#fff0cc'

  if (definition.kind === 'divider') {
    return (
      <group>
        <mesh position={[0, definition.height / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[definition.radiusTop, definition.radiusBottom, definition.height, 96]} />
          <meshStandardMaterial color={materialColor} metalness={0.18} roughness={0.24} transparent opacity={0.82} />
        </mesh>
        <Ring y={definition.height + 0.006} radius={definition.radiusTop} color="#f8fbff" opacity={0.85} />
      </group>
    )
  }

  if (definition.kind === 'base') {
    return (
      <group>
        <mesh position={[0, definition.height / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[definition.radiusTop, definition.radiusBottom, definition.height, 96]} />
          <meshPhysicalMaterial color={materialColor} metalness={0.08} roughness={preset?.roughness ?? 0.18} transparent opacity={preset?.opacity ?? 0.74} transmission={preset?.transmission ?? 0.35} />
        </mesh>
        <mesh position={[0, definition.height + 0.01, 0]} castShadow>
          <cylinderGeometry args={[definition.radiusTop * 0.86, definition.radiusTop * 0.86, 0.035, 96]} />
          <meshStandardMaterial color="#dff7ff" emissive={isActive ? glowColor : '#12202a'} emissiveIntensity={isActive ? 0.28 : 0.02} />
        </mesh>
      </group>
    )
  }

  return (
    <group>
      <mesh position={[0, definition.height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[definition.radiusTop, definition.radiusBottom, definition.height, 128, 1, true]} />
        <meshStandardMaterial
          color={materialColor}
          emissive={isActive ? glowColor : '#0f1720'}
          emissiveIntensity={isActive ? 0.35 : 0.01}
          transparent
          opacity={opacity}
          roughness={0.18}
          metalness={0.02}
        />
      </mesh>
      <Ring y={0.015} radius={definition.radiusBottom} color="#f7fbff" opacity={0.86} />
      <Ring y={definition.height - 0.015} radius={definition.radiusTop} color="#f7fbff" opacity={0.86} />
    </group>
  )
}

function ActiveGlow({ module, definition, brightness }: { module: SolModule; definition: ModuleDefinition; brightness: number }) {
  const intensity = Math.max(0.18, brightness / 100)
  const glowColor = getColorPreset(module.color)?.glow ?? '#ffe6b8'

  return (
    <group position={[0, definition.height / 2, 0]}>
      <pointLight color={glowColor} intensity={intensity * 1.45} distance={0.9} />
      <mesh>
        <sphereGeometry args={[definition.radiusTop * 1.25, 48, 24]} />
        <meshBasicMaterial color={glowColor} transparent opacity={0.08 + intensity * 0.06} />
      </mesh>
    </group>
  )
}

function ModuleFloatingLabel({ entry }: { entry: StackEntry }) {
  const { module, definition } = entry
  const preset = getColorPreset(module.color)
  const colorName = preset?.label.replace('Translucent ', '') ?? 'Original'
  const status = definition.canLight ? (module.state === 'on' ? `Base on ${module.brightness ?? 0}%` : 'Base off') : definition.kind === 'divider' ? 'Passive connector' : 'Passive diffuser'

  return (
    <Html
      position={[0, definition.height + 0.07, Math.max(definition.radiusTop, definition.radiusBottom) * 0.2]}
      center
      distanceFactor={0.72}
      occlude={false}
      transform
    >
      <div className="module-scene-label">
        <strong>{module.name || definition.label}</strong>
        <span>{module.type} | {colorName} | {status}</span>
      </div>
    </Html>
  )
}

function cloneMaterialWithPreset(material: Material, preset: NonNullable<ReturnType<typeof getColorPreset>>, isActive: boolean) {
  const clonedMaterial = material.clone()

  if (clonedMaterial instanceof MeshPhysicalMaterial || clonedMaterial instanceof MeshStandardMaterial) {
    clonedMaterial.color = new Color(preset.tint)
    clonedMaterial.emissive = new Color(isActive ? preset.emissive : '#111820')
    clonedMaterial.emissiveIntensity = isActive ? 0.18 : 0.01
    clonedMaterial.transparent = true
    clonedMaterial.opacity = preset.opacity
    clonedMaterial.roughness = preset.roughness
    clonedMaterial.metalness = preset.metalness

    if (clonedMaterial instanceof MeshPhysicalMaterial) {
      clonedMaterial.transmission = preset.transmission
      clonedMaterial.thickness = 0.08
    }

    clonedMaterial.needsUpdate = true
  }

  return clonedMaterial
}

function SelectionHalo({ definition, opacity, radiusBoost }: { definition: ModuleDefinition; opacity: number; radiusBoost: number }) {
  const radius = Math.max(definition.radiusTop, definition.radiusBottom) + radiusBoost

  return (
    <group>
      <Ring y={definition.height / 2} radius={radius} color="#39c9ff" opacity={opacity} />
      <mesh position={[0, definition.height / 2, 0]}>
        <cylinderGeometry args={[radius + 0.016, radius + 0.016, definition.height + 0.024, 96, 1, true]} />
        <meshBasicMaterial color="#8cefff" transparent opacity={opacity * 0.055} />
      </mesh>
    </group>
  )
}

function Ring({ y, radius, color, opacity }: { y: number; radius: number; color: string; opacity: number }) {
  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <torusGeometry args={[radius, 0.0065, 12, 128]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.24} transparent opacity={opacity} roughness={0.18} metalness={0.1} />
    </mesh>
  )
}

function useModelAvailability(modelPath: string) {
  const [isAvailable, setIsAvailable] = useState(false)

  useEffect(() => {
    let isCancelled = false

    fetch(modelPath, { method: 'HEAD' })
      .then((response) => {
        const contentType = response.headers.get('content-type') ?? ''
        const looksLikeHtml = contentType.includes('text/html')

        if (!isCancelled) {
          setIsAvailable(response.ok && !looksLikeHtml)
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setIsAvailable(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [modelPath])

  return isAvailable
}
