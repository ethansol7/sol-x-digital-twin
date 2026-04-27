import { Environment, Float, OrbitControls, ContactShadows, useGLTF } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import { getStackEntries, getStackHeight, type ModuleDefinition, type StackEntry } from '../config/moduleRegistry'
import type { SolModule } from '../types/solx'

interface LampSceneProps {
  modules: SolModule[]
  selectedModuleId?: string
  idleRotation: boolean
  onSelectModule: (moduleId: string) => void
}

export function LampScene({ modules, selectedModuleId, idleRotation, onSelectModule }: LampSceneProps) {
  return (
    <section className="scene-shell" aria-label="SOL X digital twin">
      <Canvas camera={{ position: [3.3, 2.7, 4.4], fov: 36 }} shadows dpr={[1, 2]}>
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
          />
        </Suspense>
        <ContactShadows position={[0, -1.45, 0]} opacity={0.24} scale={5.2} blur={2.6} far={3.8} />
        <OrbitControls enablePan={false} minDistance={2.8} maxDistance={7} minPolarAngle={0.52} maxPolarAngle={1.86} />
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
}: LampSceneProps) {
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
      <group ref={groupRef} position={[0, -stackHeight / 2, 0]}>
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
  const opacity = definition.canLight && module.state === 'off' ? 0.28 : 0.74

  return (
    <group
      position={[0, entry.bottom + (definition.yOffset ?? 0), 0]}
      onClick={(event) => {
        event.stopPropagation()
        onSelectModule(module.id)
      }}
    >
      {hasModel ? (
        <Suspense fallback={<FallbackModule definition={definition} isActive={isActive} opacity={opacity} />}>
          <GLBModule definition={definition} />
        </Suspense>
      ) : (
        <FallbackModule definition={definition} isActive={isActive} opacity={opacity} />
      )}
      {isActive && <ActiveGlow definition={definition} brightness={module.brightness ?? definition.defaultBrightness ?? 60} />}
      {isSelected && <SelectionHalo definition={definition} />}
    </group>
  )
}

function GLBModule({ definition }: { definition: ModuleDefinition }) {
  const { scene } = useGLTF(definition.modelPath)
  const model = useMemo(() => scene.clone(true), [scene])

  return <primitive object={model} scale={definition.modelScale ?? [1, 1, 1]} />
}

function FallbackModule({
  definition,
  isActive,
  opacity,
}: {
  definition: ModuleDefinition
  isActive: boolean
  opacity: number
}) {
  if (definition.kind === 'divider') {
    return (
      <group>
        <mesh position={[0, definition.height / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[definition.radiusTop, definition.radiusBottom, definition.height, 96]} />
          <meshStandardMaterial color="#dfe8ef" metalness={0.36} roughness={0.28} transparent opacity={0.94} />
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
          <meshStandardMaterial color="#f7f9fb" metalness={0.42} roughness={0.22} />
        </mesh>
        <mesh position={[0, definition.height + 0.01, 0]} castShadow>
          <cylinderGeometry args={[definition.radiusTop * 0.86, definition.radiusTop * 0.86, 0.035, 96]} />
          <meshStandardMaterial color="#dff7ff" emissive={isActive ? '#9dd8ff' : '#12202a'} emissiveIntensity={isActive ? 0.28 : 0.02} />
        </mesh>
      </group>
    )
  }

  return (
    <group>
      <mesh position={[0, definition.height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[definition.radiusTop, definition.radiusBottom, definition.height, 128, 1, true]} />
        <meshStandardMaterial
          color={definition.accentColor}
          emissive={isActive ? definition.defaultColor ?? '#fff0cc' : '#0f1720'}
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
        <meshBasicMaterial color={isActive ? definition.defaultColor ?? '#fff0cc' : '#cfd8df'} transparent opacity={isActive ? 0.1 : 0.04} />
      </mesh>
    </group>
  )
}

function ActiveGlow({ definition, brightness }: { definition: ModuleDefinition; brightness: number }) {
  const intensity = Math.max(0.18, brightness / 100)

  return (
    <group position={[0, definition.height / 2, 0]}>
      <pointLight color={definition.defaultColor ?? '#ffe6b8'} intensity={intensity * 0.9} distance={2.4} />
      <mesh>
        <sphereGeometry args={[definition.radiusTop * 0.82, 48, 24]} />
        <meshBasicMaterial color={definition.defaultColor ?? '#ffe6b8'} transparent opacity={0.08 + intensity * 0.06} />
      </mesh>
    </group>
  )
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
