import * as THREE from 'https://esm.sh/three@0.160.0';
import { OrbitControls } from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { OBJLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/MTLLoader.js';
import { FBXLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/FBXLoader.js';

(() => {
  const host = document.getElementById('skin-model-viewer');
  const status = document.getElementById('skin-model-status');
  const reset = document.getElementById('skin-model-reset');
  if (!host || !status) return;
  let renderer, scene, camera, controls, model, ready = false, frame = 0;
  let skinMaterial = null, faceMaterial = null;
  const skinMaterials = new Set();
  const faceParts = { eyes: [], mouth: [] };
  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle('text-red-300', error);
    status.classList.toggle('text-emerald-300', !error);
  };
  function resize() {
    if (!renderer || !host.clientWidth || !host.clientHeight) return;
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function init() {
    if (ready) { resize(); return; }
    ready = true;
    try {
      scene = new THREE.Scene();
      scene.background = new THREE.Color('#151a20');
      camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 2.1, 7.5);
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      host.replaceChildren(renderer.domElement);
      renderer.domElement.setAttribute('aria-label', 'Aperçu 3D du personnage AR2');
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.target.set(0, 1.9, 0);
      controls.minDistance = 3.5;
      controls.maxDistance = 12;
      controls.maxPolarAngle = Math.PI * 0.88;
      scene.add(new THREE.HemisphereLight(0xdce8ff, 0x43382f, 2.0));
      const key = new THREE.DirectionalLight(0xffffff, 2.4);
      key.position.set(-4, 7, 5);
      key.castShadow = true;
      scene.add(key);
      const fill = new THREE.DirectionalLight(0x9db8df, 0.8);
      fill.position.set(4, 3, -4);
      scene.add(fill);
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(3, 64),
        new THREE.MeshStandardMaterial({ color: '#202832', roughness: 0.95 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.025;
      floor.receiveShadow = true;
      scene.add(floor);
      const grid = new THREE.GridHelper(6, 24, 0x43505f, 0x303b48);
      grid.position.y = -0.015;
      scene.add(grid);
      const base = new URL('./models/', import.meta.url);
      const loadObjModel = (prefix, onLoaded, onError) => {
        new MTLLoader().setPath(base.href).load(prefix + '.mtl', materials => {
          materials.preload();
          new OBJLoader().setMaterials(materials).setPath(base.href).load(prefix + '.obj', onLoaded, undefined, onError);
        }, undefined, onError);
      };
      const attachModel = (object, sourceLabel) => {
        model = object;
        skinMaterials.clear();
        skinMaterial = null;
        faceMaterial = null;
        faceParts.eyes.length = 0;
        faceParts.mouth.length = 0;
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        model.position.sub(center);
        model.position.y += size.y / 2;
        model.traverse(child => {
          if (!child.isMesh) return;
          const meshName = (child.name || '').toLowerCase();
          if (meshName.includes('eye')) faceParts.eyes.push(child);
          if (meshName.includes('mouth')) faceParts.mouth.push(child);
          const isR6BodyPart = /head|torso|left.?arm|right.?arm|left.?leg|right.?leg|arm|leg/i.test(meshName);
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          for (const material of materials) {
            if (!material) continue;
            const materialName = (material.name || '').toLowerCase();
            if (materialName === 'skin' || (isR6BodyPart && materialName !== 'face')) {
              skinMaterials.add(material);
              if (!skinMaterial) skinMaterial = material;
            }
            if (materialName === 'face') faceMaterial = material;
          }
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            const meshMaterials = Array.isArray(child.material) ? child.material : [child.material];
            meshMaterials.forEach(material => { if (material) material.side = THREE.DoubleSide; });
          }
        });
        if (skinMaterials.size === 0 && skinMaterial) skinMaterials.add(skinMaterial);
        scene.add(model);
        controls.target.set(0, size.y * 0.49, 0);
        camera.position.set(0, size.y * 0.54, size.y * 2.05);
        controls.update();
        setStatus(sourceLabel + ' · glisse pour tourner · molette pour zoomer');
        resize();
      };
      // Charge le véritable rig R6 FBX ajouté dans le dépôt.
      const fbxDirectory = new URL('../roblox-r6/source/roblox-r6-rigged/source/', import.meta.url).href;
      const textureUrl = new URL('../roblox-r6/source/roblox-r6-rigged/textures/Head1_diff.png', import.meta.url).href;
      const fbxManager = new THREE.LoadingManager();
      fbxManager.setURLModifier(url => url.toLowerCase().includes('head1_diff.png') ? textureUrl : url);
      const fbxLoader = new FBXLoader(fbxManager);
      fbxLoader.setPath(fbxDirectory);
      fbxLoader.load('r6_rigged.fbx', object => {
        attachModel(object, 'Véritable modèle R6 chargé');
      }, undefined, error => {
        console.error('[Skin Creator] Le FBX R6 n’a pas pu être chargé ; le modèle OBJ de secours va être utilisé.', error);
        loadObjModel('roblox-r6', object => {
          attachModel(object, 'Rig R6 Roblox chargé');
        }, () => {
          loadObjModel('ar2-player-base', object => {
            attachModel(object, 'Modèle provisoire chargé');
          }, () => setStatus('Impossible de charger le modèle R6 ou le modèle provisoire.', true));
        });
      });
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      window.addEventListener('resize', resize);
      const animate = () => {
        frame = requestAnimationFrame(animate);
        controls?.update();
        renderer?.render(scene, camera);
      };
      animate();
      if (reset) reset.addEventListener('click', () => {
        if (!camera || !controls) return;
        camera.position.set(0, 2.1, 7.5);
        controls.target.set(0, 1.9, 0);
        controls.update();
      });
    } catch (error) {
      console.error('[Skin Creator]', error);
      setStatus('Le navigateur ne peut pas initialiser l’aperçu 3D.', true);
    }
  }
  const controlsPanel = document.getElementById('skincreator-controls');
  if (controlsPanel) {
    const customColor = document.getElementById('skin-custom-color');
    if (customColor) customColor.addEventListener('input', () => {
      if (!skinMaterials.size) return;
      skinMaterials.forEach(material => { material.color.set(customColor.value); material.needsUpdate = true; });
      controlsPanel.querySelectorAll('[data-skin-color]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    });
    controlsPanel.addEventListener('click', event => {
      const skinButton = event.target.closest('[data-skin-color]');
      if (skinButton && skinMaterials.size) {
        skinMaterials.forEach(material => { material.color.set(skinButton.dataset.skinColor); material.needsUpdate = true; });
        if (customColor) customColor.value = skinButton.dataset.skinColor;
        controlsPanel.querySelectorAll('[data-skin-color]').forEach(button => button.setAttribute('aria-pressed', String(button === skinButton)));
      }
      const faceButton = event.target.closest('[data-face-style]');
      if (faceButton) {
        const style = faceButton.dataset.faceStyle;
        const scaleFacePart = (mesh, scaleX, scaleY) => {
          // OBJ vertices are stored in model coordinates, so compensate the
          // mesh position to scale facial details around their own center.
          if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
          const center = mesh.geometry.boundingBox.getCenter(new THREE.Vector3());
          mesh.scale.set(scaleX, scaleY, 1);
          mesh.position.set(center.x * (1 - scaleX), center.y * (1 - scaleY), 0);
        };
        faceParts.eyes.forEach(eye => {
          scaleFacePart(eye, 1, style === 'closed' ? 0.18 : 1);
        });
        faceParts.mouth.forEach(mouth => {
          scaleFacePart(mouth, style === 'smile' ? 1.15 : 1, style === 'smile' ? 1.65 : 1);
        });
        if (faceMaterial) faceMaterial.color.set(style === 'classic' ? '#17110e' : '#21130f');
        controlsPanel.querySelectorAll('[data-face-style]').forEach(button => button.setAttribute('aria-pressed', String(button === faceButton)));
      }
    });
  }
  const section = document.getElementById('skincreator-section');
  if (!section) return;
  const visibility = new MutationObserver(() => {
    if (!section.classList.contains('hidden')) init();
  });
  visibility.observe(section, { attributes: true, attributeFilter: ['class'] });
  if (!section.classList.contains('hidden')) init();
})();
