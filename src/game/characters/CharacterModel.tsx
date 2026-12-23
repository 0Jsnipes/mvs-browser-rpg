import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo, type RefObject } from 'react'
import { Mesh, type Object3D } from 'three'
import { bindRig, getModelRoot, orientDalki, type CharacterRig } from './modelScene'

export type CharacterModelId = 'quinn' | 'griff' | 'instructor' | 'dummy' | 'cadet' | 'vampire' | 'dalki'

interface CharacterModelProps {
  character: CharacterModelId
  rigRef?: RefObject<CharacterRig | null>
}

export function CharacterModel({ character, rigRef }: CharacterModelProps) {
  const { scene } = useGLTF(character === 'dalki' ? '/assets/dalki.glb' : '/assets/characters.glb')
  const model = useMemo(() => {
    const source = character === 'dalki' ? scene : getModelRoot(scene, `model_${character}`)
    if (!source) return null
    const clone = source.clone(true)
    // Extend the existing crown over the nape. The bare rear of the
    // original head looked like a second face in the follow camera.
    const hair = getModelRoot(clone, `${character}haircap`)
    if (hair) {
      hair.position.set(0, 1.82, 0.046)
      hair.rotation.x = 0.63
      hair.scale.set(0.218, 0.164, 0.226)
    }
    clone.traverse((object: Object3D) => {
      if (!(object instanceof Mesh)) return
      object.castShadow = true
      object.receiveShadow = true
    })
    return character === 'dalki' ? orientDalki(clone) : clone
  }, [character, scene])

  useLayoutEffect(() => {
    if (!rigRef || !model) return
    const rig = bindRig(model, character)
    rigRef.current = rig
    return () => {
      rig.chest?.dispose()
      if (rigRef.current === rig) rigRef.current = null
    }
  }, [character, model, rigRef])
  return model ? <primitive object={model} /> : null
}

useGLTF.preload('/assets/characters.glb')
