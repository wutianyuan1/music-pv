# music-pv

音乐可视化 PV 作品集，每首歌独立一个子目录。

## 作品列表

| 目录 | 曲目 | 独立离线页面 |
| --- | --- | --- |
| [`xizhou/`](./xizhou/) | 《吹梦到西洲》 | [`xizhou/release/吹梦到西洲.html`](./xizhou/release/吹梦到西洲.html) |

## 目录约定

- 根目录保留共享的 `.gitignore`（忽略各子目录下的 `*.mp3`、`*.mp4`、`node_modules/`、`dist/`、`.cache/` 等本地产物）。
- 新增歌曲时，在根目录新建对应的子目录（每首歌独立管理自己的 `package.json`、`src/`、`scripts/`、`lyrics.lrc` 和 `release/`）。

## 运行方式

进入对应歌曲目录执行（以 `xizhou` 为例）：

```bash
cd xizhou
npm install
npm start       # 本地开发预览
npm run build   # 类型检查与构建
npm run standalone  # 打包单文件离线 HTML（需本地放置 audio.mp3）
```
