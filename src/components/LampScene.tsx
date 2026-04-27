import { Environment, Float, OrbitControls, ContactShadows, useGLTF } from '@react-three/drei'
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

export function LampScene({ modules, selectedModuleId, idleRotation, onSelectModule }: LampSceneProps) {
  const stackHeight = getStackHeight(modules)
  const sceneScale = 2.35

  return (
    <section className="scene-shell" aria-label="SOL X digital twin">
      <Canvas camera={{ position: [1.35, 1.05, 2.1], fov: 38 }} shadows dpr={[1, 2]}>
        <color attach="background" args={['#f7fbff']} />
        <fog attach="fog" args={['#f7fbff', 7, 13]} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[3.4, 5.5, 2.8]} intensity={2.5} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-3.2, 2.4, -1.8]} intensity={0.9} color="#bdefff" />
        <pointLight position={[1.8, 1.6, 2]} intensity={0.55} color="#ffdfaa" />
        <Suspense fallback={null}>
          <Environment preset="city" />
          <FloatingStack
            modules={modules}
            selectedModuleId={selectedModuleId}
            idleRotation={idleRotation}
            onSelectModule={onSelectModule}
            sceneScale={sceneScale}
          />
        </Suspense>
        <ContactShadows position={[0, -(stackHeight * sceneScale) / 2 - 0.015, 0]} opacity={0.24} scale={2.2} blur={2.6} far={2.2} />
        <OrbitControls enablePan={false} minDistance={0.85} maxDistance={3.4} minPolarAngle={0.52} maxPolarAngle={1.86} />
      </Canvas>
      <div className="scene-caption">
        <span>{modules.length} modules</span>
        <span>{Math.round(getStackHeight(modules) * 100)} cm stack</span>
      </div>
    </section>
  )
}

function FloatingStack({
  modules,
  selectedModuleId,
  idleRotation,
  onSelectModule,
  sceneScale,
}: LampSceneProps & { sceneScale: number }) {
  const groupRef = useRef<Group>(null)
  const entries = useMemo(() => getStackEntries(modules), [modules])
  const stackHeight = useMemo(() => getStackHeight(modules), [modules])

  useFrame((_, delta) => {
    if (groupRef.current && idleRotation) {
      groupRef.current.rotation.y += delta * 0.16
    }
  })

  return (
    <Float speed={1.4} floatIntensity={0.28} rotationIntensity={0.08}>
      <group ref={groupRef} position={[0, -(stackHeight * sceneScale) / 2, 0]} scale={sceneScale}>
        {entries.map((entry) => (
          <ModuleVisual
            key={entry.module.id}
            entry={entry}
            isSelected={entry.module.id === selectedModuleId}
            onSelectModule={onSelectModule}
          />
        ))}
      </group>
    </Float>
  )
}

function ModuleVisual({
  entry,
  isSelected,
  onSelectModule,
}: {
  entry: StackEntry
  isSelected: boolean
  onSelectModule: (moduleId: string) => void
}) {
  const { module, definition } = entry
  const hasModel = useModelAvailability(definition.modelPath)
  const isActive = definition.canLight && module.state === 'on'
  const opacity = definition.canLight && module.state === 'off' ? 0.28 : getColorPreset(module.color)?.opacity ?? 0.74

  return (
    <group
      position={[0, entry.bottom, 0]}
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
      {isSelected && <SelectionHalo definition={definition} />}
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
          ? child.material.map((material) => cloneMaterialWithPreset(material, preset, module.state === 'on'))
          : cloneMaterialWithPreset(child.material, preset, module.state === 'on')
      })
    }

    return clonedScene
  }, [module.color, module.state, scene])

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
      <mesh position={[0, definition.height / 2, 0]}>
        <cylinderGeometry args={[definition.radiusTop * 0.72, definition.radiusBottom * 0.72, definition.height * 0.88, 96, 1, true]} />
        <meshBasicMaterial color={isActive ? glowColor : '#cfd8df'} transparent opacity={isActive ? 0.1 : 0.04} />
      </mesh>
    </group>
  )
}

function ActiveGlow({ module, definition, brightness }: { module: SolModule; definition: ModuleDefinition; brightness: number }) {
  const intensity = Math.max(0.18, brightness / 100)
  const glowColor = getColorPreset(module.color)?.glow ?? '#ffe6b8'

  return (
    <group position={[0, definition.height / 2, 0]}>
      <pointLight color={glowColor} intensity={intensity * 0.9} distance={0.7} />
      <mesh>
        <sphereGeometry args={[definition.radiusTop * 0.82, 48, 24]} />
        <meshBasicMaterial color={glowColor} transparent opacity={0.08 + intensity * 0.06} />
      </mesh>
    </group>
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

function SelectionHalo({ definition }: { definition: ModuleDefinition }) {
  return (
    <group>
      <Ring y={definition.height / 2} radius={Math.max(definition.radiusTop, definition.radiusBottom) + 0.07} color="#39c9ff" opacity={0.92} />
      <mesh position={[0, definition.height / 2, 0]}>
        <cylinderGeometry
          args={[Math.max(definition.radiusTop, definition.radiusBottom) + 0.08, Math.max(definition.radiusTop, definition.radiusBottom) + 0.08, definition.height + 0.02, 96, 1, true]}
        />
        <meshBasicMaterial color="#39c9ff" transparent opacity={0.045} />
      </mesh>
    </group>
  )
}

function Ring({ y, radius, color, opacity }: { y: number; radius: number; color: string; opacity: number }) {
  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <torusGeometry args={[radius, 0.018, 12, 128]} />
      <meshStandardMaterial color={color} transparent opacity={opacity} roughness={0.18} metalness={0.16} />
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
