# 今天做什么

一个部署到 GitHub Pages 的自用学习记录 PWA。它不是 App Store 原生 App，不需要 Apple Developer 年费；iPhone 用户用 Safari 打开网页后，可以添加到主屏幕，当成自己的学习记录 App 使用。

预期部署地址：

`https://oyivelicabid19-commits.github.io/today-study-pwa/`

## 功能

- 打开页面后直接输入今天要学什么
- 待做、完成、撤回、删除、清空已完成
- 今日总数、待做、完成和进度
- “今天做了什么”记录
- 最近 7 天回顾
- 本地保存，刷新后仍保留
- 导出 JSON 备份
- 导入 JSON 备份恢复数据
- 离线打开最近访问过的版本
- 无账号、无同步、无广告、无统计、无后端

数据当前保存在浏览器 `localStorage`。代码的数据层集中在 `src/storage.js`，后续可以把存储适配器替换为 IndexedDB。

## 本地运行

```powershell
npm install
npm run dev
```

然后打开终端里显示的本地地址。Vite 已配置：

```js
base: "/today-study-pwa/"
```

## 构建

```powershell
npm run build
npm run verify:dist
```

构建产物在 `dist/`。`verify:dist` 会检查首页、JS、CSS、图标、manifest、service worker 的 GitHub Pages 路径是否存在。

## 部署到 GitHub Pages

仓库名使用：

`today-study-pwa`

推荐流程：

1. 在 GitHub 新建公开仓库 `today-study-pwa`。
2. 把本项目推送到仓库 `main` 分支。
3. 进入仓库 `Settings -> Pages`。
4. Source 选择 `GitHub Actions`。
5. 推送后工作流 `.github/workflows/deploy.yml` 会自动构建并部署 `dist/`。

部署完成后访问：

`https://oyivelicabid19-commits.github.io/today-study-pwa/`

## iPhone 添加到主屏幕

1. 用 iPhone Safari 打开 GitHub Pages 地址。
2. 点 Safari 底部分享按钮。
3. 选择“添加到主屏幕”。
4. 名称保留“今天做什么”。
5. 回到主屏幕后点图标打开。

添加到主屏幕后会尽量以独立窗口方式打开。数据仍只保存在这台 iPhone 的 Safari 本地数据里。

## 导出备份

在页面中点“导出 JSON”。浏览器会下载一个 `today-study-backup-日期.json` 文件。

## 导入备份

在页面中点“导入 JSON”，选择之前导出的备份文件。导入成功后，本地记录会替换为备份里的记录。

## 验证

```powershell
npm test
npm run check
npm run build
npm run verify:dist
```
