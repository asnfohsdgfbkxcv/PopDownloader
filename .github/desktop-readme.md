<!-- desktop-fork:start -->
## Windows 桌面版（本仓库）

本仓库跟踪 [SaKongA/PopDownloader](https://github.com/SaKongA/PopDownloader) 的 `main`，在原有网页界面之外提供一个免安装 Node.js 的 Windows 程序。上游的作者署名、ISC 许可和文末免责声明保持不变。这里不增加任何绕过会员或付费限制的能力。

- **下载：** 打开 [最新 Release](https://github.com/asnfohsdgfbkxcv/PopDownloader/releases/latest)，下载 [`PopDownloader-win-x64.exe`](https://github.com/asnfohsdgfbkxcv/PopDownloader/releases/latest/download/PopDownloader-win-x64.exe)，双击即可使用原来的界面。Windows 一键登录仍读取本机汽水音乐客户端 Cookies；二维码登录和 Cookies 文件登录也都还在。这个 exe 没有代码签名，第一次打开时 SmartScreen 可能会提示。
- **自动跟踪上游：** GitHub Actions 每天 **16:00 UTC** 合并一次 `upstream/main`，也可以在 Actions 里手动运行 **Sync upstream**。合并出新提交后会在 `windows-latest` 上重新打包，并把 exe 发到 Releases。推送到 `main` 的程序改动，以及 `v*` 标签，也会触发同样的 Windows 构建。
- **默认端口：`17810`。** 桌面版默认只监听 `http://127.0.0.1:17810`。可用启动参数 `--port`、环境变量 `PORT`，或 `%APPDATA%\PopDownloader\config.json`（例如 `{"port":17810,"host":"127.0.0.1"}`）修改。`npm start` 同样默认 `17810`，不设置 `HOST` 时仍监听所有网卡。

本地若要自己添加上游远程：

```bash
git remote add upstream https://github.com/SaKongA/PopDownloader.git
```

下文若仍出现端口 `3001`，那是上游原文；本仓库的默认端口是 **17810**。
<!-- desktop-fork:end -->
