# 星屿奇旅 · Star Isle Adventure

**[▶ 在线试玩 · Play in browser](https://keoly2008.github.io/star-isle-adventure/)**

无需下载，点击链接或下方图片即可开始。进度自动保存在当前浏览器。<br>
Click the link or the image below to play without downloading the game. Your progress is saved automatically in this browser.

《星屿奇旅》是一款可以离线游玩的中文单机网页游戏。从星湾镇出发，带上第一只精灵，在六片野外区域寻找宝箱、挑战怪物，收集 54 种精灵形态。完成图鉴后，还可以留在岛上继续冒险。

Star Isle Adventure is an offline single-player browser game. The game interface is in Chinese. Set out from Starbay Town with your first spirit, hunt for treasure, and battle monsters across six wilderness areas. Collect all 54 spirit forms to complete your field guide, then keep exploring the island at your own pace.

[![星屿奇旅的角色和初始伙伴 / Character and starter spirits in Star Isle Adventure](preview.png)](https://keoly2008.github.io/star-isle-adventure/)

## 离线游玩 · Playing offline

1. 在 GitHub 的 **Code** 菜单选择 **Download ZIP**，然后解压。<br>
   On GitHub, select **Code → Download ZIP** and extract the archive.
2. 用浏览器打开根目录的 **[index.html](index.html)**。图片、音乐与脚本均已内嵌，也可以只复制这一个文件游玩。<br>
   Open **index.html** in the project’s root folder with your browser. It contains all the images, music, and scripts, so you can copy just this file to play elsewhere.
3. 输入名字，选择造型和初始伙伴。点击人物可放大查看正面、侧面和背面。<br>
   Enter your name, customize your character, and choose a starter spirit. Click the character to see enlarged front, side, and back views.

游玩无需安装 Node.js，也无需服务器或网络。建议使用近期版本的 Chrome 或 Edge。首次点击后才会播放声音，右上角可以静音。

You can play without Node.js, a server, or an internet connection. We recommend a recent version of Chrome or Edge. Sound starts after your first click. Use the mute button in the upper-right corner to turn it off.

## 操作方式 · Controls

| 按键或鼠标 / Input | 操作 | Action |
| --- | --- | --- |
| WASD · 方向键 / Arrow keys | 移动，也可点击地面 | Move, or click the ground to walk there |
| E · 空格 / Space · Enter | 交互，也可点击目标 | Interact, or click the target |
| M | 打开地图与寻路 | Open the map and plan a route |
| Q | 查看伙伴 | View companions |
| B | 打开图鉴 | Open the field guide |
| I | 打开背包 | Open the inventory |
| 1–4 | 选择战斗指令，也可点击技能 | Choose a battle action, or click a skill |
| C | 在野生精灵战中选择捕捉球 | Choose a capture ball during a wild spirit encounter |
| Esc | 打开菜单、返回或撤退 | Open the menu, go back, or retreat |

## 旅途提示 · Adventure tips

- **金币与商店**　先打开身边的宝箱，再到星星商店购买精灵球。战斗胜利和成功捕获也会奖励金币。<br>
  **Coins and shopping** — Open the nearby chest, then buy capture balls at the Star Shop (星星商店). Winning battles and catching spirits also earn you coins.
- **捕获精灵**　金光标记尚未收集的精灵，红色叹号标记挑战怪物。降低野生精灵的体力可以提高捕获率，击倒后就不能捕获。<br>
  **Catching spirits** — A golden glow marks spirits missing from your field guide. A red exclamation mark identifies a monster you can challenge. Lower a wild spirit’s HP to improve your chances of catching it. Once it faints, you can no longer catch it.
- **回合制战斗**　每场战斗选择一只伙伴出战。技能消耗 SP，蓄力可减伤并恢复 SP。战后体力和 SP 回满。<br>
  **Turn-based battles** — Choose one companion for each battle. Skills cost SP. Charging reduces incoming damage and restores SP. HP and SP fully recover after each battle.
- **进化与难度**　18 条进化路线各有三个形态。基础形态达到 6 级、中阶形态达到 12 级后，在胜利结算时进化。每收集一种新形态，野外等级提高一级。<br>
  **Evolution and difficulty** — Each of the 18 evolution lines has three forms. The first form evolves at level 6 and the second at level 12. Evolution happens after a victory. Each new form you collect raises the level of wild encounters by one.

## 迁移已有存档 · Transferring a save

进度自动保存在当前浏览器的本地存储中。更换文件路径、浏览器或设备后，游戏可能无法读取原存档。请先在旧版游戏菜单选择 **导出存档**，然后在新版标题页或菜单选择 **导入存档**，载入导出的 JSON 文件。存档无需上传到 GitHub。

The game saves your progress automatically in your browser’s local storage. If you move the game file or switch browsers or devices, the game may no longer see your save. In the original game, choose **导出存档** (Export Save) from the menu. In the new copy, choose **导入存档** (Import Save) on the title screen or in the menu and select the exported JSON file. You can keep the file on your device without uploading it to GitHub.

## 从源码构建 · Building from source

使用 Node.js 18 或更高版本，在项目根目录执行以下命令。构建和基础测试只使用 Node.js 内置模块。

Run these commands from the project root with Node.js 18 or later. The build and core tests use only built-in Node.js modules.

```sh
node build.mjs
node --test test.mjs
```

`build.mjs` 读取 `src/` 和 `assets/`，将所有资源内嵌到 `index.html`。修改源文件后，请重新构建，并一起提交生成的网页。基础测试会检查素材引用、构建一致性、进化、捕获和通关逻辑。

`build.mjs` reads `src/` and `assets/` and bundles everything into `index.html`. After editing the source, rebuild the game and commit the generated page alongside your changes. The core tests check asset references, build consistency, evolution, capture, and game completion.

### 项目结构 · Project structure

| 文件 / Files | 作用 | Purpose |
| --- | --- | --- |
| `src/page.html`<br>`src/style.css` | 页面结构和响应式界面 | Page structure and responsive layout |
| `src/core.js` | 精灵资料、属性、图标、音频和存档写入 | Spirit data, stats, icons, audio, and saving progress |
| `src/avatar.js`<br>`src/start.js` | 角色换装、预览与新游戏 | Character customization, previews, and new game setup |
| `src/world.js`<br>`src/map.js` | 地形、寻路、刷新、镜头和探索交互 | Terrain, pathfinding, spawning, camera controls, and world interactions |
| `src/battle.js` | 回合制战斗、捕获、升级与进化 | Turn-based battles, catching spirits, leveling up, and evolution |
| `src/menu.js`<br>`src/boot.js` | 菜单、商店、存档导入导出和输入事件 | Menus, shop, save import and export, and input handling |
| `src/assets.json` | 素材文件顺序和角色切片坐标 | Asset file order and character sprite coordinates |
| `assets/` | 92 张 WebP 图像和 3 段 WAV 音频 | 92 WebP images and 3 WAV audio files |
| `build.mjs` | 生成离线单页 | Builds the standalone HTML file |

### 可选的浏览器测试 · Optional browser tests

如需在独立 Chromium 环境验证角色创建、开箱、移动、购买、捕获和读档，先在联网环境安装测试工具。游戏和基础测试均不依赖这些工具。

To test character creation, opening chests, movement, purchases, catching spirits, and loading saves in an isolated Chromium session, install the test tools while online. You can play the game and run the core tests without these tools.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node browser-test.cjs
```

浏览器测试使用独立的离线上下文。在 macOS 或 Linux 上，如果已安装 Chrome，可以跳过安装 Chromium 的步骤，改用以下命令运行测试。

The browser tests run in an isolated, offline browser context. If you already have Chrome on macOS or Linux, you can skip the Chromium installation and run the tests with this command.

```sh
BROWSER_CHANNEL=chrome node browser-test.cjs
```

## 素材说明 · Art and audio

角色、精灵、建筑与背景使用 ImageGen 绘制，配乐和打击音效使用 Sound 制作。图像提示词收录在 [`src/art-prompts.json`](src/art-prompts.json)。换色、行走动画、地形绘制和战斗特效由游戏代码实现。

ImageGen created the characters, spirits, buildings, and backgrounds. Sound produced the music and impact effects. You can find the image prompts in [`src/art-prompts.json`](src/art-prompts.json). The game code handles recoloring, walking animations, terrain rendering, and battle effects.
