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
  let faceMaterial = null;
  let originalFaceTexture = null;
  let faceTextureCanvas = null;
  let faceTextureContext = null;
  let faceTexturePixels = null;
  let recoloredFaceTexture = null;
  let selectedSkinColor = '#a96f4d';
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
        faceMaterial = null;
        faceParts.eyes.length = 0;
        faceParts.mouth.length = 0;
        // Recentrage et mise à l'échelle à partir des vrais volumes du FBX.
        model.updateMatrixWorld(true);
        const initialBounds = new THREE.Box3().setFromObject(model);
        const initialSize = initialBounds.getSize(new THREE.Vector3());
        const sourceHeight = initialSize.y > 0.001
          ? initialSize.y
          : Math.max(initialSize.x, initialSize.y, initialSize.z, 1);
        model.scale.setScalar(3.5 / sourceHeight);
        model.updateMatrixWorld(true);
        const normalizedBounds = new THREE.Box3().setFromObject(model);
        const normalizedCenter = normalizedBounds.getCenter(new THREE.Vector3());
        model.position.x -= normalizedCenter.x;
        model.position.z -= normalizedCenter.z;
        model.position.y -= normalizedBounds.min.y;
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        model.traverse(child => {
          if (!child.isMesh) return;
          const meshName = (child.name || '').toLowerCase();
          if (meshName.includes('eye')) faceParts.eyes.push(child);
          if (meshName.includes('mouth')) faceParts.mouth.push(child);
          const isHeadMesh = /head/i.test(meshName);
          const isR6BodyPart = /head|torso|left.?arm|right.?arm|left.?leg|right.?leg|arm|leg|body/i.test(meshName);
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          for (const material of materials) {
            if (!material) continue;
            const materialName = (material.name || '').toLowerCase();
            // Dans le FBX fourni, le matériau de la tête s'appelle « Head »,
            // pas « Face ». Il porte la texture du visage et son masque alpha.
            if (isHeadMesh || materialName === 'head' || materialName === 'face') {
              faceMaterial = material;
            } else if (isR6BodyPart) {
              skinMaterials.add(material);
            }
          }
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            const meshMaterials = Array.isArray(child.material) ? child.material : [child.material];
            meshMaterials.forEach(material => {
              if (!material) return;
              // Le FBX exporté peut marquer le matériau de la tête comme transparent.
              // On conserve sa texture faciale, mais on force un rendu opaque.
              material.transparent = false;
              material.opacity = 1;
              material.alphaTest = 0;
              // Le FBX référence Head1_diff.png aussi comme alpha_texture.
              // Ce masque provoque une transparence erronée sur la tête.
              if (/head/i.test((child.name || '').toLowerCase()) && material.alphaMap) {
                material.alphaMap = null;
              }
              material.depthWrite = true;
              material.side = THREE.DoubleSide;
              material.needsUpdate = true;
            });
          }
        });
        // Fallback si les noms des meshes FBX sont génériques.
        if (skinMaterials.size === 0) {
          model.traverse(child => {
            if (!child.isMesh || /eye|mouth|brow|lash/i.test((child.name || '').toLowerCase())) return;
            const materials = Array.isArray(child.material) ? child.material : [child.material];
            materials.forEach(material => {
              if (material && (material.name || '').toLowerCase() !== 'face' && material.color) skinMaterials.add(material);
            });
          });
        }
        applySkinColor(selectedSkinColor);
        scene.add(model);
        resize();
        const target = new THREE.Vector3(0, size.y * 0.5, 0);
        controls.target.copy(target);
        const sphere = bounds.getBoundingSphere(new THREE.Sphere());
        const verticalFov = THREE.MathUtils.degToRad(camera.fov);
        const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
        const limitingFov = Math.max(0.1, Math.min(verticalFov, horizontalFov));
        const cameraDistance = Math.max(4.5, sphere.radius / Math.sin(limitingFov / 2) * 1.2);
        camera.near = 0.01;
        camera.far = Math.max(100, cameraDistance * 10);
        camera.position.set(0, target.y + size.y * 0.06, cameraDistance);
        camera.updateProjectionMatrix();
        controls.minDistance = 2.5;
        controls.maxDistance = 30;
        controls.update();
        setStatus(sourceLabel + ' · cadrage automatique · glisse pour tourner · molette pour zoomer');
      };
      // Charge le véritable rig R6 FBX ajouté dans le dépôt.
      const fbxDirectory = new URL('../roblox-r6/source/roblox-r6-rigged/source/', import.meta.url).href;
      const textureUrl = new URL('../roblox-r6/source/roblox-r6-rigged/textures/Head1_diff.png', import.meta.url).href;
      const fbxManager = new THREE.LoadingManager();
      fbxManager.setURLModifier(url => url.toLowerCase().includes('head1_diff.png') ? textureUrl : url);
      const fbxLoader = new FBXLoader(fbxManager);
      fbxLoader.setPath(fbxDirectory);
      setStatus('Chargement du véritable modèle R6…');
      fbxLoader.load('r6_rigged.fbx', object => {
        attachModel(object, 'Véritable modèle R6 chargé');
      }, undefined, error => {
        console.error('[Skin Creator] Échec du chargement du FBX R6.', error);
        const reason = error && error.message ? error.message : 'erreur inconnue (voir la console du navigateur)';
        setStatus('Échec du modèle R6 : ' + reason, true);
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
  function recolorFaceTexture(color) {
    if (!faceMaterial || !faceMaterial.map || !faceMaterial.map.image) return;
    const sourceTexture = faceMaterial.map;
    const sourceImage = sourceTexture.image;
    const width = sourceImage.naturalWidth || sourceImage.videoWidth || sourceImage.width;
    const height = sourceImage.naturalHeight || sourceImage.videoHeight || sourceImage.height;
    if (!width || !height) return;
    try {
      if (!faceTextureCanvas) {
        faceTextureCanvas = document.createElement('canvas');
        faceTextureCanvas.width = width;
        faceTextureCanvas.height = height;
        faceTextureContext = faceTextureCanvas.getContext('2d', { willReadFrequently: true });
        faceTextureContext.drawImage(sourceImage, 0, 0, width, height);
        faceTexturePixels = faceTextureContext.getImageData(0, 0, width, height);
        originalFaceTexture = sourceTexture;
        recoloredFaceTexture = new THREE.CanvasTexture(faceTextureCanvas);
        recoloredFaceTexture.colorSpace = sourceTexture.colorSpace;
        recoloredFaceTexture.flipY = sourceTexture.flipY;
        recoloredFaceTexture.wrapS = sourceTexture.wrapS;
        recoloredFaceTexture.wrapT = sourceTexture.wrapT;
        recoloredFaceTexture.repeat.copy(sourceTexture.repeat);
        recoloredFaceTexture.offset.copy(sourceTexture.offset);
        recoloredFaceTexture.center.copy(sourceTexture.center);
        recoloredFaceTexture.rotation = sourceTexture.rotation;
        recoloredFaceTexture.channel = sourceTexture.channel;
        recoloredFaceTexture.anisotropy = sourceTexture.anisotropy;
        faceMaterial.map = recoloredFaceTexture;
      }
      const pixels = new Uint8ClampedArray(faceTexturePixels.data);
      const hex = color.replace('#', '');
      const red = parseInt(hex.slice(0, 2), 16);
      const green = parseInt(hex.slice(2, 4), 16);
      const blue = parseInt(hex.slice(4, 6), 16);
      for (let i = 0; i < pixels.length; i += 4) {
        const luminance = 0.299 * faceTexturePixels.data[i]
          + 0.587 * faceTexturePixels.data[i + 1]
          + 0.114 * faceTexturePixels.data[i + 2];
        // Conserve les traits très sombres du visage (yeux et bouche).
        if (luminance < 75) continue;
        // La texture d'origine est un masque gris : on la teinte comme le corps,
        // en gardant seulement ses légères variations d'ombrage.
        const shade = Math.max(0.82, Math.min(1.08, luminance / 160));
        pixels[i] = Math.round(red * shade);
        pixels[i + 1] = Math.round(green * shade);
        pixels[i + 2] = Math.round(blue * shade);
      }
      faceTextureContext.putImageData(new ImageData(pixels, width, height), 0, 0);
      recoloredFaceTexture.needsUpdate = true;
      faceMaterial.color.set('#ffffff');
      faceMaterial.needsUpdate = true;
    } catch (error) {
      console.warn('[Skin Creator] Impossible de recolorer la texture du visage.', error);
      faceMaterial.color.set(color);
    }
  }

  function applySkinColor(color) {
    selectedSkinColor = color;
    skinMaterials.forEach(material => {
      if (material && material !== faceMaterial && material.color) {
        material.color.set(color);
        material.needsUpdate = true;
      }
    });
    recolorFaceTexture(color);
  }
  const controlsPanel = document.getElementById('skincreator-controls');
  if (controlsPanel) {
    const customColor = document.getElementById('skin-custom-color');
    if (customColor) customColor.addEventListener('input', () => {
      applySkinColor(customColor.value);
      controlsPanel.querySelectorAll('[data-skin-color]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    });
    controlsPanel.addEventListener('click', event => {
      const skinButton = event.target.closest('[data-skin-color]');
      if (skinButton) {
        applySkinColor(skinButton.dataset.skinColor);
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
