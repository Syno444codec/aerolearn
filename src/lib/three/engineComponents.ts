import * as THREE from 'three';
import {
  createAcousticLinerTexture,
  createEngineCowlTexture,
  createInconelExhaustTexture,
  createSpinnerSwirlTexture,
  createSweptFanBladeGeometry,
} from '../repairBayScene';
import { EngineComponentSpec, EngineModelSpec } from '../../types/aerolearn';

/**
 * Shared procedural Three.js sub-assembly mesh builder reused by BOTH
 * the 3D Engine Lab (`EngineLabView`) and Level 2 Build the Engine (`BuildEngineGameView`).
 * Avoids duplicating procedural geometry builders or inventing unverified GLB assets.
 */
export function buildProceduralComponentMesh(
  comp: EngineComponentSpec,
  engine: EngineModelSpec,
  sectionCut: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = comp.id;
  group.userData.componentId = comp.id;

  const brushedMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color(comp.colorHex),
    metalness: 0.88,
    roughness: 0.24,
  });

  const darkAlloy = new THREE.MeshStandardMaterial({
    color: 0x1a222d,
    metalness: 0.84,
    roughness: 0.36,
  });

  const warmCombustor = new THREE.MeshStandardMaterial({
    color: 0x9a5b38,
    emissive: 0x451a03,
    emissiveIntensity: 0.26,
    metalness: 0.68,
    roughness: 0.38,
  });

  const casingMat = new THREE.MeshStandardMaterial({
    map: createEngineCowlTexture(4),
    metalness: 0.72,
    roughness: 0.36,
    side: THREE.DoubleSide,
  });

  const phiLength = sectionCut ? Math.PI * 1.15 : Math.PI * 2;
  const phiStart = sectionCut ? Math.PI * 0.45 : 0;

  switch (comp.partType) {
    case 'fan': {
      // Swirled matte-charcoal spinner cone
      const spinnerGeo = new THREE.ConeGeometry(0.32, 0.68, 32);
      spinnerGeo.rotateZ(Math.PI / 2);
      const spinnerMat = new THREE.MeshStandardMaterial({
        map: createSpinnerSwirlTexture(4),
        metalness: 0.52,
        roughness: 0.32,
      });
      const spinner = new THREE.Mesh(spinnerGeo, spinnerMat);
      spinner.position.x = -2.15;
      group.add(spinner);

      // Hub disk
      const hubGeo = new THREE.CylinderGeometry(0.34, 0.36, 0.28, 32);
      hubGeo.rotateZ(Math.PI / 2);
      const hub = new THREE.Mesh(hubGeo, brushedMetal);
      hub.position.x = -1.78;
      group.add(hub);

      // Swept wide-chord titanium fan blades
      const bladeCount = engine.id === 'ge90-115b' ? 22 : 20;
      const bladeGeo = createSweptFanBladeGeometry();
      for (let i = 0; i < bladeCount; i++) {
        const angle = (i / bladeCount) * Math.PI * 2;
        const blade = new THREE.Mesh(bladeGeo, brushedMetal);
        blade.position.set(-1.78, Math.cos(angle) * 0.73, Math.sin(angle) * 0.73);
        blade.rotation.x = angle;
        blade.rotation.y = 0.36;
        group.add(blade);
      }

      // Outer fan cowl + inner perforated acoustic liner + polished anti-ice lip
      const cowlGeo = new THREE.CylinderGeometry(
        1.22,
        1.24,
        1.05,
        40,
        1,
        true,
        phiStart,
        phiLength
      );
      cowlGeo.rotateZ(Math.PI / 2);
      const cowl = new THREE.Mesh(cowlGeo, casingMat);
      cowl.position.x = -1.72;
      group.add(cowl);

      const linerGeo = new THREE.CylinderGeometry(
        1.18,
        1.2,
        1.03,
        40,
        1,
        true,
        phiStart,
        phiLength
      );
      linerGeo.rotateZ(Math.PI / 2);
      const linerMat = new THREE.MeshStandardMaterial({
        map: createAcousticLinerTexture(4),
        roughness: 0.78,
        metalness: 0.16,
        side: THREE.BackSide,
      });
      const liner = new THREE.Mesh(linerGeo, linerMat);
      liner.position.x = -1.72;
      group.add(liner);

      const lipGeo = new THREE.TorusGeometry(
        1.22,
        0.045,
        14,
        48,
        sectionCut ? Math.PI * 1.15 : Math.PI * 2
      );
      const lip = new THREE.Mesh(
        lipGeo,
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.14 })
      );
      lip.rotation.y = Math.PI / 2;
      if (sectionCut) lip.rotation.x = -Math.PI * 0.08;
      lip.position.x = -2.24;
      group.add(lip);

      group.userData.spinAxis = 'x';
      break;
    }

    case 'compressor': {
      const stages = 6;
      for (let s = 0; s < stages; s++) {
        const radius = 0.72 - s * 0.045;
        const xPos = -1.05 + s * 0.24;
        const diskGeo = new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, 0.12, 24);
        diskGeo.rotateZ(Math.PI / 2);
        const disk = new THREE.Mesh(diskGeo, darkAlloy);
        disk.position.x = xPos;
        group.add(disk);

        const blades = 16;
        const bladeGeo = new THREE.BoxGeometry(0.04, radius * 0.45, 0.08);
        for (let b = 0; b < blades; b++) {
          const ang = (b / blades) * Math.PI * 2;
          const bl = new THREE.Mesh(bladeGeo, brushedMetal);
          bl.position.set(xPos, Math.cos(ang) * radius * 0.78, Math.sin(ang) * radius * 0.78);
          bl.rotation.x = ang;
          bl.rotation.y = 0.25;
          group.add(bl);
        }
      }

      const compCaseGeo = new THREE.CylinderGeometry(
        0.76,
        0.56,
        1.42,
        32,
        1,
        true,
        phiStart,
        phiLength
      );
      compCaseGeo.rotateZ(Math.PI / 2);
      const compCase = new THREE.Mesh(compCaseGeo, casingMat);
      compCase.position.x = -0.45;
      group.add(compCase);
      group.userData.spinAxis = 'x';
      break;
    }

    case 'combustor': {
      const innerGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.86, 28, 1, true);
      innerGeo.rotateZ(Math.PI / 2);
      const inner = new THREE.Mesh(innerGeo, darkAlloy);
      inner.position.x = 0.58;
      group.add(inner);

      const linerGeo = new THREE.CylinderGeometry(
        0.52,
        0.54,
        0.82,
        32,
        1,
        true,
        phiStart,
        phiLength
      );
      linerGeo.rotateZ(Math.PI / 2);
      const liner = new THREE.Mesh(linerGeo, warmCombustor);
      liner.position.x = 0.58;
      group.add(liner);

      // Fuel nozzle manifold bosses
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        if (sectionCut && Math.sin(ang) > 0.25) continue;
        const nozzleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10);
        const noz = new THREE.Mesh(nozzleGeo, brushedMetal);
        noz.position.set(0.24, Math.cos(ang) * 0.54, Math.sin(ang) * 0.54);
        noz.rotation.z = ang;
        group.add(noz);
      }
      break;
    }

    case 'turbine': {
      const tStages = 4;
      for (let t = 0; t < tStages; t++) {
        const r = 0.52 + t * 0.08;
        const xPos = 1.2 + t * 0.26;
        const tDiskGeo = new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.11, 24);
        tDiskGeo.rotateZ(Math.PI / 2);
        const tDisk = new THREE.Mesh(tDiskGeo, darkAlloy);
        tDisk.position.x = xPos;
        group.add(tDisk);

        const blades = 18;
        const tbGeo = new THREE.BoxGeometry(0.04, r * 0.48, 0.09);
        for (let b = 0; b < blades; b++) {
          const ang = (b / blades) * Math.PI * 2;
          const tb = new THREE.Mesh(tbGeo, brushedMetal);
          tb.position.set(xPos, Math.cos(ang) * r * 0.78, Math.sin(ang) * r * 0.78);
          tb.rotation.x = ang;
          tb.rotation.y = -0.3;
          group.add(tb);
        }
      }
      const tCaseGeo = new THREE.CylinderGeometry(
        0.56,
        0.82,
        1.1,
        32,
        1,
        true,
        phiStart,
        phiLength
      );
      tCaseGeo.rotateZ(Math.PI / 2);
      const tCase = new THREE.Mesh(tCaseGeo, casingMat);
      tCase.position.x = 1.58;
      group.add(tCase);
      group.userData.spinAxis = 'x';
      break;
    }

    case 'nozzle': {
      const inconelMat = new THREE.MeshStandardMaterial({
        map: createInconelExhaustTexture(4),
        metalness: 0.88,
        roughness: 0.3,
        side: THREE.DoubleSide,
      });
      const outerNozGeo = new THREE.CylinderGeometry(
        0.76,
        0.52,
        0.96,
        36,
        1,
        true,
        phiStart,
        phiLength
      );
      outerNozGeo.rotateZ(Math.PI / 2);
      const outerNoz = new THREE.Mesh(outerNozGeo, inconelMat);
      outerNoz.position.x = 2.55;
      group.add(outerNoz);

      const plugGeo = new THREE.ConeGeometry(0.32, 0.95, 28);
      plugGeo.rotateZ(-Math.PI / 2);
      const plug = new THREE.Mesh(plugGeo, inconelMat);
      plug.position.x = 2.65;
      group.add(plug);
      break;
    }

    case 'gearbox': {
      const boxGeo = new THREE.BoxGeometry(0.68, 0.34, 0.54);
      const box = new THREE.Mesh(boxGeo, brushedMetal);
      box.position.set(-0.6, -1.08, 0);
      group.add(box);

      const towerGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.62, 12);
      const tower = new THREE.Mesh(towerGeo, darkAlloy);
      tower.position.set(-0.6, -0.68, 0);
      group.add(tower);
      break;
    }

    case 'fuel': {
      const hmuGeo = new THREE.BoxGeometry(0.45, 0.28, 0.28);
      const hmu = new THREE.Mesh(hmuGeo, brushedMetal);
      hmu.position.set(-0.3, 0.95, 0.35);
      group.add(hmu);

      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.3, 0.95, 0.35),
        new THREE.Vector3(0.0, 0.85, 0.45),
        new THREE.Vector3(0.24, 0.58, 0.15),
      ]);
      const pipeGeo = new THREE.TubeGeometry(pipeCurve, 16, 0.035, 8, false);
      const pipe = new THREE.Mesh(pipeGeo, brushedMetal);
      group.add(pipe);
      break;
    }

    case 'oil': {
      const tankGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.52, 16);
      const tank = new THREE.Mesh(tankGeo, brushedMetal);
      tank.position.set(-0.5, 0.72, -0.68);
      group.add(tank);

      const lineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.5, 0.52, -0.68),
        new THREE.Vector3(-0.6, 0.2, -0.55),
        new THREE.Vector3(-0.6, -0.4, -0.2),
      ]);
      const lineGeo = new THREE.TubeGeometry(lineCurve, 12, 0.03, 8, false);
      const line = new THREE.Mesh(lineGeo, darkAlloy);
      group.add(line);
      break;
    }

    case 'ignition': {
      const exciterGeo = new THREE.BoxGeometry(0.34, 0.22, 0.18);
      const exciter = new THREE.Mesh(exciterGeo, brushedMetal);
      exciter.position.set(0.35, -0.82, -0.52);
      group.add(exciter);

      const leadCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.35, -0.72, -0.52),
        new THREE.Vector3(0.48, -0.58, -0.4),
        new THREE.Vector3(0.52, -0.5, -0.15),
      ]);
      const leadGeo = new THREE.TubeGeometry(leadCurve, 12, 0.025, 8, false);
      const lead = new THREE.Mesh(leadGeo, darkAlloy);
      group.add(lead);
      break;
    }

    case 'propeller': {
      const propHubGeo = new THREE.ConeGeometry(0.24, 0.52, 20);
      propHubGeo.rotateZ(Math.PI / 2);
      const propHub = new THREE.Mesh(propHubGeo, brushedMetal);
      propHub.position.x = -2.25;
      group.add(propHub);

      const pBladeGeo = new THREE.BoxGeometry(0.05, 1.35, 0.14);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const pBlade = new THREE.Mesh(pBladeGeo, darkAlloy);
        pBlade.position.set(-2.05, Math.cos(ang) * 0.72, Math.sin(ang) * 0.72);
        pBlade.rotation.x = ang;
        pBlade.rotation.y = 0.28;
        group.add(pBlade);
      }
      group.userData.spinAxis = 'x';
      break;
    }

    case 'cylinders': {
      const crankcaseGeo = new THREE.BoxGeometry(1.4, 0.55, 0.65);
      const crankcase = new THREE.Mesh(crankcaseGeo, darkAlloy);
      crankcase.position.set(-0.2, 0, 0);
      group.add(crankcase);

      const cylGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.52, 16);
      cylGeo.rotateX(Math.PI / 2);
      const positions = [
        [-0.6, 0.08, 0.52],
        [0.15, 0.08, 0.52],
        [-0.45, 0.08, -0.52],
        [0.3, 0.08, -0.52],
      ];
      positions.forEach(([x, y, z]) => {
        const cyl = new THREE.Mesh(cylGeo, brushedMetal);
        cyl.position.set(x, y, z);
        group.add(cyl);
      });
      break;
    }
  }

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.componentId = comp.id;
    }
  });

  return group;
}
