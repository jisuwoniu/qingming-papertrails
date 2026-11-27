import * as THREE from 'three';

/**
 * 原版 papertrails (MIT) 手绘纸艺图集与真实卡纸纤维贴图加载器
 * 共享同一张 4096x4096 `atlas.webp` GPU 纹理，通过 UV 精确映射复用 183 组手绘树木、桃花、
 * 灌木、芦苇、山石、木栏杆、拱桥侧板、石灯笼、长凳、货车、骆驼、野鸭、飞鸟与卷云炊烟。
 */
export class PapertrailsAssets {
  constructor() {
    this.atlasTexture = null;
    this.atlasData = null;
    this.animalsTexture = null;
    this.animalsData = null;
    this.animalsMat = null;
    this.paperMaps = {
      cardNormal: null,
      pageNormal: null,
      paperRough: null,
      cardAlbedo: null,
      pageAlbedo: null,
    };
    this.loaded = false;
  }

  async load() {
    const inline = typeof window !== 'undefined' ? window.__QINGMING_INLINE_ASSETS__ : null;

    const loadDataUrlTex = (dataUrl, { srgb = true, repeat = false } = {}) =>
      new Promise((resolve) => {
        if (!dataUrl) {
          resolve(null);
          return;
        }
        const img = new Image();
        img.onload = () => {
          const tex = new THREE.Texture(img);
          tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.anisotropy = 8;
          if (repeat) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
          } else {
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
          }
          tex.needsUpdate = true;
          resolve(tex);
        };
        img.onerror = () => resolve(null);
        img.src = dataUrl;
      });

    if (inline) {
      const [atlasTex, animalsTex, cardNormal, pageNormal] = await Promise.all([
        loadDataUrlTex(inline.atlasWebp, { srgb: true, repeat: false }),
        loadDataUrlTex(inline.animalsWebp, { srgb: true, repeat: false }),
        loadDataUrlTex(inline.cardNormal, { srgb: false, repeat: true }),
        loadDataUrlTex(inline.pageNormal, { srgb: false, repeat: true }),
      ]);

      if (cardNormal) cardNormal.repeat.set(3, 3);
      if (pageNormal) pageNormal.repeat.set(16, 8);

      this.atlasData = inline.atlasJson || null;
      this.atlasTexture = atlasTex;
      this.animalsData = inline.animalsJson || null;
      this.animalsTexture = animalsTex;
      this.paperMaps = {
        cardNormal,
        pageNormal,
        paperRough: null,
        cardAlbedo: null,
        pageAlbedo: null,
      };
      this.loaded = Boolean(this.atlasData && atlasTex);
      return this.loaded;
    }

    const loader = new THREE.TextureLoader();
    const loadTex = (url, { srgb = true, repeat = false } = {}) =>
      new Promise((resolve) => {
        loader.load(
          url,
          (tex) => {
            tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            tex.anisotropy = 8;
            if (repeat) {
              tex.wrapS = THREE.RepeatWrapping;
              tex.wrapT = THREE.RepeatWrapping;
            } else {
              tex.wrapS = THREE.ClampToEdgeWrapping;
              tex.wrapT = THREE.ClampToEdgeWrapping;
            }
            tex.needsUpdate = true;
            resolve(tex);
          },
          undefined,
          () => resolve(null)
        );
      });

    const [atlasJson, atlasTex, animalsJson, animalsTex, cardNormal, pageNormal, paperRough, cardAlbedo, pageAlbedo] =
      await Promise.all([
        fetch('./textures/art/atlas.json')
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        loadTex('./textures/art/atlas.webp', { srgb: true, repeat: false }),
        fetch('./textures/art/animals.json')
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        loadTex('./textures/art/animals.webp', { srgb: true, repeat: false }),
        loadTex('./textures/paper/card_normal.jpg', { srgb: false, repeat: true }),
        loadTex('./textures/paper/page_normal.jpg', { srgb: false, repeat: true }),
        loadTex('./textures/paper/paper_rough.png', { srgb: false, repeat: true }),
        loadTex('./textures/paper/card_albedo.png', { srgb: true, repeat: true }),
        loadTex('./textures/paper/page_albedo.png', { srgb: true, repeat: true }),
      ]);

    if (cardNormal) cardNormal.repeat.set(3, 3);
    if (pageNormal) pageNormal.repeat.set(16, 8);
    if (paperRough) paperRough.repeat.set(4, 4);

    this.atlasData = atlasJson;
    this.atlasTexture = atlasTex;
    this.animalsData = animalsJson;
    this.animalsTexture = animalsTex;
    this.paperMaps = { cardNormal, pageNormal, paperRough, cardAlbedo, pageAlbedo };
    this.loaded = Boolean(atlasJson && atlasTex);
    return this.loaded;
  }

  hasSprite(name) {
    return Boolean(this.loaded && this.atlasData?.sprites?.[name]);
  }

  getSpriteMeta(name) {
    return this.atlasData?.sprites?.[name] || null;
  }

  /**
   * 为指定图集精灵构建精确 UV 映射的 PlaneGeometry（保持原画纵横比）
   */
  createSpriteGeometry(name, { height = 2.0, width = null } = {}) {
    const meta = this.getSpriteMeta(name);
    if (!meta) return null;

    const [atlasW, atlasH] = this.atlasData.size;
    const [rx, ry, rw, rh] = meta.rect;
    const aspect = meta.aspect || rw / rh;
    const finalW = width != null ? width : height * aspect;
    const finalH = height;

    const geo = new THREE.PlaneGeometry(finalW, finalH);
    const uv = geo.attributes.uv;

    // 留 0.75px 内缩防止图集邻近精灵边缘渗色
    const pad = 0.75;
    const u0 = (rx + pad) / atlasW;
    const u1 = (rx + rw - pad) / atlasW;
    const vTop = 1 - (ry + pad) / atlasH;
    const vBottom = 1 - (ry + rh - pad) / atlasH;

    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, u0 + u * (u1 - u0), vBottom + v * (vTop - vBottom));
    }
    uv.needsUpdate = true;

    return { geometry: geo, width: finalW, height: finalH, aspect };
  }

  /**
   * 实时切换 atlas 精灵 UV 帧（用于飞鸟 3 帧振翅 bird_fly_0..2 等多帧动画，零内存分配）
   */
  applyAtlasSpriteUV(geometry, name) {
    const meta = this.getSpriteMeta(name);
    if (!meta || !geometry) return false;
    const [atlasW, atlasH] = this.atlasData.size;
    const [rx, ry, rw, rh] = meta.rect;
    const pad = 0.75;
    const u0 = (rx + pad) / atlasW;
    const u1 = (rx + rw - pad) / atlasW;
    const vTop = 1 - (ry + pad) / atlasH;
    const vBottom = 1 - (ry + rh - pad) / atlasH;
    const uv = geometry.attributes.uv;
    uv.setXY(0, u0, vTop);
    uv.setXY(1, u1, vTop);
    uv.setXY(2, u0, vBottom);
    uv.setXY(3, u1, vBottom);
    uv.needsUpdate = true;
    return true;
  }

  /**
   * 获取共享的多姿态动物图集哑光材质（基于原版 papertrails MIT `animals.webp`）
   */
  getAnimalsMaterial() {
    if (!this.animalsTexture) return null;
    if (!this.animalsMat) {
      this.animalsMat = new THREE.MeshLambertMaterial({
        map: this.animalsTexture,
        alphaTest: 0.35,
        side: THREE.DoubleSide,
        color: new THREE.Color('#fffdf6'),
      });
    }
    return this.animalsMat;
  }

  /**
   * 创建支持多动作序列帧切换的动物纸艺立牌（stand/walk_a/walk_b/graze/sit/sleep/stretch/peck/hop/float）
   */
  createAnimatedAnimalCard(species, { height = 0.85, castShadow = true } = {}) {
    const spec = this.animalsData?.animals?.[species];
    const mat = this.getAnimalsMaterial();
    if (!spec || !mat) return null;

    const [texW, texH] = this.animalsData.size;
    const refPose = spec.poses[spec.ref] || spec.poses[Object.keys(spec.poses)[0]];
    const scalePerPx = height / refPose.h;

    // 基准 1x1 平面（底边在 y=0 处，方便缩放时脚底始终严丝合缝贴地！）
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;

    const group = new THREE.Group();
    group.add(mesh);

    let currentPose = null;
    const setPose = (poseName) => {
      const p = spec.poses[poseName] || refPose;
      if (!p || currentPose === poseName) return;
      currentPose = poseName;
      const pad = 0.75;
      const u0 = (p.x + pad) / texW;
      const u1 = (p.x + p.w - pad) / texW;
      const vTop = 1 - (p.y + pad) / texH;
      const vBottom = 1 - (p.y + p.h - pad) / texH;

      const uv = geo.attributes.uv;
      uv.setXY(0, u0, vTop);
      uv.setXY(1, u1, vTop);
      uv.setXY(2, u0, vBottom);
      uv.setXY(3, u1, vBottom);
      uv.needsUpdate = true;

      mesh.scale.set(p.w * scalePerPx, p.h * scalePerPx, 1);
    };

    const poseNames = Object.keys(spec.poses);
    setPose(spec.ref || poseNames[0]);

    return {
      group,
      mesh,
      poseNames,
      hasPose: (n) => Boolean(spec.poses[n]),
      setPose,
    };
  }
}

export const papertrailsAssets = new PapertrailsAssets();
