import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { assetRegistry } from '../../game/assetRegistry';
import {
  GraphicsQuality,
  HumanAppearance,
  HumanBodyType,
  NpcState,
  WeaponId,
} from '../../game/types';
import { getContactShadowTexture } from './Textures';
import { getFabricTexture, getHumanFaceTexture, getSkinTexture } from './HumanTextures';

interface BodyProportions {
  shoulderW: number;
  chestScaleX: number;
  chestScaleZ: number;
  waistScale: number;
  hipScaleX: number;
  hipScaleZ: number;
  limbRadius: number;
}

function getBodyProportions(gender: 'female' | 'male', bodyType: HumanBodyType): BodyProportions {
  if (gender === 'female') {
    switch (bodyType) {
      case 'slim':
        return { shoulderW: 0.175, chestScaleX: 0.88, chestScaleZ: 0.82, waistScale: 0.66, hipScaleX: 0.96, hipScaleZ: 0.9, limbRadius: 0.052 };
      case 'athletic':
        return { shoulderW: 0.195, chestScaleX: 0.96, chestScaleZ: 0.88, waistScale: 0.72, hipScaleX: 1.02, hipScaleZ: 0.95, limbRadius: 0.058 };
      case 'curvy':
        return { shoulderW: 0.185, chestScaleX: 1.02, chestScaleZ: 0.96, waistScale: 0.71, hipScaleX: 1.22, hipScaleZ: 1.12, limbRadius: 0.062 };
      case 'plus_size':
        return { shoulderW: 0.215, chestScaleX: 1.22, chestScaleZ: 1.16, waistScale: 1.06, hipScaleX: 1.32, hipScaleZ: 1.22, limbRadius: 0.074 };
      default:
        return { shoulderW: 0.185, chestScaleX: 0.95, chestScaleZ: 0.88, waistScale: 0.74, hipScaleX: 1.08, hipScaleZ: 0.98, limbRadius: 0.058 };
    }
  } else {
    switch (bodyType) {
      case 'slim':
        return { shoulderW: 0.205, chestScaleX: 0.92, chestScaleZ: 0.85, waistScale: 0.82, hipScaleX: 0.88, hipScaleZ: 0.84, limbRadius: 0.056 };
      case 'athletic':
        return { shoulderW: 0.235, chestScaleX: 1.08, chestScaleZ: 0.98, waistScale: 0.86, hipScaleX: 0.94, hipScaleZ: 0.9, limbRadius: 0.064 };
      case 'muscular':
        return { shoulderW: 0.258, chestScaleX: 1.22, chestScaleZ: 1.1, waistScale: 0.9, hipScaleX: 0.98, hipScaleZ: 0.94, limbRadius: 0.074 };
      case 'plus_size':
        return { shoulderW: 0.24, chestScaleX: 1.24, chestScaleZ: 1.2, waistScale: 1.18, hipScaleX: 1.14, hipScaleZ: 1.12, limbRadius: 0.075 };
      default:
        return { shoulderW: 0.22, chestScaleX: 1.02, chestScaleZ: 0.94, waistScale: 0.88, hipScaleX: 0.94, hipScaleZ: 0.9, limbRadius: 0.062 };
    }
  }
}

// Sculpted torso lathe profile (normalized height 0..0.56)
let cachedTorsoGeo: THREE.LatheGeometry | null = null;
function getTorsoLatheGeo(): THREE.LatheGeometry {
  if (cachedTorsoGeo) return cachedTorsoGeo;
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.155, 0.03),
    new THREE.Vector2(0.148, 0.1),
    new THREE.Vector2(0.128, 0.2), // natural waist
    new THREE.Vector2(0.145, 0.32),
    new THREE.Vector2(0.168, 0.43), // chest/ribcage
    new THREE.Vector2(0.15, 0.51), // shoulders
    new THREE.Vector2(0.068, 0.55), // neck base
    new THREE.Vector2(0.01, 0.56),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.computeVertexNormals();
  cachedTorsoGeo = geo;
  return geo;
}

export type HumanAnimPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'sit'
  | 'phone'
  | 'talk'
  | 'drive'
  | 'ride_moto'
  | 'ride_bike'
  | 'aim'
  | 'flee'
  | 'dead';

interface ArticulatedHumanProps {
  appearance: HumanAppearance;
  poseRef: React.MutableRefObject<HumanAnimPose>;
  phaseRef: React.MutableRefObject<number>;
  speedRef: React.MutableRefObject<number>;
  hitFlashRef?: React.MutableRefObject<number>;
  weaponId?: WeaponId;
  muzzleFlashRef?: React.MutableRefObject<boolean>;
  showPoliceGear?: boolean;
  showGangBandana?: boolean;
  lowDetailLod?: boolean;
  visible?: boolean;
}

export const ArticulatedHuman: React.FC<ArticulatedHumanProps> = ({
  appearance,
  poseRef,
  phaseRef,
  speedRef,
  hitFlashRef,
  weaponId,
  muzzleFlashRef,
  showPoliceGear = false,
  showGangBandana = false,
  lowDetailLod = false,
  visible = true,
}) => {
  const [glbVersion, setGlbVersion] = useState(0);
  useEffect(() => assetRegistry.subscribe(() => setGlbVersion((v) => v + 1)), []);

  const glbSlot = appearance.gender === 'female' ? 'human_female' : 'human_male';
  const glbInstance = useMemo(() => {
    void glbVersion;
    return assetRegistry.cloneInstance(glbSlot);
  }, [glbSlot, glbVersion]);

  const mixer = useMemo(() => {
    if (!glbInstance || glbInstance.animations.length === 0) return null;
    const m = new THREE.AnimationMixer(glbInstance.root);
    const idleClip =
      THREE.AnimationClip.findByName(glbInstance.animations, 'Idle') ??
      glbInstance.animations[0];
    if (idleClip) m.clipAction(idleClip).play();
    return m;
  }, [glbInstance]);

  const props = useMemo(
    () => getBodyProportions(appearance.gender, appearance.bodyType),
    [appearance.gender, appearance.bodyType],
  );

  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const faceTex = useMemo(
    () => getHumanFaceTexture(appearance.skinTone, appearance.eyeColor, appearance.gender),
    [appearance.skinTone, appearance.eyeColor, appearance.gender],
  );
  const skinTex = useMemo(() => getSkinTexture(appearance.skinTone), [appearance.skinTone]);

  const fabricKind =
    appearance.outfitStyle === 'business_suit'
      ? 'suit'
      : appearance.outfitStyle === 'luxury_jacket'
        ? 'leather'
        : appearance.outfitStyle === 'casual_jeans'
          ? 'denim'
          : 'cotton';

  const topTex = useMemo(
    () => getFabricTexture(appearance.topColor, fabricKind),
    [appearance.topColor, fabricKind],
  );
  const bottomTex = useMemo(
    () =>
      getFabricTexture(
        appearance.bottomColor,
        appearance.outfitStyle === 'business_suit' ? 'suit' : 'denim',
      ),
    [appearance.bottomColor, appearance.outfitStyle],
  );

  const rootRef = useRef<THREE.Group>(null);
  const pelvisRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const lThighRef = useRef<THREE.Group>(null);
  const lKneeRef = useRef<THREE.Group>(null);
  const rThighRef = useRef<THREE.Group>(null);
  const rKneeRef = useRef<THREE.Group>(null);
  const lShoulderRef = useRef<THREE.Group>(null);
  const lElbowRef = useRef<THREE.Group>(null);
  const rShoulderRef = useRef<THREE.Group>(null);
  const rElbowRef = useRef<THREE.Group>(null);
  const phonePropRef = useRef<THREE.Mesh>(null);
  const flashMeshRef = useRef<THREE.Mesh>(null);
  const torsoMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const torsoGeo = useMemo(() => getTorsoLatheGeo(), []);

  useFrame((state, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05);
    const pose = poseRef.current;
    const phase = phaseRef.current;
    const speed = speedRef.current;
    const t = state.clock.elapsedTime;

    if (mixer) {
      mixer.update(dt * (pose === 'sprint' || pose === 'run' ? 1.45 : 1.0));
    }

    if (hitFlashRef && torsoMatRef.current) {
      torsoMatRef.current.emissive.set(hitFlashRef.current > 0 ? '#ffffff' : '#000000');
      torsoMatRef.current.emissiveIntensity = hitFlashRef.current > 0 ? 0.85 : 0;
    }

    if (flashMeshRef.current && muzzleFlashRef) {
      flashMeshRef.current.visible = muzzleFlashRef.current;
    }
    if (phonePropRef.current) {
      phonePropRef.current.visible = pose === 'phone';
    }

    if (glbInstance) {
      if (rootRef.current) {
        rootRef.current.rotation.x = pose === 'dead' ? -Math.PI / 2 : 0;
        rootRef.current.position.y = pose === 'dead' ? 0.16 : 0;
      }
      return;
    }

    const p = pelvisRef.current;
    const torso = torsoRef.current;
    const head = headRef.current;
    const lT = lThighRef.current;
    const lK = lKneeRef.current;
    const rT = rThighRef.current;
    const rK = rKneeRef.current;
    const lS = lShoulderRef.current;
    const lE = lElbowRef.current;
    const rS = rShoulderRef.current;
    const rE = rElbowRef.current;
    if (!p || !torso || !head || !lT || !lK || !rT || !rK || !lS || !lE || !rS || !rE) return;

    const damp = (cur: number, tgt: number, k = 12) =>
      THREE.MathUtils.lerp(cur, tgt, Math.min(1, dt * k));

    if (pose === 'dead') {
      if (rootRef.current) {
        rootRef.current.rotation.x = damp(rootRef.current.rotation.x, -Math.PI / 2, 10);
        rootRef.current.position.y = damp(rootRef.current.position.y, 0.15, 10);
      }
      return;
    }

    if (rootRef.current) {
      rootRef.current.rotation.x = damp(rootRef.current.rotation.x, 0, 14);
      rootRef.current.position.y = damp(rootRef.current.position.y, 0, 14);
    }

    if (pose === 'sit' || pose === 'drive') {
      p.position.y = damp(p.position.y, 0.52, 14);
      p.rotation.y = 0;
      torso.rotation.x = damp(torso.rotation.x, pose === 'drive' ? 0.12 : -0.05, 10);
      lT.rotation.x = damp(lT.rotation.x, -1.42, 12);
      rT.rotation.x = damp(rT.rotation.x, -1.42, 12);
      lK.rotation.x = damp(lK.rotation.x, 1.38, 12);
      rK.rotation.x = damp(rK.rotation.x, 1.38, 12);
      if (pose === 'drive') {
        lS.rotation.x = damp(lS.rotation.x, -1.05, 12);
        rS.rotation.x = damp(rS.rotation.x, -1.05, 12);
        lE.rotation.x = damp(lE.rotation.x, -0.55, 12);
        rE.rotation.x = damp(rE.rotation.x, -0.55, 12);
      } else {
        lS.rotation.x = damp(lS.rotation.x, -0.35, 10);
        rS.rotation.x = damp(rS.rotation.x, -0.35, 10);
        lE.rotation.x = damp(lE.rotation.x, -0.85, 10);
        rE.rotation.x = damp(rE.rotation.x, -0.85, 10);
      }
      head.rotation.y = Math.sin(t * 0.8) * 0.18;
      head.rotation.x = 0;
      return;
    }

    if (pose === 'ride_moto') {
      p.position.y = damp(p.position.y, 0.76, 14);
      torso.rotation.x = damp(torso.rotation.x, 0.36, 12);
      lT.rotation.x = damp(lT.rotation.x, -0.85, 12);
      rT.rotation.x = damp(rT.rotation.x, -0.85, 12);
      lK.rotation.x = damp(lK.rotation.x, 1.25, 12);
      rK.rotation.x = damp(rK.rotation.x, 1.25, 12);
      lS.rotation.x = damp(lS.rotation.x, -1.1, 12);
      rS.rotation.x = damp(rS.rotation.x, -1.1, 12);
      lE.rotation.x = damp(lE.rotation.x, -0.35, 12);
      rE.rotation.x = damp(rE.rotation.x, -0.35, 12);
      head.rotation.x = -0.25;
      head.rotation.y = 0;
      return;
    }

    if (pose === 'ride_bike') {
      p.position.y = damp(p.position.y, 0.84, 14);
      torso.rotation.x = damp(torso.rotation.x, 0.3, 12);
      const pedalL = Math.sin(phase);
      const pedalR = Math.sin(phase + Math.PI);
      lT.rotation.x = -0.78 + pedalL * 0.42;
      rT.rotation.x = -0.78 + pedalR * 0.42;
      lK.rotation.x = 0.88 - pedalL * 0.42;
      rK.rotation.x = 0.88 - pedalR * 0.42;
      lS.rotation.x = -1.02;
      rS.rotation.x = -1.02;
      lE.rotation.x = -0.3;
      rE.rotation.x = -0.3;
      head.rotation.x = -0.2;
      head.rotation.y = 0;
      return;
    }

    if (
      pose === 'walk' ||
      pose === 'run' ||
      pose === 'sprint' ||
      pose === 'flee' ||
      (pose === 'aim' && speed > 0.35)
    ) {
      const isFast = pose === 'sprint' || pose === 'flee' || speed > 7;
      const strideAmp = isFast ? 0.78 : Math.min(0.58, 0.25 + speed * 0.065);
      const s = Math.sin(phase);
      const c = Math.cos(phase);

      p.position.y = 0.88 + Math.abs(c) * (isFast ? 0.055 : 0.028);
      p.rotation.y = s * 0.06;
      torso.rotation.x = damp(torso.rotation.x, isFast ? 0.2 : 0.06, 10);
      torso.rotation.y = -s * 0.09;

      // Realistic thigh + knee flexion (knee bends forward/back smoothly on swing leg)
      lT.rotation.x = s * strideAmp;
      rT.rotation.x = -s * strideAmp;
      lK.rotation.x = Math.max(0.06, -c * (isFast ? 1.05 : 0.65) + 0.15);
      rK.rotation.x = Math.max(0.06, c * (isFast ? 1.05 : 0.65) + 0.15);

      if (pose === 'flee') {
        lS.rotation.x = -1.3 + s * 0.35;
        rS.rotation.x = -1.3 - s * 0.35;
        lE.rotation.x = -0.9;
        rE.rotation.x = -0.9;
      } else if (pose === 'aim') {
        lS.rotation.x = -s * strideAmp * 0.45;
        lE.rotation.x = -0.3;
        rS.rotation.x = -Math.PI * 0.48;
        rE.rotation.x = -0.15;
      } else {
        lS.rotation.x = -s * strideAmp * 0.72;
        rS.rotation.x = s * strideAmp * 0.72;
        lE.rotation.x = isFast ? -1.15 : -0.35 - Math.max(0, -s) * 0.25;
        rE.rotation.x = isFast ? -1.15 : -0.35 - Math.max(0, s) * 0.25;
      }
      head.rotation.x = damp(head.rotation.x, isFast ? -0.1 : 0, 10);
      head.rotation.y = damp(head.rotation.y, 0, 10);
      return;
    }

    // Idle / Talk / Phone / Aim standing
    const breathe = Math.sin(t * 2.1);
    p.position.y = damp(p.position.y, 0.88 + breathe * 0.008, 10);
    p.rotation.y = damp(p.rotation.y, Math.sin(t * 0.5) * 0.04, 6);
    torso.rotation.x = damp(torso.rotation.x, 0.02 + breathe * 0.015, 8);
    torso.rotation.y = damp(torso.rotation.y, 0, 8);
    lT.rotation.x = damp(lT.rotation.x, 0.03, 10);
    rT.rotation.x = damp(rT.rotation.x, -0.03, 10);
    lK.rotation.x = damp(lK.rotation.x, 0.05, 10);
    rK.rotation.x = damp(rK.rotation.x, 0.05, 10);

    if (pose === 'aim') {
      lS.rotation.x = damp(lS.rotation.x, -0.25, 12);
      lE.rotation.x = damp(lE.rotation.x, -0.45, 12);
      rS.rotation.x = damp(rS.rotation.x, -Math.PI * 0.48, 16);
      rE.rotation.x = damp(rE.rotation.x, -0.12, 16);
      head.rotation.x = 0;
      head.rotation.y = 0;
    } else if (pose === 'phone') {
      lS.rotation.x = damp(lS.rotation.x, 0.05, 8);
      lE.rotation.x = damp(lE.rotation.x, -0.2, 8);
      rS.rotation.x = damp(rS.rotation.x, -0.68, 10);
      rE.rotation.x = damp(rE.rotation.x, -1.25, 10);
      head.rotation.x = damp(head.rotation.x, 0.28, 8);
      head.rotation.y = damp(head.rotation.y, -0.08, 8);
    } else if (pose === 'talk') {
      lS.rotation.x = damp(lS.rotation.x, -0.42 + Math.sin(t * 3.4) * 0.22, 8);
      rS.rotation.x = damp(rS.rotation.x, -0.48 + Math.cos(t * 2.8) * 0.24, 8);
      lE.rotation.x = damp(lE.rotation.x, -0.95 + Math.sin(t * 4.1) * 0.2, 8);
      rE.rotation.x = damp(rE.rotation.x, -0.9 + Math.cos(t * 3.5) * 0.22, 8);
      head.rotation.y = Math.sin(t * 1.4) * 0.22;
      head.rotation.x = Math.sin(t * 2.6) * 0.08;
    } else {
      lS.rotation.x = damp(lS.rotation.x, 0.04 + breathe * 0.02, 8);
      rS.rotation.x = damp(rS.rotation.x, -0.04 - breathe * 0.02, 8);
      lE.rotation.x = damp(lE.rotation.x, -0.16, 8);
      rE.rotation.x = damp(rE.rotation.x, -0.16, 8);
      head.rotation.y = Math.sin(t * 0.7) * 0.22;
      head.rotation.x = Math.sin(t * 0.45) * 0.05;
    }
  });

  if (!visible) return null;

  if (glbInstance) {
    return (
      <group ref={rootRef} scale={appearance.heightScale}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <planeGeometry args={[1.1, 1.1]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.62} />
        </mesh>
        <primitive object={glbInstance.root} />
      </group>
    );
  }

  const isSkirtOrDress =
    appearance.outfitStyle === 'summer_dress' || appearance.outfitStyle === 'skirt_blouse';
  const isShorts = appearance.outfitStyle === 'athleisure' && appearance.gender === 'female';
  const showShortSleeves =
    appearance.outfitStyle === 'casual_jeans' ||
    appearance.outfitStyle === 'summer_dress' ||
    appearance.outfitStyle === 'athleisure';

  const legUpperColor = isSkirtOrDress || isShorts ? appearance.skinTone : appearance.bottomColor;
  const legLowerColor = isSkirtOrDress || isShorts ? appearance.skinTone : appearance.bottomColor;
  const legTex = isSkirtOrDress || isShorts ? skinTex : bottomTex;

  const armUpperColor = showShortSleeves ? appearance.topColor : appearance.topColor;
  const armLowerColor = showShortSleeves ? appearance.skinTone : appearance.topColor;

  const hairMat = (
    <meshStandardMaterial color={appearance.hairColor} roughness={0.86} metalness={0.04} />
  );

  return (
    <group ref={rootRef} scale={appearance.heightScale}>
      {/* Grounded contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <planeGeometry args={[1.15, 1.15]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.62} />
      </mesh>

      {/* Pelvis / Hip Root */}
      <group ref={pelvisRef} position={[0, 0.88, 0]}>
        {/* Sculpted Pelvis */}
        <mesh
          position={[0, 0.02, 0]}
          scale={[props.hipScaleX, 0.68, props.hipScaleZ]}
          castShadow={!lowDetailLod}
        >
          <sphereGeometry args={[0.155, lowDetailLod ? 8 : 14, lowDetailLod ? 8 : 12]} />
          <meshStandardMaterial
            map={isSkirtOrDress ? topTex : bottomTex}
            color={appearance.outfitStyle === 'summer_dress' ? appearance.topColor : appearance.bottomColor}
            roughness={0.78}
          />
        </mesh>

        {/* Skirt or Dress Flared Hem */}
        {isSkirtOrDress && (
          <mesh position={[0, -0.14, 0]} castShadow={!lowDetailLod}>
            <cylinderGeometry
              args={[
                0.155 * props.hipScaleX,
                0.24 * props.hipScaleX,
                0.38,
                lowDetailLod ? 10 : 16,
              ]}
            />
            <meshStandardMaterial
              map={appearance.outfitStyle === 'summer_dress' ? topTex : bottomTex}
              color={
                appearance.outfitStyle === 'summer_dress'
                  ? appearance.topColor
                  : appearance.bottomColor
              }
              roughness={0.75}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {/* LEFT LEG (Thigh -> Knee -> Calf -> Foot/Shoe) */}
        <group ref={lThighRef} position={[-0.098 * props.hipScaleX, -0.02, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow={!lowDetailLod}>
            <capsuleGeometry args={[props.limbRadius * 1.18, 0.26, 6, lowDetailLod ? 8 : 12]} />
            <meshStandardMaterial map={legTex} color={legUpperColor} roughness={0.76} />
          </mesh>
          <group ref={lKneeRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow={!lowDetailLod}>
              <capsuleGeometry args={[props.limbRadius * 0.92, 0.27, 6, lowDetailLod ? 8 : 12]} />
              <meshStandardMaterial map={legTex} color={legLowerColor} roughness={0.76} />
            </mesh>
            {/* Sculpted Shoe */}
            <group position={[0, -0.41, 0.035]}>
              <mesh scale={[0.92, appearance.shoeStyle === 'heels' ? 0.72 : 0.82, 1.55]} castShadow={!lowDetailLod}>
                <capsuleGeometry args={[0.048, 0.085, 4, 8]} />
                <meshStandardMaterial color={appearance.shoeColor} roughness={0.45} />
              </mesh>
              {appearance.shoeStyle === 'sneakers' && (
                <mesh position={[0, -0.034, 0]} scale={[0.96, 0.3, 1.6]}>
                  <capsuleGeometry args={[0.048, 0.086, 4, 8]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.6} />
                </mesh>
              )}
              {appearance.shoeStyle === 'heels' && (
                <mesh position={[0, -0.04, -0.07]}>
                  <cylinderGeometry args={[0.012, 0.008, 0.075, 6]} />
                  <meshStandardMaterial color={appearance.shoeColor} roughness={0.35} />
                </mesh>
              )}
            </group>
          </group>
        </group>

        {/* RIGHT LEG */}
        <group ref={rThighRef} position={[0.098 * props.hipScaleX, -0.02, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow={!lowDetailLod}>
            <capsuleGeometry args={[props.limbRadius * 1.18, 0.26, 6, lowDetailLod ? 8 : 12]} />
            <meshStandardMaterial map={legTex} color={legUpperColor} roughness={0.76} />
          </mesh>
          <group ref={rKneeRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow={!lowDetailLod}>
              <capsuleGeometry args={[props.limbRadius * 0.92, 0.27, 6, lowDetailLod ? 8 : 12]} />
              <meshStandardMaterial map={legTex} color={legLowerColor} roughness={0.76} />
            </mesh>
            <group position={[0, -0.41, 0.035]}>
              <mesh scale={[0.92, appearance.shoeStyle === 'heels' ? 0.72 : 0.82, 1.55]} castShadow={!lowDetailLod}>
                <capsuleGeometry args={[0.048, 0.085, 4, 8]} />
                <meshStandardMaterial color={appearance.shoeColor} roughness={0.45} />
              </mesh>
              {appearance.shoeStyle === 'sneakers' && (
                <mesh position={[0, -0.034, 0]} scale={[0.96, 0.3, 1.6]}>
                  <capsuleGeometry args={[0.048, 0.086, 4, 8]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.6} />
                </mesh>
              )}
              {appearance.shoeStyle === 'heels' && (
                <mesh position={[0, -0.04, -0.07]}>
                  <cylinderGeometry args={[0.012, 0.008, 0.075, 6]} />
                  <meshStandardMaterial color={appearance.shoeColor} roughness={0.35} />
                </mesh>
              )}
            </group>
          </group>
        </group>

        {/* UPPER TORSO */}
        <group ref={torsoRef} position={[0, 0.05, 0]}>
          <mesh
            geometry={torsoGeo}
            scale={[props.chestScaleX, 1, props.chestScaleZ]}
            castShadow={!lowDetailLod}
          >
            <meshStandardMaterial
              ref={torsoMatRef}
              map={topTex}
              color={appearance.topColor}
              roughness={appearance.outfitStyle === 'luxury_jacket' ? 0.38 : 0.74}
              metalness={appearance.outfitStyle === 'luxury_jacket' ? 0.2 : 0.04}
            />
          </mesh>

          {/* Natural anatomical chest contour */}
          {appearance.gender === 'female' && !lowDetailLod && (
            <>
              <mesh position={[-0.068 * props.chestScaleX, 0.36, 0.075 * props.chestScaleZ]} scale={[1.05, 0.92, 0.92]}>
                <sphereGeometry args={[0.068 * props.chestScaleX, 10, 10]} />
                <meshStandardMaterial map={topTex} color={appearance.topColor} roughness={0.72} />
              </mesh>
              <mesh position={[0.068 * props.chestScaleX, 0.36, 0.075 * props.chestScaleZ]} scale={[1.05, 0.92, 0.92]}>
                <sphereGeometry args={[0.068 * props.chestScaleX, 10, 10]} />
                <meshStandardMaterial map={topTex} color={appearance.topColor} roughness={0.72} />
              </mesh>
            </>
          )}

          {/* Jacket Lapels / Shirt Collar */}
          {(appearance.outfitStyle === 'business_suit' || appearance.outfitStyle === 'luxury_jacket') && !lowDetailLod && (
            <mesh position={[0, 0.36, 0.138 * props.chestScaleZ]}>
              <cylinderGeometry args={[0.05, 0.025, 0.34, 6]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.65} />
            </mesh>
          )}

          {/* Police Duty Belt & Badge */}
          {showPoliceGear && (
            <>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.16 * props.chestScaleX, 0.165 * props.hipScaleX, 0.06, 12]} />
                <meshStandardMaterial color="#09090b" roughness={0.35} metalness={0.4} />
              </mesh>
              <mesh position={[0.08, 0.4, 0.155 * props.chestScaleZ]}>
                <cylinderGeometry args={[0.028, 0.028, 0.015, 6]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
              </mesh>
            </>
          )}

          {/* Watch/Chain Accessory */}
          {appearance.accessory === 'watch_chain' && !lowDetailLod && (
            <mesh position={[0, 0.5, 0.07]} rotation={[Math.PI * 0.4, 0, 0]}>
              <torusGeometry args={[0.072, 0.01, 6, 16, Math.PI]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.92} roughness={0.18} />
            </mesh>
          )}

          {/* NECK & HEAD */}
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.048, 0.056, 0.1, 10]} />
            <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.68} />
          </mesh>

          <group ref={headRef} position={[0, 0.69, 0]}>
            {/* Sculpted Cranium + Face Texture (rotated so u=0.5 faces +Z) */}
            <mesh rotation={[0, -Math.PI / 2, 0]} scale={[0.92, 1.12, 0.98]} castShadow={!lowDetailLod}>
              <sphereGeometry args={[0.108, lowDetailLod ? 10 : 18, lowDetailLod ? 10 : 16]} />
              <meshStandardMaterial map={faceTex} roughness={0.62} />
            </mesh>

            {/* Tapered Chin / Jawline */}
            {!lowDetailLod && (
              <mesh position={[0, -0.05, 0.025]} scale={[0.78, 0.72, 0.82]}>
                <sphereGeometry args={[0.078, 12, 10]} />
                <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.65} />
              </mesh>
            )}

            {/* Nose Bridge */}
            {!lowDetailLod && (
              <mesh position={[0, -0.01, 0.102]} rotation={[0.25, 0, 0]}>
                <capsuleGeometry args={[0.013, 0.028, 4, 6]} />
                <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.64} />
              </mesh>
            )}

            {/* Ears */}
            {!lowDetailLod && (
              <>
                <mesh position={[-0.1, -0.005, -0.005]} scale={[0.45, 0.9, 0.7]}>
                  <sphereGeometry args={[0.026, 8, 8]} />
                  <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.66} />
                </mesh>
                <mesh position={[0.1, -0.005, -0.005]} scale={[0.45, 0.9, 0.7]}>
                  <sphereGeometry args={[0.026, 8, 8]} />
                  <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.66} />
                </mesh>
              </>
            )}

            {/* Hairstyles */}
            {appearance.hairStyle === 'short_fade' && (
              <mesh position={[0, 0.048, -0.012]} scale={[0.95, 0.72, 0.98]}>
                <sphereGeometry args={[0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                {hairMat}
              </mesh>
            )}
            {appearance.hairStyle === 'buzz' && (
              <mesh position={[0, 0.025, -0.008]} scale={[0.93, 0.95, 0.98]}>
                <sphereGeometry args={[0.109, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                {hairMat}
              </mesh>
            )}
            {appearance.hairStyle === 'side_part' && (
              <group>
                <mesh position={[0, 0.052, -0.01]} scale={[0.98, 0.78, 1.04]}>
                  <sphereGeometry args={[0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
                  {hairMat}
                </mesh>
                <mesh position={[0.03, 0.1, 0.04]} rotation={[0.15, 0, -0.25]} scale={[1.1, 0.55, 0.9]}>
                  <sphereGeometry args={[0.068, 10, 8]} />
                  {hairMat}
                </mesh>
              </group>
            )}
            {appearance.hairStyle === 'curly_afro' && (
              <mesh position={[0, 0.055, -0.022]} scale={[1.18, 1.08, 1.15]}>
                <sphereGeometry args={[0.125, 14, 12]} />
                {hairMat}
              </mesh>
            )}
            {appearance.hairStyle === 'locs' && (
              <group>
                <mesh position={[0, 0.048, -0.012]} scale={[0.96, 0.74, 1.0]}>
                  <sphereGeometry args={[0.112, 12, 10]} />
                  {hairMat}
                </mesh>
                {[-0.08, -0.04, 0, 0.04, 0.08].map((lx, idx) => (
                  <mesh key={idx} position={[lx, -0.06, -0.085]} rotation={[0.15, 0, 0]}>
                    <capsuleGeometry args={[0.018, 0.16, 4, 6]} />
                    {hairMat}
                  </mesh>
                ))}
              </group>
            )}
            {appearance.hairStyle === 'long_waves' && (
              <group>
                <mesh position={[0, 0.048, -0.014]} scale={[1.02, 0.82, 1.04]}>
                  <sphereGeometry args={[0.115, 14, 10]} />
                  {hairMat}
                </mesh>
                <mesh position={[0, -0.1, -0.065]} scale={[1.12, 1.5, 0.72]}>
                  <capsuleGeometry args={[0.095, 0.16, 6, 10]} />
                  {hairMat}
                </mesh>
              </group>
            )}
            {appearance.hairStyle === 'sleek_bob' && (
              <group>
                <mesh position={[0, 0.045, -0.012]} scale={[1.03, 0.82, 1.05]}>
                  <sphereGeometry args={[0.115, 14, 10]} />
                  {hairMat}
                </mesh>
                <mesh position={[0, -0.04, -0.045]} scale={[1.1, 0.9, 0.85]}>
                  <cylinderGeometry args={[0.105, 0.12, 0.16, 12]} />
                  {hairMat}
                </mesh>
              </group>
            )}
            {appearance.hairStyle === 'high_ponytail' && (
              <group>
                <mesh position={[0, 0.042, -0.01]} scale={[0.96, 0.76, 1.0]}>
                  <sphereGeometry args={[0.112, 14, 10]} />
                  {hairMat}
                </mesh>
                <mesh position={[0, 0.04, -0.14]} rotation={[0.55, 0, 0]}>
                  <capsuleGeometry args={[0.042, 0.18, 6, 8]} />
                  {hairMat}
                </mesh>
              </group>
            )}
            {appearance.hairStyle === 'braids' && (
              <group>
                <mesh position={[0, 0.046, -0.012]} scale={[0.98, 0.76, 1.0]}>
                  <sphereGeometry args={[0.112, 12, 10]} />
                  {hairMat}
                </mesh>
                {[-0.075, 0.075].map((bx, idx) => (
                  <mesh key={idx} position={[bx, -0.1, -0.045]} rotation={[0.08, 0, 0]}>
                    <capsuleGeometry args={[0.022, 0.24, 4, 6]} />
                    {hairMat}
                  </mesh>
                ))}
              </group>
            )}

            {/* Police Cap / Gang Bandana / Sunglasses / Street Cap */}
            {showPoliceGear && (
              <group position={[0, 0.085, 0.01]}>
                <mesh>
                  <cylinderGeometry args={[0.115, 0.112, 0.06, 12]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.45} />
                </mesh>
                <mesh position={[0, -0.025, 0.095]} rotation={[0.12, 0, 0]}>
                  <cylinderGeometry args={[0.085, 0.085, 0.012, 10, 1, false, -Math.PI * 0.4, Math.PI * 0.8]} />
                  <meshStandardMaterial color="#020617" roughness={0.25} />
                </mesh>
              </group>
            )}
            {showGangBandana && (
              <mesh position={[0, 0.042, 0]}>
                <cylinderGeometry args={[0.112, 0.112, 0.045, 12]} />
                <meshStandardMaterial color="#dc2626" roughness={0.65} />
              </mesh>
            )}
            {appearance.accessory === 'sunglasses' && !lowDetailLod && (
              <group position={[0, 0.015, 0.104]}>
                <mesh position={[-0.036, 0, 0]}>
                  <boxGeometry args={[0.055, 0.028, 0.018]} />
                  <meshStandardMaterial color="#09090b" metalness={0.92} roughness={0.08} />
                </mesh>
                <mesh position={[0.036, 0, 0]}>
                  <boxGeometry args={[0.055, 0.028, 0.018]} />
                  <meshStandardMaterial color="#09090b" metalness={0.92} roughness={0.08} />
                </mesh>
                <mesh>
                  <boxGeometry args={[0.025, 0.01, 0.014]} />
                  <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
            )}
            {appearance.accessory === 'cap' && !showPoliceGear && (
              <group position={[0, 0.082, 0.01]}>
                <mesh>
                  <sphereGeometry args={[0.115, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  <meshStandardMaterial color="#18181b" roughness={0.6} />
                </mesh>
                <mesh position={[0, -0.008, 0.1]} rotation={[0.1, 0, 0]} scale={[1.1, 0.2, 1.0]}>
                  <cylinderGeometry args={[0.085, 0.085, 0.03, 10, 1, false, -Math.PI * 0.4, Math.PI * 0.8]} />
                  <meshStandardMaterial color="#18181b" roughness={0.6} />
                </mesh>
              </group>
            )}
          </group>

          {/* LEFT ARM (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand) */}
          <group ref={lShoulderRef} position={[-props.shoulderW, 0.47, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow={!lowDetailLod}>
              <capsuleGeometry args={[props.limbRadius * 0.84, 0.17, 4, 8]} />
              <meshStandardMaterial map={topTex} color={armUpperColor} roughness={0.72} />
            </mesh>
            <group ref={lElbowRef} position={[0, -0.26, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow={!lowDetailLod}>
                <capsuleGeometry args={[props.limbRadius * 0.72, 0.17, 4, 8]} />
                <meshStandardMaterial
                  map={showShortSleeves ? skinTex : topTex}
                  color={armLowerColor}
                  roughness={0.68}
                />
              </mesh>
              {/* Sculpted Hand + Fingers */}
              <group position={[0, -0.25, 0.01]}>
                <mesh scale={[0.75, 1.05, 0.55]}>
                  <sphereGeometry args={[0.038, 8, 8]} />
                  <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.65} />
                </mesh>
                {!lowDetailLod && (
                  <mesh position={[0, -0.038, 0.008]} scale={[0.7, 1.1, 0.45]}>
                    <boxGeometry args={[0.042, 0.042, 0.025]} />
                    <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.65} />
                  </mesh>
                )}
              </group>
            </group>
          </group>

          {/* RIGHT ARM + Smartphone / Weapon */}
          <group ref={rShoulderRef} position={[props.shoulderW, 0.47, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow={!lowDetailLod}>
              <capsuleGeometry args={[props.limbRadius * 0.84, 0.17, 4, 8]} />
              <meshStandardMaterial map={topTex} color={armUpperColor} roughness={0.72} />
            </mesh>
            <group ref={rElbowRef} position={[0, -0.26, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow={!lowDetailLod}>
                <capsuleGeometry args={[props.limbRadius * 0.72, 0.17, 4, 8]} />
                <meshStandardMaterial
                  map={showShortSleeves ? skinTex : topTex}
                  color={armLowerColor}
                  roughness={0.68}
                />
              </mesh>
              {/* Sculpted Hand + Fingers */}
              <group position={[0, -0.25, 0.01]}>
                <mesh scale={[0.75, 1.05, 0.55]}>
                  <sphereGeometry args={[0.038, 8, 8]} />
                  <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.65} />
                </mesh>
                {!lowDetailLod && (
                  <mesh position={[0, -0.038, 0.008]} scale={[0.7, 1.1, 0.45]}>
                    <boxGeometry args={[0.042, 0.042, 0.025]} />
                    <meshStandardMaterial map={skinTex} color={appearance.skinTone} roughness={0.65} />
                  </mesh>
                )}
                {/* Smartphone prop when using phone */}
                <mesh ref={phonePropRef} visible={false} position={[0, -0.04, 0.03]}>
                  <boxGeometry args={[0.055, 0.11, 0.01]} />
                  <meshStandardMaterial
                    color="#0f172a"
                    emissive="#38bdf8"
                    emissiveIntensity={1.2}
                    roughness={0.15}
                  />
                </mesh>
                {/* Weapon Mount */}
                {weaponId && (
                  <group position={[0, -0.03, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
                    <mesh>
                      <boxGeometry
                        args={
                          weaponId === 'pistol'
                            ? [0.048, 0.22, 0.1]
                            : weaponId === 'rifle'
                              ? [0.06, 0.56, 0.12]
                              : [0.075, 0.5, 0.13]
                        }
                      />
                      <meshStandardMaterial
                        color={weaponId === 'shotgun' ? '#78350f' : '#334155'}
                        metalness={0.8}
                        roughness={0.25}
                      />
                    </mesh>
                    {muzzleFlashRef && (
                      <mesh
                        ref={flashMeshRef}
                        visible={false}
                        position={[0, weaponId === 'pistol' ? 0.18 : 0.35, 0.02]}
                      >
                        <sphereGeometry args={[0.12, 8, 8]} />
                        <meshBasicMaterial color="#fde047" />
                      </mesh>
                    )}
                  </group>
                )}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

interface PlayerModelProps {
  appearance: HumanAppearance;
  weaponId: WeaponId;
  aimingRef: React.MutableRefObject<boolean>;
  muzzleFlashRef: React.MutableRefObject<boolean>;
  walkPhaseRef: React.MutableRefObject<number>;
  speedRef: React.MutableRefObject<number>;
  visible: boolean;
}

export const PlayerModel: React.FC<PlayerModelProps> = ({
  appearance,
  weaponId,
  aimingRef,
  muzzleFlashRef,
  walkPhaseRef,
  speedRef,
  visible,
}) => {
  const poseRef = useRef<HumanAnimPose>('idle');

  useFrame(() => {
    if (!visible) return;
    if (aimingRef.current) {
      poseRef.current = 'aim';
    } else if (speedRef.current > 7.5) {
      poseRef.current = 'sprint';
    } else if (speedRef.current > 0.35) {
      poseRef.current = 'walk';
    } else {
      poseRef.current = 'idle';
    }
  });

  return (
    <ArticulatedHuman
      appearance={appearance}
      poseRef={poseRef}
      phaseRef={walkPhaseRef}
      speedRef={speedRef}
      weaponId={weaponId}
      muzzleFlashRef={muzzleFlashRef}
      visible={visible}
    />
  );
};

export const NpcModel: React.FC<{
  npc: NpcState;
  quality: GraphicsQuality;
  distanceSq: number;
}> = ({ npc, quality, distanceSq }) => {
  const poseRef = useRef<HumanAnimPose>('idle');
  const phaseRef = useRef(npc.walkPhase);
  const speedRef = useRef(npc.speed);
  const hitFlashRef = useRef(npc.hitFlash);
  const hpGroupRef = useRef<THREE.Group>(null);
  const hpFillRef = useRef<THREE.Mesh>(null);

  const lowDetailLod = quality === 'low' || distanceSq > 42 * 42;

  useFrame(() => {
    phaseRef.current = npc.walkPhase;
    speedRef.current = npc.speed;
    hitFlashRef.current = npc.hitFlash;

    if (npc.state === 'dead') poseRef.current = 'dead';
    else if (npc.state === 'flee') poseRef.current = 'flee';
    else if (npc.state === 'attack') poseRef.current = 'aim';
    else if (npc.state === 'chase') poseRef.current = 'sprint';
    else if (npc.state === 'jog') poseRef.current = 'run';
    else if (npc.state === 'sit') poseRef.current = 'sit';
    else if (npc.state === 'phone') poseRef.current = 'phone';
    else if (npc.state === 'talk') poseRef.current = 'talk';
    else if (npc.state === 'walk') poseRef.current = 'walk';
    else poseRef.current = 'idle';

    const dead = npc.state === 'dead';
    const ratio = Math.max(0, npc.health / npc.maxHealth);
    if (hpGroupRef.current && hpFillRef.current) {
      hpGroupRef.current.visible = !dead && (npc.kind !== 'civilian' || ratio < 0.99);
      hpFillRef.current.scale.x = Math.max(0.02, ratio);
      hpFillRef.current.position.x = -(0.66 * (1 - ratio)) * 0.5;
    }
  });

  return (
    <group>
      <ArticulatedHuman
        appearance={npc.appearance}
        poseRef={poseRef}
        phaseRef={phaseRef}
        speedRef={speedRef}
        hitFlashRef={hitFlashRef}
        weaponId={npc.kind === 'civilian' ? undefined : 'pistol'}
        showPoliceGear={npc.kind === 'police'}
        showGangBandana={npc.kind === 'gang'}
        lowDetailLod={lowDetailLod}
      />
      <group ref={hpGroupRef} position={[0, 2.02, 0]} visible={npc.kind !== 'civilian'}>
        <mesh>
          <planeGeometry args={[0.7, 0.085]} />
          <meshBasicMaterial color="#09090b" side={THREE.DoubleSide} />
        </mesh>
        <mesh ref={hpFillRef} position={[0, 0, 0.01]}>
          <planeGeometry args={[0.66, 0.055]} />
          <meshBasicMaterial
            color={npc.kind === 'police' ? '#3b82f6' : '#ef4444'}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
};
