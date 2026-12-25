# 游戏素材

文件名与 `src/assets.json` 对应。替换同名文件后，在项目根目录运行 `node build.mjs`。

| 文件 | 内容 |
| --- | --- |
| `spirit-01.webp` 至 `spirit-54.webp` | 按图鉴顺序排列的 18 组精灵，每组三个形态 |
| `town-*.webp` | 建筑、树木和喷泉 |
| `enemy-*.webp`、`chest-*.webp` | 六种挑战怪物、三种宝箱 |
| `decor-*.webp`、`scene-floor.webp` | 地表和装饰 |
| `scene-sky.webp`、`scene-arena.webp`、`scene-logo.webp` | 初始场景、战斗场景、游戏标题 |
| `hero-*.webp` | 人物头部和服装的分层图集 |
| `field.wav`、`battle.wav`、`impact.wav` | 探索音乐、战斗音乐、打击音效 |

角色图集包含不同朝向。调整原图布局时，请同步更新 `src/assets.json` 的裁剪矩形和 `src/avatar.js` 的定位及颜色遮罩。
